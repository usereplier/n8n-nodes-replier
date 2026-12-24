import type { INodeProperties } from 'n8n-workflow';

import { accountProperties } from './account';
import { automationProperties } from './automation';
import { catchUpProperties } from './catchUp';
import { contactProperties } from './contact';
import { postProperties } from './post';
import { scheduledPostProperties } from './scheduledPost';
import { workspaceField } from './shared';
import { workspaceProperties } from './workspace';

const resources = [
	accountProperties,
	automationProperties,
	catchUpProperties,
	contactProperties,
	postProperties,
	scheduledPostProperties,
	workspaceProperties,
].flat();

const isOperation = (property: INodeProperties) => property.name === 'operation';

export const nodeProperties: INodeProperties[] = [
	{
		displayName: 'Resource',
		name: 'resource',
		type: 'options',
		noDataExpression: true,
		options: [
			{ name: 'Account', value: 'account' },
			{ name: 'Automation', value: 'automation' },
			{ name: 'Catch Up', value: 'catchUp' },
			{ name: 'Contact', value: 'contact' },
			{ name: 'Post', value: 'post' },
			{ name: 'Scheduled Post', value: 'scheduledPost' },
			{ name: 'Workspace', value: 'workspace' },
		],
		default: 'automation',
	},
	...resources.filter(isOperation),
	{
		...workspaceField,
		displayOptions: {
			show: {
				resource: ['account', 'automation', 'catchUp', 'contact', 'post', 'scheduledPost'],
			},
		},
	},
	...resources.filter((property) => !isOperation(property)),
];
