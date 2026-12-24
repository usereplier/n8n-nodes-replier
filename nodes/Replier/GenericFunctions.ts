import { randomUUID } from 'crypto';
import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestMethods,
	ILoadOptionsFunctions,
	IPollFunctions,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError } from 'n8n-workflow';

type Context = IExecuteFunctions | ILoadOptionsFunctions | IPollFunctions;

type RequestOptions = {
	qs?: IDataObject;
	body?: IDataObject;
	// Routes that send replies or publish refuse a request without one.
	idempotent?: boolean;
};

// Calls Replier's REST API at /v1.
export async function replierRequest(
	this: Context,
	method: IHttpRequestMethods,
	path: string,
	options: RequestOptions = {},
	itemIndex = 0,
): Promise<IDataObject> {
	const credentials = await this.getCredentials('replierApi');
	try {
		return (await this.helpers.httpRequestWithAuthentication.call(this, 'replierApi', {
			method,
			url: `${credentials.baseUrl as string}/v1${path}`,
			qs: options.qs ? withoutEmpty(options.qs) : undefined,
			body: options.body ? withoutEmpty(options.body) : undefined,
			headers: options.idempotent ? { 'Idempotency-Key': randomUUID() } : undefined,
			json: true,
		})) as IDataObject;
	} catch (error) {
		throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex });
	}
}

// Follows next_cursor until the limit is reached or the list ends.
export async function replierPages(
	this: Context,
	path: string,
	key: string,
	qs: IDataObject,
	options: { returnAll: boolean; limit: number; pageSize: number },
	itemIndex = 0,
): Promise<IDataObject[]> {
	const items: IDataObject[] = [];
	let cursor: string | undefined;
	do {
		const remaining = options.returnAll ? options.pageSize : options.limit - items.length;
		const page = await replierRequest.call(
			this,
			'GET',
			path,
			{ qs: { ...qs, limit: Math.min(options.pageSize, remaining), cursor } },
			itemIndex,
		);
		items.push(...((page[key] as IDataObject[] | undefined) ?? []));
		cursor = (page.next_cursor as string | null | undefined) ?? undefined;
	} while (cursor && (options.returnAll || items.length < options.limit));
	return options.returnAll ? items : items.slice(0, options.limit);
}

// Accounts are picked as "<channel>:<account id>".
export function splitAccount(value: unknown): IDataObject {
	if (typeof value !== 'string' || !value) return {};
	const separator = value.indexOf(':');
	return { channel: value.slice(0, separator), account_id: value.slice(separator + 1) };
}

export function accountPath(workspaceId: string, value: unknown) {
	const { channel, account_id } = splitAccount(value);
	return `${workspacePath(workspaceId)}/accounts/${encodeURIComponent(
		String(channel ?? ''),
	)}/${encodeURIComponent(String(account_id ?? ''))}`;
}

export function workspacePath(workspaceId: string) {
	return `/workspaces/${encodeURIComponent(workspaceId)}`;
}

export function splitList(value: unknown, separator: RegExp): string[] {
	if (Array.isArray(value)) return value.map(String).filter(Boolean);
	if (typeof value !== 'string') return [];
	return value
		.split(separator)
		.map((entry) => entry.trim())
		.filter(Boolean);
}

export function parseJsonObject(value: unknown): IDataObject {
	if (value && typeof value === 'object') return value as IDataObject;
	if (typeof value !== 'string' || !value.trim()) return {};
	const parsed = JSON.parse(value) as unknown;
	if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
		throw new Error('Other Fields (JSON) must be a JSON object');
	}
	return parsed as IDataObject;
}

// n8n's date fields can come without an offset; read those in the workflow's time zone.
export function toIsoInZone(value: string, timeZone: string): string {
	if (/(Z|[+-]\d{2}:?\d{2})$/i.test(value)) return new Date(value).toISOString();
	const match = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(value);
	if (!match) return new Date(value).toISOString();
	const [, year, month, day, hour = '0', minute = '0', second = '0'] = match;
	const wall = Date.UTC(+year, +month - 1, +day, +hour, +minute, +second);
	let utc = wall - zoneOffset(wall, timeZone);
	utc = wall - zoneOffset(utc, timeZone);
	return new Date(utc).toISOString();
}

function zoneOffset(utc: number, timeZone: string) {
	const parts: Record<string, number> = {};
	for (const part of new Intl.DateTimeFormat('en-US', {
		timeZone,
		hourCycle: 'h23',
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit',
	}).formatToParts(new Date(utc))) {
		if (part.type !== 'literal') parts[part.type] = Number(part.value);
	}
	const local = Date.UTC(
		parts.year,
		parts.month - 1,
		parts.day,
		parts.hour,
		parts.minute,
		parts.second,
	);
	return local - Math.floor(utc / 1000) * 1000;
}

function withoutEmpty(values: IDataObject) {
	const result: IDataObject = {};
	for (const [key, value] of Object.entries(values)) {
		if (value !== undefined && value !== '') result[key] = value;
	}
	return result;
}
