import type { INodeProperties } from 'n8n-workflow';

import { accountOption, performanceDays, show } from './shared';

export const accountProperties: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['account'] } },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'List the Instagram accounts and Facebook Pages connected to a workspace',
				action: 'Get many accounts',
			},
			{
				name: 'Get Performance',
				value: 'getPerformance',
				description: "Get an account's interactions, DMs and link clicks",
				action: 'Get account performance',
			},
			{
				name: 'Get Stories',
				value: 'getStories',
				description: "List an Instagram account's active stories",
				action: 'Get account stories',
			},
		],
		default: 'getAll',
	},
	{
		...accountOption,
		required: true,
		displayOptions: show('account', ['getPerformance', 'getStories']),
	},
	performanceDays('account', null),
	{
		displayName: 'Limit',
		name: 'storyLimit',
		type: 'number',
		typeOptions: { minValue: 1, maxValue: 50 },
		default: 25,
		description: 'Max number of results to return',
		displayOptions: show('account', ['getStories']),
	},
];
