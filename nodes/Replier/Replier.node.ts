import type {
	IDataObject,
	IExecuteFunctions,
	ILoadOptionsFunctions,
	INodeExecutionData,
	INodePropertyOptions,
	INodeType,
	INodeTypeDescription,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import { accountPath, replierRequest, workspacePath } from './GenericFunctions';
import { run } from './actions';
import { channelName, getAccounts, getAutomations, getWorkspaces } from './loadOptions';
import { nodeProperties } from './descriptions';

export class Replier implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Replier',
		name: 'replier',
		icon: { light: 'file:replier.svg', dark: 'file:replier.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Manage Instagram and Facebook comment-to-DM automations, scheduled posts, missed comments and contacts in Replier',
		defaults: { name: 'Replier' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'replierApi', required: true }],
		properties: nodeProperties,
	};

	methods = {
		loadOptions: {
			getWorkspaces,
			getAccounts,
			getAutomations,
			async getPosts(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const workspaceId = this.getCurrentNodeParameter('workspaceId') as string;
				const account = this.getCurrentNodeParameter('account') as string;
				if (!workspaceId || !account) return [];
				const { posts } = await replierRequest.call(
					this,
					'GET',
					`${accountPath(workspaceId, account)}/posts`,
					{ qs: { limit: 50 } },
				);
				return ((posts as IDataObject[] | undefined) ?? []).map((post) => {
					const text = String(post.text ?? '')
						.replace(/\s+/g, ' ')
						.trim();
					const day = String(post.timestamp ?? '').slice(0, 10);
					return {
						name: `${day} · ${text ? text.slice(0, 60) : (post.id as string)}`,
						value: post.id as string,
						description: post.permalink as string | undefined,
					};
				});
			},
			async getPublishingAccounts(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const workspaceId = this.getCurrentNodeParameter('workspaceId') as string;
				if (!workspaceId) return [];
				const { accounts } = await replierRequest.call(
					this,
					'GET',
					`${workspacePath(workspaceId)}/publishing-accounts`,
				);
				return ((accounts as IDataObject[] | undefined) ?? []).map((account) => ({
					name: `${account.name as string} (${channelName(account.channel)})`,
					value: `${account.channel as string}:${account.account_id as string}`,
					description: account.can_publish
						? undefined
						: 'Publishing is off for this account: turn it on in Replier',
				}));
			},
		},
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const operation = this.getNodeParameter('operation', i) as string;
				const results = await run.call(this, resource, operation, i);
				returnData.push(...results.map((json) => ({ json, pairedItem: { item: i } })));
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: (error as Error).message },
						pairedItem: { item: i },
					});
					continue;
				}
				// Both constructors hand back an error the request helper already made.
				if (error instanceof NodeApiError) {
					throw new NodeApiError(this.getNode(), error as unknown as JsonObject, { itemIndex: i });
				}
				throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
			}
		}

		return [returnData];
	}
}
