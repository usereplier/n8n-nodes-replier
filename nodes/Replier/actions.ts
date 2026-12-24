import type { IDataObject, IExecuteFunctions } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

import {
	accountPath,
	parseJsonObject,
	replierPages,
	replierRequest,
	splitAccount,
	splitList,
	toIsoInZone,
	workspacePath,
} from './GenericFunctions';
import { PAGE_SIZE } from './descriptions/shared';

const COMMAS_OR_LINES = /[,\n]/;
const LINES = /\n/;

export async function run(
	this: IExecuteFunctions,
	resource: string,
	operation: string,
	i: number,
): Promise<IDataObject[]> {
	const param = <T = unknown>(name: string, fallback?: T) =>
		this.getNodeParameter(name, i, fallback) as T;
	const request = (
		method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
		path: string,
		options: { qs?: IDataObject; body?: IDataObject; idempotent?: boolean } = {},
	) => replierRequest.call(this, method, path, options, i);
	const get = (path: string, qs?: IDataObject) => request('GET', path, { qs });
	const date = (value: unknown) => {
		if (value && typeof value === 'object' && 'toISO' in value) {
			return (value as { toISO: () => string }).toISO();
		}
		return typeof value === 'string' && value ? toIsoInZone(value, this.getTimezone()) : undefined;
	};
	const unsupported = () =>
		new NodeOperationError(
			this.getNode(),
			`The operation "${operation}" is not supported for "${resource}"`,
			{ itemIndex: i },
		);

	if (resource === 'workspace' && operation === 'getAll') {
		const { workspaces } = await get('/workspaces');
		return (workspaces as IDataObject[] | undefined) ?? [];
	}

	const workspaceId = param<string>('workspaceId');
	const workspace = workspacePath(workspaceId);
	const page = (path: string, key: string, qs: IDataObject) =>
		replierPages.call(
			this,
			path,
			key,
			qs,
			{
				returnAll: param<boolean>('returnAll'),
				limit: param<number>('limit', PAGE_SIZE),
				pageSize: PAGE_SIZE,
			},
			i,
		);

	if (resource === 'workspace' && operation === 'getPerformance') {
		const filters = param<IDataObject>('filters');
		const options = param<IDataObject>('performanceOptions');
		return [
			await get(`${workspace}/performance`, {
				...splitAccount(filters.account),
				days: param<number>('days'),
				timezone: options.timezone,
				start_date: options.startDate,
				end_date: options.endDate,
			}),
		];
	}

	if (resource === 'account') {
		if (operation === 'getAll') {
			const { accounts } = await get(`${workspace}/accounts`);
			return (accounts as IDataObject[] | undefined) ?? [];
		}
		if (operation === 'getPerformance') {
			return [
				await get(`${accountPath(workspaceId, param('account'))}/performance`, {
					days: param<number>('days'),
				}),
			];
		}
		if (operation === 'getStories') {
			const { channel, account_id } = splitAccount(param('account'));
			if (channel !== 'instagram') {
				throw new NodeOperationError(this.getNode(), 'Stories are only on Instagram accounts', {
					itemIndex: i,
				});
			}
			const { stories } = await get(
				`${workspace}/accounts/instagram/${encodeURIComponent(String(account_id))}/stories`,
				{ limit: param<number>('storyLimit') },
			);
			return (stories as IDataObject[] | undefined) ?? [];
		}
		throw unsupported();
	}

	if (resource === 'post' && operation === 'getAll') {
		const { posts } = await get(`${accountPath(workspaceId, param('account'))}/posts`, {
			limit: param<number>('postLimit'),
		});
		return (posts as IDataObject[] | undefined) ?? [];
	}

	if (resource === 'contact' && operation === 'getAll') {
		const filters = param<IDataObject>('filters');
		return page(`${workspace}/contacts`, 'contacts', {
			...splitAccount(filters.account),
			search: filters.search,
			email_collected_after: date(filters.emailCollectedAfter),
		});
	}

	if (resource === 'catchUp') {
		if (operation === 'getAll') {
			const filters = param<IDataObject>('filters');
			return page(`${workspace}/catch-up`, 'items', splitAccount(filters.account));
		}
		if (operation === 'send') {
			const sent = await request('POST', `${workspace}/catch-up`, {
				idempotent: true,
				body: {
					items: [
						{
							channel: param<string>('channel'),
							event_id: param<string>('eventId'),
							automation_id: param<string>('catchUpAutomationId'),
							target_id: param<string>('targetId'),
							automation_version: Number(param('automationVersion')),
						},
					],
				},
			});
			delete sent.workspace;
			return [sent];
		}
		throw unsupported();
	}

	if (resource === 'automation') {
		return automation.call(this, operation, i, { workspace, page, request, unsupported });
	}

	if (resource === 'scheduledPost') {
		const posts = `${workspace}/scheduled-posts`;
		if (operation === 'create') {
			const fields = param<IDataObject>('additionalFields');
			const action = param<string>('action');
			const mediaIds: string[] = [];
			for (const url of splitList(param('mediaUrls'), COMMAS_OR_LINES)) {
				const uploaded = await request('POST', `${workspace}/post-media`, { body: { url } });
				mediaIds.push((uploaded.media as IDataObject).id as string);
			}
			const created = await request('POST', posts, {
				idempotent: true,
				body: {
					channels: splitList(param('accounts'), COMMAS_OR_LINES).map((account) => {
						const { channel, account_id } = splitAccount(account);
						return { channel, account_id };
					}),
					action,
					media_ids: mediaIds,
					caption: param<string>('caption'),
					publish_at: action === 'schedule' ? date(param('publishAt')) : undefined,
					time_zone: this.getTimezone(),
					first_comment: fields.firstComment,
					share_to_feed: fields.shareToFeed,
					automation_id: fields.automationId,
				},
			});
			return [created.post as IDataObject];
		}
		if (operation === 'getAll') {
			const filters = param<IDataObject>('filters');
			const listed = await get(posts, { start: date(filters.start), end: date(filters.end) });
			const seen = new Set<string>();
			return [
				...((listed.posts as IDataObject[] | undefined) ?? []),
				...(filters.includeDrafts === false
					? []
					: ((listed.drafts as IDataObject[] | undefined) ?? [])),
			].filter((post) => !seen.has(post.id as string) && Boolean(seen.add(post.id as string)));
		}
		const post = `${posts}/${encodeURIComponent(param<string>('scheduledPostId'))}`;
		if (operation === 'get') return [(await get(post)).post as IDataObject];
		if (operation === 'publish') {
			return [
				(await request('POST', `${post}/publish`, { idempotent: true, body: {} }))
					.post as IDataObject,
			];
		}
		if (operation === 'cancel') {
			const cancelled = await request('POST', `${post}/cancel`, { body: {} });
			delete cancelled.workspace;
			return [cancelled];
		}
		throw unsupported();
	}

	throw unsupported();
}

