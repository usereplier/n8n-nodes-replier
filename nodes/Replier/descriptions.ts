import type { INodeProperties } from 'n8n-workflow';

const show = (resource: string, operation: string[]) => ({
	show: { resource: [resource], operation },
});

const workspaceField: INodeProperties = {
	displayName: 'Workspace Name or ID',
	name: 'workspaceId',
	type: 'options',
	typeOptions: { loadOptionsMethod: 'getWorkspaces' },
	required: true,
	default: '',
	description:
		'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
};

const accountOption = {
	displayName: 'Account Name or ID',
	name: 'account',
	type: 'options',
	typeOptions: { loadOptionsMethod: 'getAccounts', loadOptionsDependsOn: ['workspaceId'] },
	default: '',
	description:
		'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
	hint: 'An ID is the channel and the account ID, such as instagram:17841400000000000',
} satisfies INodeProperties;

const returnAllAndLimit = (resource: string, operation: string): INodeProperties[] => [
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		description: 'Whether to return all results or only up to a given limit',
		displayOptions: show(resource, [operation]),
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1 },
		default: 50,
		description: 'Max number of results to return',
		displayOptions: { show: { resource: [resource], operation: [operation], returnAll: [false] } },
	},
];

const performanceDays = (resource: string, options: number[] | null): INodeProperties => ({
	displayName: 'Days',
	name: 'days',
	default: 30,
	description: 'Reporting window in days, ending now',
	displayOptions: show(resource, ['getPerformance']),
	...(options
		? {
				type: 'options',
				options: options.map((days) => ({ name: `Last ${days} Days`, value: days })),
			}
		: { type: 'number', typeOptions: { minValue: 1, maxValue: 90 } }),
});

export const nodeProperties: INodeProperties[] = [
	{
		displayName: 'Resource',
		name: 'resource',
		type: 'options',
		noDataExpression: true,
		options: [
			{ name: 'Account', value: 'account' },
			{ name: 'Automation', value: 'automation' },
			{ name: 'Contact', value: 'contact' },
			{ name: 'Post', value: 'post' },
			{ name: 'Workspace', value: 'workspace' },
		],
		default: 'automation',
	},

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
		],
		default: 'getAll',
	},
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['automation'] } },
		options: [
			{
				name: 'Disable',
				value: 'disable',
				description: 'Turn an automation off',
				action: 'Disable an automation',
			},
			{
				name: 'Enable',
				value: 'enable',
				description: 'Turn an automation on',
				action: 'Enable an automation',
			},
			{
				name: 'Get',
				value: 'get',
				description: "Get an automation's triggers, replies and targets",
				action: 'Get an automation',
			},
			{
				name: 'Get Activity',
				value: 'getActivity',
				description: 'List the comments and messages an automation answered, newest first',
				action: 'Get automation activity',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'List automations',
				action: 'Get many automations',
			},
			{
				name: 'Get Performance',
				value: 'getPerformance',
				description: "Get an automation's interactions, DMs and link clicks",
				action: 'Get automation performance',
			},
		],
		default: 'getAll',
	},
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

	{
		...workspaceField,
		displayOptions: { show: { resource: ['account', 'automation', 'contact', 'post'] } },
	},
	{ ...workspaceField, displayOptions: show('workspace', ['getPerformance']) },

	{ ...accountOption, required: true, displayOptions: show('account', ['getPerformance']) },
	{ ...accountOption, required: true, displayOptions: show('post', ['getAll']) },

	{
		displayName: 'Automation Name or ID',
		name: 'automationId',
		type: 'options',
		typeOptions: { loadOptionsMethod: 'getAutomations', loadOptionsDependsOn: ['workspaceId'] },
		required: true,
		default: '',
		description:
			'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
		displayOptions: show('automation', [
			'get',
			'enable',
			'disable',
			'getPerformance',
			'getActivity',
		]),
	},

	...returnAllAndLimit('automation', 'getAll'),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: show('automation', ['getAll']),
		options: [
			accountOption,
			{
				displayName: 'Enabled',
				name: 'enabled',
				type: 'boolean',
				default: true,
				description: 'Whether to return only automations that are on, or only ones that are off',
			},
			{
				displayName: 'Search',
				name: 'search',
				type: 'string',
				default: '',
				description: 'Return automations whose name contains this text',
			},
		],
	},
	...returnAllAndLimit('automation', 'getActivity'),
	performanceDays('automation', null),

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
				displayName: 'Search',
				name: 'search',
				type: 'string',
				default: '',
				description: 'Return contacts whose name or email contains this text',
			},
		],
	},

	performanceDays('account', null),

	{
		displayName: 'Limit',
		name: 'postLimit',
		type: 'number',
		typeOptions: { minValue: 1, maxValue: 50 },
		default: 24,
		description: 'Max number of results to return',
		displayOptions: show('post', ['getAll']),
	},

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
