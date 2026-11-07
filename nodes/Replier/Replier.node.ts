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

import { callTool, callToolPages, splitAccount } from './GenericFunctions';
import { nodeProperties } from './descriptions';

const PAGE_SIZE = 50;

export class Replier implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Replier',
		name: 'replier',
		icon: { light: 'file:replier.svg', dark: 'file:replier.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Read Instagram and Facebook comment-to-DM automations, their results and contacts in Replier',
		defaults: { name: 'Replier' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'replierApi', required: true }],
		properties: nodeProperties,
	};

	methods = {
		loadOptions: {
			async getWorkspaces(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const { workspaces } = await callTool.call(this, 'list_workspaces', {});
				return ((workspaces as IDataObject[] | undefined) ?? []).map((workspace) => ({
					name: workspace.name as string,
					value: workspace.id as string,
				}));
			},
			async getAccounts(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const workspaceId = this.getCurrentNodeParameter('workspaceId') as string;
				if (!workspaceId) return [];
				const { accounts } = await callTool.call(this, 'list_connected_accounts', {
					workspace_id: workspaceId,
				});
				return ((accounts as IDataObject[] | undefined) ?? []).map((account) => ({
					name: `${account.name as string} (${account.channel === 'instagram' ? 'Instagram' : 'Facebook'})`,
					value: `${account.channel as string}:${account.account_id as string}`,
				}));
			},
			async getAutomations(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const workspaceId = this.getCurrentNodeParameter('workspaceId') as string;
				if (!workspaceId) return [];
				const automations = await callToolPages.call(
					this,
					'list_automations',
					'automations',
					{ workspace_id: workspaceId },
					{ returnAll: true, limit: 0, pageSize: PAGE_SIZE },
				);
				return automations.map((automation) => ({
					name: automation.name as string,
					value: automation.id as string,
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

async function run(
	this: IExecuteFunctions,
	resource: string,
	operation: string,
	i: number,
): Promise<IDataObject[]> {
	if (resource === 'workspace' && operation === 'getAll') {
		const { workspaces } = await callTool.call(this, 'list_workspaces', {}, i);
		return (workspaces as IDataObject[] | undefined) ?? [];
	}

	const workspace_id = this.getNodeParameter('workspaceId', i) as string;
	const page = (tool: string, key: string, args: IDataObject) =>
		callToolPages.call(
			this,
			tool,
			key,
			{ workspace_id, ...args },
			{
				returnAll: this.getNodeParameter('returnAll', i) as boolean,
				limit: this.getNodeParameter('limit', i, PAGE_SIZE) as number,
				pageSize: PAGE_SIZE,
			},
			i,
		);

	if (resource === 'workspace' && operation === 'getPerformance') {
		const filters = this.getNodeParameter('filters', i) as IDataObject;
		const options = this.getNodeParameter('performanceOptions', i) as IDataObject;
		return [
			await callTool.call(
				this,
				'get_workspace_performance',
				{
					workspace_id,
					...splitAccount(filters.account),
					days: this.getNodeParameter('days', i) as number,
					timezone: options.timezone,
					start_date: options.startDate,
					end_date: options.endDate,
				},
				i,
			),
		];
	}

	if (resource === 'account' && operation === 'getAll') {
		const { accounts } = await callTool.call(this, 'list_connected_accounts', { workspace_id }, i);
		return (accounts as IDataObject[] | undefined) ?? [];
	}

	if (resource === 'account' && operation === 'getPerformance') {
		return [
			await callTool.call(
				this,
				'get_account_performance',
				{
					workspace_id,
					...splitAccount(this.getNodeParameter('account', i)),
					days: this.getNodeParameter('days', i) as number,
				},
				i,
			),
		];
	}

	if (resource === 'post' && operation === 'getAll') {
		const { posts } = await callTool.call(
			this,
			'list_posts',
			{
				workspace_id,
				...splitAccount(this.getNodeParameter('account', i)),
				limit: this.getNodeParameter('postLimit', i) as number,
			},
			i,
		);
		return (posts as IDataObject[] | undefined) ?? [];
	}

	if (resource === 'automation') {
		if (operation === 'getAll') {
			const filters = this.getNodeParameter('filters', i) as IDataObject;
			return page('list_automations', 'automations', {
				...splitAccount(filters.account),
				search: filters.search,
				enabled: filters.enabled,
			});
		}
		const automation_id = this.getNodeParameter('automationId', i) as string;
		if (operation === 'get') {
			const { automation } = await callTool.call(
				this,
				'get_automation',
				{ workspace_id, automation_id },
				i,
			);
			return [automation as IDataObject];
		}
		if (operation === 'enable' || operation === 'disable') {
			const { automation } = await callTool.call(
				this,
				'update_automation',
				{ workspace_id, automation_id, enabled: operation === 'enable' },
				i,
			);
			return [automation as IDataObject];
		}
		if (operation === 'getPerformance') {
			return [
				await callTool.call(
					this,
					'get_automation_performance',
					{ workspace_id, automation_id, days: this.getNodeParameter('days', i) as number },
					i,
				),
			];
		}
		if (operation === 'getActivity') {
			return page('list_automation_activity', 'activity', { automation_id });
		}
	}

	if (resource === 'contact' && operation === 'getAll') {
		const filters = this.getNodeParameter('filters', i) as IDataObject;
		return page('list_contacts', 'contacts', {
			...splitAccount(filters.account),
			search: filters.search,
		});
	}

	throw new NodeOperationError(
		this.getNode(),
		`The operation "${operation}" is not supported for "${resource}"`,
		{ itemIndex: i },
	);
}