async function automation(
	this: IExecuteFunctions,
	operation: string,
	i: number,
	{
		workspace,
		page,
		request,
		unsupported,
	}: {
		workspace: string;
		page: (path: string, key: string, qs: IDataObject) => Promise<IDataObject[]>;
		request: (
			method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
			path: string,
			options?: { qs?: IDataObject; body?: IDataObject; idempotent?: boolean },
		) => Promise<IDataObject>;
		unsupported: () => Error;
	},
): Promise<IDataObject[]> {
	const param = <T = unknown>(name: string, fallback?: T) =>
		this.getNodeParameter(name, i, fallback) as T;
	const automations = `${workspace}/automations`;

	if (operation === 'getAll') {
		const filters = param<IDataObject>('filters');
		return page(automations, 'automations', {
			...splitAccount(filters.account),
			search: filters.search,
			enabled: filters.enabled,
		});
	}

	if (operation === 'create') {
		const fields = param<IDataObject>('additionalFields');
		const { channel, account_id } = splitAccount(param('account'));
		const target = param<string>('target');
		const created = await request('POST', automations, {
			body: {
				name: param<string>('name'),
				targets: [
					{
						channel,
						account_id,
						target_type: target,
						post_id: target === 'post' ? param<string>('postId') : null,
					},
				],
				keywords: splitList(param('keywords'), COMMAS_OR_LINES),
				dm_message: param<string>('dmMessage'),
				enabled: fields.enabled,
				link_url: fields.linkUrl,
				link_button_title: fields.linkButtonTitle,
				move_targets: fields.moveTargets,
				...messageFields(fields),
			},
		});
		return [created.automation as IDataObject];
	}

	const automation = `${automations}/${encodeURIComponent(param<string>('automationId'))}`;
	const current = async () =>
		(await request('GET', automation)).automation as IDataObject & { version: number };

	if (operation === 'get') return [await current()];
	if (operation === 'enable' || operation === 'disable') {
		const updated = await request('PATCH', automation, {
			body: { enabled: operation === 'enable' },
		});
		return [updated.automation as IDataObject];
	}
	if (operation === 'update') {
		const fields = param<IDataObject>('updateFields');
		const updated = await request('PATCH', automation, {
			body: {
				expected_version: (await current()).version,
				name: fields.name,
				enabled: fields.enabled,
				keywords:
					fields.keywords === undefined ? undefined : splitList(fields.keywords, COMMAS_OR_LINES),
				dm_message: fields.dmMessage,
				...messageFields(fields),
			},
		});
		return [updated.automation as IDataObject];
	}
	if (operation === 'delete') {
		const deleted = await request('DELETE', automation, {
			qs: { expected_version: (await current()).version },
		});
		delete deleted.workspace;
		return [deleted];
	}
	if (operation === 'getPerformance') {
		return [
			await request('GET', `${automation}/performance`, { qs: { days: param<number>('days') } }),
		];
	}
	if (operation === 'getActivity') return page(`${automation}/activity`, 'activity', {});
	throw unsupported();
}

function messageFields(fields: IDataObject): IDataObject {
	const publicReplies = splitList(fields.publicReplies, LINES);
	return {
		public_reply_enabled: fields.publicReplyEnabled,
		public_replies: publicReplies.length ? publicReplies : undefined,
		dm_enabled: fields.dmEnabled,
		follow_gate_enabled: fields.followGateEnabled,
		gates:
			fields.emailRequest === undefined
				? undefined
				: {
						email: fields.emailRequest
							? fields.emailRequestMessage
								? { message: fields.emailRequestMessage }
								: {}
							: null,
					},
		...parseJsonObject(fields.otherFields),
	};
}
