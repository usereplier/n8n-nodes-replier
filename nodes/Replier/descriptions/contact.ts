import type { INodeProperties } from 'n8n-workflow';

import { accountOption, returnAllAndLimit, show } from './shared';

export const contactProperties: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['contact'] } },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				description:
					'List the people who interacted with your automations, with any email they gave',
				action: 'Get many contacts',
			},
		],
		default: 'getAll',
	},
	...returnAllAndLimit('contact', 'getAll'),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: show('contact', ['getAll']),
		options: [
			accountOption,
			{
				displayName: 'Email Collected After',
				name: 'emailCollectedAfter',
				type: 'dateTime',
				default: '',
				description: 'Return only people who gave an email after this time, oldest email first',
			},
			{
				displayName: 'Search',
				name: 'search',
				type: 'string',
				default: '',
				description: 'Return contacts whose name or email contains this text',
			},
		],
	},
];
