# Workflow templates

Ready-to-import n8n workflows built on the Unlimited Messaging node. Each one sends from **your own** WhatsApp number, mailbox or Android phone (SMS): no Meta Business account, no template approval, no per-message fee.

| Template | What it does | Plan |
| -------- | ------------ | ---- |
| [AI front desk for WhatsApp and email, with human handover](ai-front-desk-whatsapp-email) | One AI agent answers WhatsApp and email in the same conversation from your business facts, checks each webhook's signature, skips duplicates, steps back when you answer by hand, and hands the conversation to you (WhatsApp alert, email fallback) when the customer asks for a person or the AI cannot answer. | Max (webhooks) |
| [Answer WhatsApp messages with an AI agent](whatsapp-ai-agent-own-number) | An AI Agent answers incoming WhatsApp messages from your business facts, with a memory per chat, from the same number. | Max (webhooks) |
| [Log WhatsApp messages to Google Sheets, auto-reply after hours](whatsapp-inbox-google-sheets-after-hours) | One row per incoming WhatsApp message, and your away message outside opening hours. | Max (webhooks) |
| [Welcome Typeform leads on WhatsApp](typeform-lead-whatsapp-welcome) | A personal WhatsApp to every new Typeform lead within seconds, and an email to your team. | Free |
| [WooCommerce order confirmations on WhatsApp](woocommerce-order-whatsapp) | Order confirmation to the customer on WhatsApp, one-line alert to the shop owner. | Free |
| [Daily AI digest of your WhatsApp, email and SMS](daily-ai-digest-whatsapp-email-sms) | Every morning, an LLM summary of the last 24 hours of messages, sent to you on WhatsApp and by email. | Free |
| [WhatsApp appointment reminders from Google Sheets](whatsapp-reminders-from-google-sheets.json) | Every morning, a WhatsApp reminder to each customer booked for tomorrow. | Free |

Each folder holds the `workflow.json` to import and a `description.md` (who it is for, setup, how to customise).

## Import one

1. Install the node: **Settings > Community nodes > Install**, `n8n-nodes-unlimited-messaging` (it is verified, so it also works on n8n Cloud).
2. Open the template's `workflow.json`, copy its content, and paste it on an empty n8n canvas (or **Import from URL** with the file's raw GitHub link).
3. Create an **Unlimited Messaging API** credential with a key from the [API page](https://app.unlimitedmessaging.app/api?utm_source=github&utm_medium=n8n_templates&utm_campaign=n8n_templates), then follow the yellow note on the canvas.

No account yet? Create one for free on [unlimitedmessaging.app](https://unlimitedmessaging.app?utm_source=github&utm_medium=n8n_templates&utm_campaign=n8n_templates) and link your WhatsApp by scanning a QR code. API reference: [docs.unlimitedmessaging.app](https://docs.unlimitedmessaging.app).

More examples outside n8n: [python-whatsapp-bot](https://github.com/UnlimitedMessaging/python-whatsapp-bot), [node-whatsapp-bot](https://github.com/UnlimitedMessaging/node-whatsapp-bot), [chatgpt-claude-whatsapp-bot](https://github.com/UnlimitedMessaging/chatgpt-claude-whatsapp-bot), [google-sheets-whatsapp-sender](https://github.com/UnlimitedMessaging/google-sheets-whatsapp-sender).
