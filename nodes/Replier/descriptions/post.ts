import type { INodeProperties } from 'n8n-workflow';

import { accountOption, show } from './shared';

export const postProperties: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['post'] } },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				description: "List an account's recent posts",
				action: 'Get many posts',
			},
		],
		default: 'getAll',
	},
	{ ...accountOption, required: true, displayOptions: show('post', ['getAll']) },
	{
		displayName: 'Limit',
		name: 'postLimit',
		type: 'number',
		typeOptions: { minValue: 1, maxValue: 50 },
		default: 24,
		description: 'Max number of results to return',
		displayOptions: show('post', ['getAll']),
	},
];
