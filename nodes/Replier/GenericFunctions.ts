import type {
	IDataObject,
	IExecuteFunctions,
	ILoadOptionsFunctions,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeOperationError } from 'n8n-workflow';

type Context = IExecuteFunctions | ILoadOptionsFunctions;

type ToolResponse = {
	result?: {
		isError?: boolean;
		structuredContent?: IDataObject;
		content?: Array<{ type: string; text?: string }>;
	};
	error?: { code: number; message: string };
};

// Replier's API is its MCP server: each operation is one JSON-RPC tools/call,
// answered as a single server-sent event (or plain JSON).
export async function callTool(
	this: Context,
	tool: string,
	args: IDataObject,
	itemIndex = 0,
): Promise<IDataObject> {
	const credentials = await this.getCredentials('replierApi');
	let body: string;
	try {
		body = (await this.helpers.httpRequestWithAuthentication.call(this, 'replierApi', {
			method: 'POST',
			url: `${credentials.baseUrl as string}/mcp`,
			headers: {
				Accept: 'application/json, text/event-stream',
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				jsonrpc: '2.0',
				id: 1,
				method: 'tools/call',
				params: { name: tool, arguments: withoutEmpty(args) },
			}),
			json: false,
			encoding: 'text',
		})) as string;
	} catch (error) {
		throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex });
	}

	const response = parseResponse(body);
	if (!response) {
		throw new NodeOperationError(this.getNode(), 'Replier sent a response n8n could not read', {
			itemIndex,
		});
	}
	if (response.error) {
		throw new NodeOperationError(this.getNode(), response.error.message, { itemIndex });
	}
	const result = response.result ?? {};
	const text = result.content?.find((part) => part.type === 'text')?.text;
	if (result.isError) {
		throw new NodeOperationError(this.getNode(), errorMessage(text), { itemIndex });
	}
	if (result.structuredContent) return result.structuredContent;
	return text ? (JSON.parse(text) as IDataObject) : {};
}

// Follows next_cursor until the limit is reached or the list ends.
export async function callToolPages(
	this: Context,
	tool: string,
	key: string,
	args: IDataObject,
	options: { returnAll: boolean; limit: number; pageSize: number },
	itemIndex = 0,
): Promise<IDataObject[]> {
	const items: IDataObject[] = [];
	let cursor: string | undefined;
	do {
		const remaining = options.returnAll ? options.pageSize : options.limit - items.length;
		const page = await callTool.call(
			this,
			tool,
			{ ...args, limit: Math.min(options.pageSize, remaining), cursor },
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

function parseResponse(body: string): ToolResponse | null {
	const trimmed = body.trim();
	if (trimmed.startsWith('{')) return JSON.parse(trimmed) as ToolResponse;
	const data = trimmed
		.split('\n')
		.filter((line) => line.startsWith('data:'))
		.map((line) => line.slice(5).trim())
		.pop();
	return data ? (JSON.parse(data) as ToolResponse) : null;
}

function errorMessage(text: string | undefined) {
	if (!text) return 'Replier refused the request';
	try {
		const parsed = JSON.parse(text) as { error?: unknown; message?: unknown };
		const message = parsed.error ?? parsed.message;
		if (typeof message === 'string') return message;
	} catch {
		// Plain-text error.
	}
	return text;
}

function withoutEmpty(args: IDataObject) {
	const result: IDataObject = {};
	for (const [key, value] of Object.entries(args)) {
		if (value !== undefined && value !== '') result[key] = value;
	}
	return result;
}
