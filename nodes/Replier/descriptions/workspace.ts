import type { INodeProperties } from 'n8n-workflow';

import { accountOption, performanceDays, show, workspaceField } from './shared';

export const workspaceProperties: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['workspace'] } },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'List the workspaces you belong to',
				action: 'Get many workspaces',
			},
			{
				name: 'Get Performance',
				value: 'getPerformance',
				description: "Get a workspace's interactions, DMs and link clicks",
				action: 'Get workspace performance',
			},
		],
		default: 'getAll',
	},
	{ ...workspaceField, displayOptions: show('workspace', ['getPerformance']) },
	performanceDays('workspace', [7, 30, 60, 90]),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: show('workspace', ['getPerformance']),
		options: [accountOption],
	},
	{
		displayName: 'Options',
		name: 'performanceOptions',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: show('workspace', ['getPerformance']),
		options: [
			{
				displayName: 'End Date',
				name: 'endDate',
				type: 'string',
				default: '',
				placeholder: '2026-01-31',
				description:
					'Last calendar day (YYYY-MM-DD) in the time zone. Use with Start Date instead of Days.',
			},
			{
				displayName: 'Start Date',
				name: 'startDate',
				type: 'string',
				default: '',
				placeholder: '2026-01-01',
				description:
					'First calendar day (YYYY-MM-DD) in the time zone. Use with End Date instead of Days.',
			},
			{
				displayName: 'Time Zone',
				name: 'timezone',
				type: 'string',
				default: 'UTC',
				placeholder: 'Asia/Taipei',
				description: 'IANA time zone for the dates and the hourly breakdown',
			},
		],
	},
];
