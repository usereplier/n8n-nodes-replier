# n8n-nodes-replier

This is an n8n community node for [Replier](https://usereplier.com), comment-to-DM automation for Instagram and Facebook. It lets n8n workflows and AI agents create and manage automations, publish and schedule posts, answer missed comments, read results and contacts, and start a workflow when an automation answers someone or collects an email.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/sustainable-use-license/) workflow automation platform.

[Installation](#installation) · [Operations](#operations) · [Credentials](#credentials) · [Compatibility](#compatibility) · [Usage](#usage) · [Resources](#resources)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation. The package name is `n8n-nodes-replier`.

## Operations

| Resource       | Operations                                                                            |
| -------------- | ------------------------------------------------------------------------------------- |
| Account        | Get Many, Get Performance, Get Stories                                                |
| Automation     | Create, Update, Delete, Get, Get Many, Get Activity, Get Performance, Enable, Disable |
| Catch Up       | Get Many, Send                                                                        |
| Contact        | Get Many                                                                              |
| Post           | Get Many                                                                              |
| Scheduled Post | Create, Get, Get Many, Publish Now, Cancel                                            |
| Workspace      | Get Many, Get Performance                                                             |

- **Account**: the Instagram accounts and Facebook Pages connected to a workspace, each one's interactions, DMs and link clicks, and an Instagram account's active stories.
- **Automation**: create an automation on a post, the next post, all future posts, story replies, story mentions or messages, with keywords (or none, for every comment), public replies, a DM with a link button and an email request; change or delete it; read its settings, the comments and messages it answered, newest first, and its results; turn it on or off. Fields the form doesn't show (reply buttons, gates, follow-ups, flows) go in **Other Fields (JSON)** with the names of the [Replier API](https://docs.usereplier.com/guides/api).
- **Catch Up**: comments, story replies and messages that match an automation but never got its reply, and sending that reply. Connect Send after Get Many to answer each item.
- **Contact**: the people who interacted with your automations, with any email they gave to an email request.
- **Post**: an account's recent posts.
- **Scheduled Post**: publish a photo, video or carousel from public links to Instagram accounts and Facebook Pages now, at a time, or as a draft, with an automation that answers its comments; read, publish or cancel it. Publishing needs a Creator or Studio plan.
- **Workspace**: the workspaces you belong to, and a workspace's results for the last 7, 30, 60 or 90 days or for calendar dates in a time zone.

### Replier Trigger

| Trigger On      | Starts the workflow when                                                                      |
| --------------- | --------------------------------------------------------------------------------------------- |
| New Interaction | an automation matched a comment, story reply, story mention or message, optionally by outcome |
| New Email       | someone replied to an email request with their email                                          |

The trigger checks Replier on the workflow's polling schedule. A new interaction arrives about 2 minutes after it happens, once its DM has gone out or stopped, so its status is final (or gated, waiting for the person). The first check after activating starts from that moment; nothing earlier is sent.

The node can be used as a tool by n8n's AI Agent.

## Credentials

You need a Replier account with at least one workspace.

1. In Replier, open **Account → Integrations** and click **Create API key**.
2. Name the key (for example `n8n`) and choose its access: view only, or view and change (needed for anything that creates, changes, sends or publishes).
3. Copy the key. It starts with `rpl_` and is shown once.
4. In n8n, create a **Replier API** credential and paste the key.

The key acts as you in every workspace you belong to, with your role's permissions there. You can pause or delete it from the same page in Replier; a paused or deleted key stops working right away.

## Compatibility

Tested with n8n 2.46.6.

## Usage

Workspace, account, post and automation fields offer a list to choose from. To set an account with an expression, use the channel and the account ID, such as `instagram:17841400000000000` or `facebook:100000000000000`.

A Scheduled Post's time without a time zone is read in the workflow's time zone.

Get Many operations follow Replier's pages for you: turn on **Return All**, or set a **Limit**.

## Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [Replier](https://usereplier.com)

## Version history

See [CHANGELOG.md](CHANGELOG.md).
