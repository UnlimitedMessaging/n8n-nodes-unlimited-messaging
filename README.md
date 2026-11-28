# n8n-nodes-unlimited-messaging

Official [n8n](https://n8n.io) community node for [Unlimited Messaging](https://unlimitedmessaging.app?utm_source=n8n&utm_medium=readme&utm_campaign=n8n_node): send and read WhatsApp messages from your own number, straight from your n8n workflows. No Meta Business verification, no template approval, no per-message fee.

[![npm version](https://img.shields.io/npm/v/n8n-nodes-unlimited-messaging?style=flat-square&color=cb0000)](https://www.npmjs.com/package/n8n-nodes-unlimited-messaging)
[![npm downloads](https://img.shields.io/npm/dm/n8n-nodes-unlimited-messaging?style=flat-square&color=cb0000)](https://www.npmjs.com/package/n8n-nodes-unlimited-messaging)
[![CI](https://img.shields.io/github/actions/workflow/status/UnlimitedMessaging/n8n-nodes-unlimited-messaging/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/UnlimitedMessaging/n8n-nodes-unlimited-messaging/actions/workflows/ci.yml)
[![License](https://img.shields.io/npm/l/n8n-nodes-unlimited-messaging?style=flat-square)](LICENSE)

[Installation](#installation) · [Credentials](#credentials) · [Operations](#operations) · [Examples](#examples) · [Compatibility](#compatibility) · [Development](#development) · [Resources](#resources)

## Installation

Follow the [community nodes installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n documentation.

In short, on a self-hosted n8n: **Settings > Community Nodes > Install**, then enter:

```text
n8n-nodes-unlimited-messaging
```

## Credentials

1. Create a free account on [app.unlimitedmessaging.app](https://app.unlimitedmessaging.app?utm_source=n8n&utm_medium=readme&utm_campaign=n8n_node) and link your WhatsApp number by scanning a QR code.
2. Open the [API page](https://app.unlimitedmessaging.app/api?utm_source=n8n&utm_medium=readme&utm_campaign=n8n_node) and generate an API token.
3. In n8n, create a credential of type **Unlimited Messaging API** and paste the token.
4. Click **Test**: n8n calls the API with your token and confirms it is valid.

## Operations

### Message

| Operation | What it does |
| --------- | ------------ |
| **Send**  | Send a WhatsApp message to a phone number |
| **Get**   | Get one message by its ID, with its delivery status |
| **List**  | List messages, filtered by status, account or text search, with automatic pagination |

### SIM

| Operation | What it does |
| --------- | ------------ |
| **List**  | List the WhatsApp accounts linked to your Unlimited Messaging account |

## Examples

### Send a WhatsApp when a form is submitted

Put the node after any trigger (form, webhook, new row in a sheet, new order) and set:

```text
Resource:   Message
Operation:  Send
Recipient:  +33612345678          (or an expression such as {{ $json.phone }})
Text:       Thanks {{ $json.name }}, we received your request.
SIM ID:     leave empty to let Unlimited Messaging pick one of your accounts
```

### Find the messages that failed

```text
Resource:    Message
Operation:   List
Return All:  true
Filters:
  Status:    FAILED
```

A step-by-step guide is available at [unlimitedmessaging.app/articles/n8n](https://unlimitedmessaging.app/articles/n8n?utm_source=n8n&utm_medium=readme&utm_campaign=n8n_node).

## Compatibility

- Built on the n8n nodes API version 1, works on current n8n releases (self-hosted).
- Requires Node.js 18 or later on the n8n host.

## Development

```bash
npm install
npm run lint     # n8n community node rules
npm run build    # compiles to dist/
```

To try your changes in a local n8n, see [Run your node locally](https://docs.n8n.io/integrations/creating-nodes/test/run-node-locally/).

### Releasing

Bump `version` in `package.json` and merge to `main`. The [publish workflow](.github/workflows/publish.yml) notices that this version is not on npm yet, publishes it with npm provenance from GitHub Actions, then tags it and creates the GitHub release. n8n detects the new version on npm and reviews it automatically.

## Resources

- [Unlimited Messaging](https://unlimitedmessaging.app?utm_source=n8n&utm_medium=readme&utm_campaign=n8n_node)
- [n8n guide](https://unlimitedmessaging.app/articles/n8n?utm_source=n8n&utm_medium=readme&utm_campaign=n8n_node)
- [API documentation](https://docs.unlimitedmessaging.app)
- [TypeScript and Python SDKs](https://github.com/UnlimitedMessaging/unlimited-messaging-sdk)
- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [Discord](https://discord.gg/danrEJV5Xx)

## License

[MIT](LICENSE)
