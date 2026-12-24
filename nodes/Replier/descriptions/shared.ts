import type { INodeProperties } from 'n8n-workflow';

export const PAGE_SIZE = 50;

export const show = (resource: string, operation: string[]) => ({
	show: { resource: [resource], operation },
});

export const workspaceField: INodeProperties = {
	displayName: 'Workspace Name or ID',
	name: 'workspaceId',
	type: 'options',
	typeOptions: { loadOptionsMethod: 'getWorkspaces' },
	required: true,
	default: '',
	description:
		'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
};

export const accountOption = {
	displayName: 'Account Name or ID',
	name: 'account',
	type: 'options',
	typeOptions: { loadOptionsMethod: 'getAccounts', loadOptionsDependsOn: ['workspaceId'] },
	default: '',
	description:
		'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
	hint: 'An ID is the channel and the account ID, such as instagram:17841400000000000',
} satisfies INodeProperties;

export const automationField = (resource: string, operations: string[]): INodeProperties => ({
	displayName: 'Automation Name or ID',
	name: 'automationId',
	type: 'options',
	typeOptions: { loadOptionsMethod: 'getAutomations', loadOptionsDependsOn: ['workspaceId'] },
	required: true,
	default: '',
	description:
		'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
	displayOptions: show(resource, operations),
});

export const returnAllAndLimit = (resource: string, operation: string): INodeProperties[] => [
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

export const performanceDays = (resource: string, options: number[] | null): INodeProperties => ({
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

export const otherFieldsJson: INodeProperties = {
	displayName: 'Other Fields (JSON)',
	name: 'otherFields',
	type: 'json',
	default: '{}',
	description:
		'More fields of the Replier API request, such as buttons, gates, follow_up or flow. They override the fields above.',
};
