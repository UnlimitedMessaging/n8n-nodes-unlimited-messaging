# n8n-nodes-unlimited-messaging

[![npm version](https://img.shields.io/npm/v/n8n-nodes-unlimited-messaging?style=flat-square&color=cb0000)](https://www.npmjs.com/package/n8n-nodes-unlimited-messaging)
[![npm downloads](https://img.shields.io/npm/dm/n8n-nodes-unlimited-messaging?style=flat-square&color=cb0000)](https://www.npmjs.com/package/n8n-nodes-unlimited-messaging)
[![CI](https://img.shields.io/github/actions/workflow/status/UnlimitedMessaging/n8n-nodes-unlimited-messaging/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/UnlimitedMessaging/n8n-nodes-unlimited-messaging/actions/workflows/ci.yml)
[![License](https://img.shields.io/npm/l/n8n-nodes-unlimited-messaging?style=flat-square)](LICENSE)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/UnlimitedMessaging/n8n-nodes-unlimited-messaging/badge)](https://scorecard.dev/viewer/?uri=github.com/UnlimitedMessaging/n8n-nodes-unlimited-messaging)

Official [n8n](https://n8n.io) community node for [Unlimited Messaging](https://unlimitedmessaging.app?utm_source=n8n&utm_medium=readme&utm_campaign=n8n_node): send and read WhatsApp, email and SMS from your own accounts, straight from your n8n workflows: your WhatsApp number (linked by QR code), your mailbox (IMAP/SMTP) and your Android phone (SMS through the free open source app). No Meta Business verification, no template approval, no per-message fee.

[Features](#features) · [Installation](#installation) · [Credentials](#credentials) · [Operations](#operations) · [Examples](#examples) · [AI prompt](#ai-prompt) · [Compatibility](#compatibility) · [Development](#development) · [Resources](#resources)

## Features

- **WhatsApp** from your own number: send to a phone number or a group, read sent and received messages.
- **Email** from your own mailbox: subject, HTML body and sender name.
- **SMS** from your own Android phone, through the free open source [Android app](https://github.com/UnlimitedMessaging/unlimited-messaging-android).
- **Reply in the conversation**: answer a received message in the same WhatsApp chat (quoted), the same email thread ("Re:") or by SMS to the same number, with **Reply To Message ID**.
- **Verify webhooks**: check that an event received by a Webhook node really comes from Unlimited Messaging (signature and timestamp), without any Code node.
- **Read your history**: list messages with filters (channel, status, account, text search) and automatic pagination, or get one message with its delivery status.
- **Usable as an AI agent tool** in n8n.
- **Free plan**: EUR 0, no credit card, unlimited WhatsApp messages. Every plan includes email and SMS. Medium is EUR 13/month, Max EUR 19/month (webhooks, media and attachments are on Max). See [pricing](https://unlimitedmessaging.app?utm_source=n8n&utm_medium=readme&utm_campaign=n8n_node).

## Installation

Follow the [community nodes installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n documentation.

In short, on a self-hosted n8n: **Settings > Community Nodes > Install**, then enter:

```text
n8n-nodes-unlimited-messaging
```

## Credentials

1. Create a free account on [app.unlimitedmessaging.app](https://app.unlimitedmessaging.app?utm_source=n8n&utm_medium=readme&utm_campaign=n8n_node) and link at least one account: your WhatsApp number (scan a QR code), your mailbox, or your Android phone for SMS (install the app and sign in).
2. Open the [API page](https://app.unlimitedmessaging.app/api?utm_source=n8n&utm_medium=readme&utm_campaign=n8n_node) and generate an API token.
3. In n8n, create a credential of type **Unlimited Messaging API** and paste the token.
4. Click **Test**: n8n calls the API with your token and confirms it is valid.
5. Optional, to receive webhooks (Max plan): paste the secret (`whsec_...`) shown when you create a webhook in Unlimited Messaging into **Webhook Signing Secret**. Only **Webhook > Verify Signature** reads it; it is never sent anywhere.

## Operations

### Message

| Operation | What it does |
| --------- | ------------ |
| **Send**  | Send one message: by WhatsApp to a phone number or group, by email to an email address (with a Subject), or by SMS to a phone number when **Account ID** is one of your SMS accounts. With **Reply To Message ID** (Additional Fields) instead of a Recipient, it answers that message in its own conversation, from the same account |
| **Get**   | Get one message by its ID, with its delivery status |
| **List**  | List messages, filtered by channel, status, account or text search, with automatic pagination |

### Account

| Operation | What it does |
| --------- | ------------ |
| **List**  | List the accounts linked to your Unlimited Messaging account (WhatsApp numbers, mailboxes, Android phones for SMS), with their `id` to use as **Account ID** |

### Webhook

| Operation | What it does |
| --------- | ------------ |
| **Verify Signature** | Put it right after a **Webhook** node that receives Unlimited Messaging events. It checks the `webhook-signature` (HMAC-SHA256, [Standard Webhooks](https://www.standardwebhooks.com)) with the credential's **Webhook Signing Secret** and refuses a `webhook-timestamp` more than 5 minutes away (configurable). Each item comes out with `verified` (true or false) and `reason` (`valid`, `missing_headers`, `invalid_timestamp`, `timestamp_out_of_tolerance`, `invalid_signature`), or is discarded, or stops the node, as you choose in **On Invalid Signature** |

The signature covers the body exactly as sent. Turn on **Raw Body** in the Webhook node's options and the operation uses those bytes (binary property `data`); without it, it re-serialises the parsed body, which gives the same bytes for the compact JSON Unlimited Messaging sends.

Sending on several channels in one request (`to` + `channels`) is available through the [API and SDKs](https://docs.unlimitedmessaging.app), not yet in this node.

> The Account resource was called **SIM** in earlier versions. Existing workflows keep working unchanged: only the labels changed.

## Examples

### Send a WhatsApp when a form is submitted

Put the node after any trigger (form, webhook, new row in a sheet, new order) and set:

```text
Resource:   Message
Operation:  Send
Recipient:  +33612345678          (or an expression such as {{ $json.phone }})
Text:       Thanks {{ $json.name }}, we received your request.
Account ID: leave empty to use your only WhatsApp account
```

### Send an email

```text
Resource:   Message
Operation:  Send
Recipient:  {{ $json.email }}
Text:       Your order has shipped.
Additional Fields:
  Subject:  Your order has shipped
```

### Send an SMS

Run **Account > List** once and copy the `id` of the account whose `channel` is `SMS`, then:

```text
Resource:   Message
Operation:  Send
Recipient:  +33612345678
Text:       Your code is 482913
Account ID: <the id of your SMS account>
```

### Answer a received message in its conversation

After a Webhook node receiving `message.received` (and **Webhook > Verify Signature**):

```text
Resource:   Message
Operation:  Send
Recipient:  leave empty
Text:       Thanks, we got your message.
Additional Fields:
  Reply To Message ID:  {{ $json.body.data.message.id }}
```

On WhatsApp it quotes the message in the same chat; on email it answers in the same thread with "Re: " and the original subject; on SMS it texts the same number from the same phone.

### Find the messages that failed

```text
Resource:    Message
Operation:   List
Return All:  true
Filters:
  Status:    FAILED
```

A step-by-step guide is available at [unlimitedmessaging.app/articles/n8n](https://unlimitedmessaging.app/articles/n8n?utm_source=n8n&utm_medium=readme&utm_campaign=n8n_node).

### Ready-made workflows

Seven workflows to import, from an AI front desk answering WhatsApp and email with a human handover, or an AI agent answering WhatsApp, to WooCommerce order confirmations and a daily AI digest of your messages: see [`templates/`](templates).

## AI prompt

Paste this into Claude Code, Cursor, Codex, Lovable or any coding assistant to get started:

~~~text
Add Unlimited Messaging (https://unlimitedmessaging.app) to this project so it can send and receive WhatsApp, email and SMS.

What it is: one API that sends from my own accounts, my WhatsApp number (linked by QR code), my mailbox (IMAP/SMTP) and my Android phone (SMS through the free open source app). The Free plan has unlimited messages and needs no credit card.

Pick the integration that fits this project:
- SDK: TypeScript `npm install @unlimited-messaging/sdk`, Python `pip install unlimited-messaging`.
- REST API: POST https://api.unlimitedmessaging.app/message with `Authorization: Bearer <UM_API_KEY>`, up to three channels (WHATSAPP, EMAIL, SMS) in one request.
- MCP server: https://mcp.unlimitedmessaging.app (OAuth 2.1), to send and read messages straight from an AI assistant.
- No code: the n8n node or the WordPress / WooCommerce plugin.

Steps:
1. I sign up at https://app.unlimitedmessaging.app and link at least one account (WhatsApp, mailbox or Android phone).
2. I create an API key there; store it as a secret named UM_API_KEY, server side only.
3. Write the code that sends a message, and a webhook receiver if I need incoming messages (webhooks are on the Max plan).
4. On every API call, send the headers `X-UM-Agent: <your agent name, e.g. claude-code, codex, cursor>` and `X-UM-Language: <this project's language, e.g. typescript, python>`.

Docs: https://docs.unlimitedmessaging.app
Ask me which channels I need and for a test phone number or email address before sending anything.
~~~

## Compatibility

- Built on the n8n nodes API version 1, works on current n8n releases (self-hosted).
- Requires Node.js 18 or later on the n8n host.

## Development

```bash
npm install
npm run lint     # n8n community node rules
npm run build    # compiles to dist/
npm test         # unit tests of the built node (signature check, replies)
npm run check:contract   # the node still matches the public API (after build)
```

`check:contract` compares [contract/uses.json](contract/uses.json), the list of every endpoint and field the node uses, with the public [openapi.yaml](https://github.com/UnlimitedMessaging/unlimited-messaging-sdk/blob/main/openapi.yaml), and runs the built node against a fake API to make sure the list is complete. CI runs it on every push and every day. When you add a call or a field to the node, add it to `contract/uses.json` too.

To try your changes in a local n8n, see [Run your node locally](https://docs.n8n.io/integrations/creating-nodes/test/run-node-locally/).

### Releasing

Bump `version` in `package.json` and merge to `main`. The [publish workflow](.github/workflows/publish.yml) notices that this version is not on npm yet, publishes it with npm provenance from GitHub Actions, then tags it and creates the GitHub release. n8n detects the new version on npm and reviews it automatically.

## Resources

- [Unlimited Messaging](https://unlimitedmessaging.app?utm_source=n8n&utm_medium=readme&utm_campaign=n8n_node)
- [n8n guide](https://unlimitedmessaging.app/articles/n8n?utm_source=n8n&utm_medium=readme&utm_campaign=n8n_node)
- [API documentation](https://docs.unlimitedmessaging.app)
- [TypeScript and Python SDKs](https://github.com/UnlimitedMessaging/unlimited-messaging-sdk)
- [MCP server](https://github.com/UnlimitedMessaging/unlimited-messaging-mcp)
- [Android SMS gateway app](https://github.com/UnlimitedMessaging/unlimited-messaging-android)
- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [Discord](https://discord.gg/danrEJV5Xx)

## License

[MIT](LICENSE)
