# n8n-nodes-replier

This is an n8n community node for [Replier](https://usereplier.com), comment-to-DM automation for Instagram and Facebook. It lets you read your automations, their results and the contacts they collected, and turn automations on and off, from n8n workflows and AI agents.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/sustainable-use-license/) workflow automation platform.

[Installation](#installation) · [Operations](#operations) · [Credentials](#credentials) · [Compatibility](#compatibility) · [Usage](#usage) · [Resources](#resources)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation. The package name is `n8n-nodes-replier`.

## Operations

| Resource   | Operations                                                    |
| ---------- | ------------------------------------------------------------- |
| Account    | Get Many, Get Performance                                     |
| Automation | Get, Get Many, Get Activity, Get Performance, Enable, Disable |
| Contact    | Get Many                                                      |
| Post       | Get Many                                                      |
| Workspace  | Get Many, Get Performance                                     |

- **Account**: the Instagram accounts and Facebook Pages connected to a workspace, and each one's interactions, DMs and link clicks.
- **Automation**: an automation's keywords, replies and targets; the comments and messages it answered, newest first; its results over a period; and its on/off switch.
- **Contact**: the people who interacted with your automations, with any email they gave to an email request.
- **Post**: an account's recent posts.
- **Workspace**: the workspaces you belong to, and a workspace's results for the last 7, 30, 60 or 90 days or for calendar dates in a time zone.

The node can be used as a tool by n8n's AI Agent.

## Credentials

You need a Replier account with at least one workspace.

1. In Replier, open **Account → AI connections** and click **Create API key**.
2. Name the key (for example `n8n`) and choose its access: view only, or view and change (needed for Enable and Disable).
3. Copy the key. It starts with `rpl_` and is shown once.
4. In n8n, create a **Replier API** credential and paste the key.

The key acts as you in every workspace you belong to, with your role's permissions there. You can pause or revoke it from the same page in Replier; a revoked key stops working right away.

## Compatibility

Tested with n8n 2.46.6.

## Usage

Workspace, account and automation fields offer a list to choose from. To set an account with an expression, use the channel and the account ID, such as `instagram:17841400000000000` or `facebook:100000000000000`.

Get Many operations follow Replier's pages for you: turn on **Return All**, or set a **Limit**.

## Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [Replier](https://usereplier.com)
- [Replier's MCP server](https://usereplier.com/connectors), which this node calls

## Version history

See [CHANGELOG.md](CHANGELOG.md).
