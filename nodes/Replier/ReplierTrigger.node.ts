import type {
	IDataObject,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	IPollFunctions,
} from 'n8n-workflow';
import { NodeConnectionTypes } from 'n8n-workflow';

import { replierPages, replierRequest, workspacePath } from './GenericFunctions';
import { PAGE_SIZE } from './descriptions/shared';
import { getAutomations, getWorkspaces } from './loadOptions';

// An interaction is read once it is this old, so its status has settled (sent, gated, skipped, failed).
const SETTLE_MS = 2 * 60 * 1000;

export class ReplierTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Replier Trigger',
		name: 'replierTrigger',
		icon: { light: 'file:replier.svg', dark: 'file:replier.dark.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["event"]}}',
		description:
			'Starts the workflow when an automation answers someone, or when someone gives their email',
		defaults: { name: 'Replier Trigger' },
		polling: true,
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'replierApi', required: true }],
		properties: [
			{
				displayName: 'Trigger On',
				name: 'event',
				type: 'options',
				noDataExpression: true,
				default: 'interaction',
				options: [
					{
						name: 'New Email',
						value: 'email',
						description: "Someone replied to an automation's email request with their email",
					},
					{
						name: 'New Interaction',
						value: 'interaction',
						description:
							'An automation matched a comment, story reply, story mention or message. Each arrives about 2 minutes later, once its DM has gone out or stopped.',
					},
				],
			},
			{
				displayName: 'Workspace Name or ID',
				name: 'workspaceId',
				type: 'options',
				typeOptions: { loadOptionsMethod: 'getWorkspaces' },
				required: true,
				default: '',
				description:
					'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
			},
			{
				displayName: 'Automation Name or ID',
				name: 'automationId',
				type: 'options',
				typeOptions: {
					loadOptionsMethod: 'getAutomations',
					loadOptionsDependsOn: ['workspaceId'],
				},
				required: true,
				default: '',
				description:
					'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
				displayOptions: { show: { event: ['interaction'] } },
			},
			{
				displayName: 'Statuses',
				name: 'statuses',
				type: 'multiOptions',
				default: [],
				description: 'Only interactions with these outcomes. Leave empty for all.',
				displayOptions: { show: { event: ['interaction'] } },
				options: [
					{ name: 'Failed', value: 'failed' },
					{ name: 'Gated', value: 'gated', description: 'Waiting for the person to finish a gate' },
					{ name: 'Matched', value: 'matched' },
					{ name: 'Queued', value: 'queued' },
					{ name: 'Sending', value: 'sending' },
					{ name: 'Sent', value: 'sent' },
					{ name: 'Skipped', value: 'skipped' },
				],
			},
		],
	};

	methods = { loadOptions: { getWorkspaces, getAutomations } };

	async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
		const event = this.getNodeParameter('event') as string;
		const workspace = workspacePath(this.getNodeParameter('workspaceId') as string);
		const state = this.getWorkflowStaticData('node');
		const manual = this.getMode() === 'manual';
		const items =
			event === 'email'
				? await newEmails.call(this, workspace, state, manual)
				: await newInteractions.call(this, workspace, state, manual);
		return items.length ? [this.helpers.returnJsonArray(items)] : null;
	}
}

async function newEmails(
	this: IPollFunctions,
	workspace: string,
	state: IDataObject,
	manual: boolean,
): Promise<IDataObject[]> {
	const path = `${workspace}/contacts`;
	if (manual) {
		const since = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
		const { contacts } = await replierRequest.call(this, 'GET', path, {
			qs: { email_collected_after: since, limit: 1 },
		});
		return (contacts as IDataObject[] | undefined) ?? [];
	}
	if (typeof state.emailCollectedAfter !== 'string') {
		state.emailCollectedAfter = new Date().toISOString();
		return [];
	}
	const contacts = await replierPages.call(
		this,
		path,
		'contacts',
		{ email_collected_after: state.emailCollectedAfter },
		{ returnAll: true, limit: 0, pageSize: PAGE_SIZE },
	);
	const last = contacts[contacts.length - 1];
	if (last?.email_collected_at) state.emailCollectedAfter = last.email_collected_at;
	return contacts;
}

async function newInteractions(
	this: IPollFunctions,
	workspace: string,
	state: IDataObject,
	manual: boolean,
): Promise<IDataObject[]> {
	const automationId = this.getNodeParameter('automationId') as string;
	const statuses = this.getNodeParameter('statuses', []) as string[];
	const path = `${workspace}/automations/${encodeURIComponent(automationId)}/activity`;
	const wanted = (item: IDataObject) =>
		statuses.length === 0 || statuses.includes(item.status as string);

	if (manual) {
		const recent = await replierPages.call(
			this,
			path,
			'activity',
			{},
			{
				returnAll: false,
				limit: PAGE_SIZE,
				pageSize: PAGE_SIZE,
			},
		);
		return recent.filter(wanted).slice(0, 1);
	}

	const settledBefore = Date.now() - SETTLE_MS;
	const after = typeof state.interactionsAfter === 'number' ? state.interactionsAfter : null;
	const key = `automation:${automationId}`;
	if (after === null || state.automationKey !== key) {
		state.interactionsAfter = settledBefore;
		state.automationKey = key;
		return [];
	}

	const found: IDataObject[] = [];
	let cursor: string | undefined;
	pages: do {
		const page = await replierRequest.call(this, 'GET', path, {
			qs: { limit: PAGE_SIZE, cursor },
		});
		for (const item of (page.activity as IDataObject[] | undefined) ?? []) {
			const at = Date.parse(item.created_at as string);
			if (at <= after) break pages;
			if (at <= settledBefore && wanted(item)) {
				found.push(item);
			}
		}
		cursor = (page.next_cursor as string | null | undefined) ?? undefined;
	} while (cursor);
	state.interactionsAfter = settledBefore;
	return found.reverse();
}
