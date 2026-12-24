import type { INodeProperties } from 'n8n-workflow';

import { accountOption, returnAllAndLimit, show } from './shared';

const fromItem = (
	displayName: string,
	name: string,
	field: string,
	type: 'string' | 'number' = 'string',
): INodeProperties => ({
	displayName,
	name,
	type,
	required: true,
	default: `={{ $json.${field} }}`,
	description: `The item's ${field}, as Get Many returns it`,
	displayOptions: show('catchUp', ['send']),
});

export const catchUpProperties: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['catchUp'] } },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				description:
					'List comments, story replies and messages that match an automation but never got its reply',
				action: 'Get many catch up items',
			},
			{
				name: 'Send',
				value: 'send',
				description: "Send the automation's reply to a missed comment or message",
				action: 'Send a catch up reply',
			},
		],
		default: 'getAll',
	},
	...returnAllAndLimit('catchUp', 'getAll'),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: show('catchUp', ['getAll']),
		options: [accountOption],
	},
	{
		displayName:
			'Connect this operation after Get Many: each input item is sent once. Items already answered or changed are skipped.',
		name: 'sendNotice',
		type: 'notice',
		default: '',
		displayOptions: show('catchUp', ['send']),
	},
	fromItem('Event ID', 'eventId', 'event_id'),
	fromItem('Channel', 'channel', 'channel'),
	fromItem('Automation ID', 'catchUpAutomationId', 'automation_id'),
	fromItem('Target ID', 'targetId', 'target_id'),
	fromItem('Automation Version', 'automationVersion', 'automation_version', 'number'),
];
