import type { INodeProperties } from 'n8n-workflow';

import { show } from './shared';

export const scheduledPostProperties: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['scheduledPost'] } },
		options: [
			{
				name: 'Cancel',
				value: 'cancel',
				description: "Cancel a post that hasn't gone out and delete its files",
				action: 'Cancel a scheduled post',
			},
			{
				name: 'Create',
				value: 'create',
				description: 'Publish a post now, schedule it, or save it as a draft',
				action: 'Create a scheduled post',
			},
			{
				name: 'Get',
				value: 'get',
				description: "Get a post and each account's publishing status",
				action: 'Get a scheduled post',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'List scheduled posts and drafts',
				action: 'Get many scheduled posts',
			},
			{
				name: 'Publish Now',
				value: 'publish',
				description: "Publish a draft or scheduled post now, or retry a failed post's accounts",
				action: 'Publish a scheduled post now',
			},
		],
		default: 'create',
	},

	{
		displayName: 'Post ID',
		name: 'scheduledPostId',
		type: 'string',
		required: true,
		default: '',
		description: 'The ID Create or Get Many returned',
		displayOptions: show('scheduledPost', ['get', 'publish', 'cancel']),
	},

	{
		displayName: 'Account Names or IDs',
		name: 'accounts',
		type: 'multiOptions',
		typeOptions: {
			loadOptionsMethod: 'getPublishingAccounts',
			loadOptionsDependsOn: ['workspaceId'],
		},
		required: true,
		default: [],
		description:
			'The Instagram accounts and Facebook Pages to post to. Choose from the list, or specify IDs using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		hint: 'An ID is the channel and the account ID, such as instagram:17841400000000000',
		displayOptions: show('scheduledPost', ['create']),
	},
	{
		displayName: 'Media URLs',
		name: 'mediaUrls',
		type: 'string',
		typeOptions: { rows: 3 },
		required: true,
		default: '',
		placeholder: 'https://example.com/photo.jpg',
		description:
			'Public HTTPS links, one per line: one photo, one video (a Reel), or 2 to 20 files for a carousel',
		displayOptions: show('scheduledPost', ['create']),
	},
	{
		displayName: 'Caption',
		name: 'caption',
		type: 'string',
		typeOptions: { rows: 4 },
		default: '',
		displayOptions: show('scheduledPost', ['create']),
	},
	{
		displayName: 'When',
		name: 'action',
		type: 'options',
		default: 'publish_now',
		displayOptions: show('scheduledPost', ['create']),
		options: [
			{ name: 'Publish Now', value: 'publish_now' },
			{ name: 'Schedule', value: 'schedule' },
			{ name: 'Save as Draft', value: 'draft' },
		],
	},
	{
		displayName: 'Publish At',
		name: 'publishAt',
		type: 'dateTime',
		required: true,
		default: '',
		description:
			"At least 3 minutes and at most a year ahead. A time without a time zone is read in the workflow's time zone.",
		displayOptions: {
			show: { resource: ['scheduledPost'], operation: ['create'], action: ['schedule'] },
		},
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: show('scheduledPost', ['create']),
		options: [
			{
				displayName: 'Automation Name or ID',
				name: 'automationId',
				type: 'options',
				typeOptions: {
					loadOptionsMethod: 'getAutomations',
					loadOptionsDependsOn: ['workspaceId'],
				},
				default: '',
				description:
					'An automation that answers the post\'s comments once it is out. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
			{
				displayName: 'First Comment',
				name: 'firstComment',
				type: 'string',
				default: '',
				description: 'A comment posted on the post right after it goes out',
			},
			{
				displayName: 'Share Reel to Feed',
				name: 'shareToFeed',
				type: 'boolean',
				default: true,
				description: 'Whether an Instagram Reel also shows in the feed, not only the Reels tab',
			},
		],
	},

	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: show('scheduledPost', ['getAll']),
		options: [
			{
				displayName: 'From',
				name: 'start',
				type: 'dateTime',
				default: '',
				description: 'Posts going out from this time. Defaults to now.',
			},
			{
				displayName: 'Include Drafts',
				name: 'includeDrafts',
				type: 'boolean',
				default: true,
				description: 'Whether to also return drafts without a time',
			},
			{
				displayName: 'To',
				name: 'end',
				type: 'dateTime',
				default: '',
				description:
					'Posts going out until this time, at most 62 days after From. Defaults to 31 days.',
			},
		],
	},
];
