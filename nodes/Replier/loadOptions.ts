import type { IDataObject, ILoadOptionsFunctions, INodePropertyOptions } from 'n8n-workflow';

import { replierPages, replierRequest, workspacePath } from './GenericFunctions';
import { PAGE_SIZE } from './descriptions/shared';

export const channelName = (channel: unknown) =>
	channel === 'instagram' ? 'Instagram' : 'Facebook';

export async function getWorkspaces(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
	const { workspaces } = await replierRequest.call(this, 'GET', '/workspaces');
	return ((workspaces as IDataObject[] | undefined) ?? []).map((workspace) => ({
		name: workspace.name as string,
		value: workspace.id as string,
	}));
}

export async function getAccounts(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
	const workspaceId = this.getCurrentNodeParameter('workspaceId') as string;
	if (!workspaceId) return [];
	const { accounts } = await replierRequest.call(
		this,
		'GET',
		`${workspacePath(workspaceId)}/accounts`,
	);
	return ((accounts as IDataObject[] | undefined) ?? []).map((account) => ({
		name: `${account.name as string} (${channelName(account.channel)})`,
		value: `${account.channel as string}:${account.account_id as string}`,
	}));
}

export async function getAutomations(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
	const workspaceId = this.getCurrentNodeParameter('workspaceId') as string;
	if (!workspaceId) return [];
	const automations = await replierPages.call(
		this,
		`${workspacePath(workspaceId)}/automations`,
		'automations',
		{},
		{ returnAll: true, limit: 0, pageSize: PAGE_SIZE },
	);
	return automations.map((automation) => ({
		name: automation.name as string,
		value: automation.id as string,
	}));
}
