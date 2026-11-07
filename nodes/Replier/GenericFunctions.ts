import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestMethods,
	ILoadOptionsFunctions,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError } from 'n8n-workflow';

type Context = IExecuteFunctions | ILoadOptionsFunctions;

// Calls Replier's REST API at /v1.
export async function replierRequest(
	this: Context,
	method: IHttpRequestMethods,
	path: string,
	options: { qs?: IDataObject; body?: IDataObject } = {},
	itemIndex = 0,
): Promise<IDataObject> {
	const credentials = await this.getCredentials('replierApi');
	try {
		return (await this.helpers.httpRequestWithAuthentication.call(this, 'replierApi', {
			method,
			url: `${credentials.baseUrl as string}/v1${path}`,
			qs: options.qs ? withoutEmpty(options.qs) : undefined,
			body: options.body ? withoutEmpty(options.body) : undefined,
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

function withoutEmpty(values: IDataObject) {
	const result: IDataObject = {};
	for (const [key, value] of Object.entries(values)) {
		if (value !== undefined && value !== '') result[key] = value;
	}
	return result;
}
