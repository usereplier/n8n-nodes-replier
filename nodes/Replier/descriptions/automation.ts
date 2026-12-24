import type { INodeProperties } from 'n8n-workflow';

import {
	accountOption,
	automationField,
	otherFieldsJson,
	performanceDays,
	returnAllAndLimit,
	show,
} from './shared';

const keywordsField: INodeProperties = {
	displayName: 'Keywords',
	name: 'keywords',
	type: 'string',
	default: '',
	placeholder: 'link, guide, +1',
	description:
		'Comma-separated. A comment or message that contains any of them triggers the automation, ignoring letter case. Leave empty to answer every one.',
};

const dmMessageField: INodeProperties = {
	displayName: 'DM Message',
	name: 'dmMessage',
	type: 'string',
	typeOptions: { rows: 4 },
	default: '',
	description: 'The DM sent to the person, up to 640 characters',
};

const publicRepliesField: INodeProperties = {
	displayName: 'Public Replies',
	name: 'publicReplies',
	type: 'string',
	typeOptions: { rows: 3 },
	default: '',
	description:
		'One reply per line, up to 5; Replier picks one for each comment. Leave empty to use the public replies saved in Replier.',
};

const sharedFields: INodeProperties[] = [
	{
		displayName: 'DM Enabled',
		name: 'dmEnabled',
		type: 'boolean',
		default: true,
		description: 'Whether to send the DM. Off answers post comments with the public reply only.',
	},
	{
		displayName: 'Email Request',
		name: 'emailRequest',
		type: 'boolean',
		default: false,
		description:
			'Whether to ask for an email address before sending the DM. Emails are saved to contacts.',
	},
	{
		displayName: 'Email Request Message',
		name: 'emailRequestMessage',
		type: 'string',
		default: '',
		description:
			'The message that asks for an email address. Leave empty to use the text saved in Replier.',
	},
	{
		displayName: 'Follow Gate',
		name: 'followGateEnabled',
		type: 'boolean',
		default: false,
		description: 'Whether to check that Instagram recipients follow the account before the DM',
	},
	otherFieldsJson,
	{
		displayName: 'Public Reply Enabled',
		name: 'publicReplyEnabled',
		type: 'boolean',
		default: true,
		description: 'Whether to reply publicly to post comments',
	},
];

const sorted = (fields: INodeProperties[]) =>
	fields.sort((a, b) => a.displayName.localeCompare(b.displayName));

export const automationProperties: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['automation'] } },
		options: [
			{
				name: 'Create',
				value: 'create',
				description: 'Create an automation that answers comments or messages with a reply and a DM',
				action: 'Create an automation',
			},
			{
				name: 'Delete',
				value: 'delete',
				description: 'Delete an automation so it stops answering',
				action: 'Delete an automation',
			},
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
			{
				name: 'Update',
				value: 'update',
				description: "Change an automation's keywords, replies or DM",
				action: 'Update an automation',
			},
		],
		default: 'getAll',
	},

	automationField('automation', [
		'get',
		'enable',
		'disable',
		'getPerformance',
		'getActivity',
		'update',
		'delete',
	]),

	{
		displayName: 'Name',
		name: 'name',
		type: 'string',
		required: true,
		default: '',
		description: 'Shown in Replier, up to 80 characters',
		displayOptions: show('automation', ['create']),
	},
	{ ...accountOption, required: true, displayOptions: show('automation', ['create']) },
	{
		displayName: 'Answer',
		name: 'target',
		type: 'options',
		default: 'post',
		displayOptions: show('automation', ['create']),
		options: [
			{
				name: 'All Future Posts',
				value: 'all_future_posts',
				description: 'New comments on every post of the account',
			},
			{
				name: 'Comments on a Post',
				value: 'post',
			},
			{
				name: 'Messages',
				value: 'message',
				description: 'DMs sent to the account',
			},
			{
				name: 'Next Post',
				value: 'next_post',
				description: 'Comments on the next post published outside Replier',
			},
			{
				name: 'Story Mentions',
				value: 'story_mentions',
				description: 'Instagram: people who mention the account in their story',
			},
			{
				name: 'Story Replies',
				value: 'story_replies',
				description: "Instagram: replies to the account's stories",
			},
		],
	},
	{
		displayName: 'Post Name or ID',
		name: 'postId',
		type: 'options',
		typeOptions: { loadOptionsMethod: 'getPosts', loadOptionsDependsOn: ['account'] },
		required: true,
		default: '',
		description:
			'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
		displayOptions: { show: { resource: ['automation'], operation: ['create'], target: ['post'] } },
	},
	{ ...keywordsField, displayOptions: show('automation', ['create']) },
	{ ...dmMessageField, displayOptions: show('automation', ['create']) },
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: show('automation', ['create']),
		options: sorted([
			...sharedFields,
			{
				displayName: 'Enabled',
				name: 'enabled',
				type: 'boolean',
				default: true,
				description: 'Whether the automation starts answering right away',
			},
			{
				displayName: 'Link Button Title',
				name: 'linkButtonTitle',
				type: 'string',
				default: 'Open link',
				description: 'The link button label, up to 20 characters',
			},
			{
				displayName: 'Link URL',
				name: 'linkUrl',
				type: 'string',
				default: '',
				placeholder: 'https://example.com/guide',
				description: 'A link button under the DM',
			},
			{
				displayName: 'Move Post From Another Automation',
				name: 'moveTargets',
				type: 'boolean',
				default: false,
				description:
					'Whether to take the post off another automation that answers it. Off fails when the post already has one.',
			},
			publicRepliesField,
		]),
	},

	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: show('automation', ['update']),
		options: sorted([
			...sharedFields,
			dmMessageField,
			{
				displayName: 'Enabled',
				name: 'enabled',
				type: 'boolean',
				default: true,
				description: 'Whether the automation answers',
			},
			{ ...keywordsField, description: `${keywordsField.description} Replaces the current list.` },
			{
				displayName: 'Name',
				name: 'name',
				type: 'string',
				default: '',
				description: 'Shown in Replier, up to 80 characters',
			},
			{
				...publicRepliesField,
				description: 'One reply per line, up to 5. Replaces the current ones.',
			},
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
];
