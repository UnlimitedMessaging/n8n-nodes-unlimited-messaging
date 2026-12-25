# AI front desk for WhatsApp and email with human handover, using Unlimited Messaging

Categories: AI, Customer support, Communication
Nodes: Webhook, Edit Fields, Code, Remove Duplicates, Switch, If, Data Table, AI Agent, OpenAI Chat Model, Simple Memory, Structured Output Parser, Unlimited Messaging (community node `n8n-nodes-unlimited-messaging`, verified)

## Who is this for
Small businesses (salons, shops, studios, agencies) whose customers write both on WhatsApp and by email, to the owner's own number and own mailbox, and who want routine questions answered at once without losing the human touch on anything that matters.

## What it does
- Receives every event from Unlimited Messaging on one webhook and checks its signature with the node's **Verify Signature** operation (Standard Webhooks, HMAC-SHA256 over the raw body, 5-minute timestamp window), using the secret stored in the credential. Unsigned, forged or replayed requests are dropped.
- Drops groups, channels you did not enable, automatic email senders (no-reply, mailer-daemon) and empty messages, and skips duplicate deliveries (webhooks are at least once).
- Answers WhatsApp and email with the same AI agent, from your business facts only, with a memory per conversation. The reply goes back with the node's **Reply To Message ID**: a quoted reply in the same WhatsApp chat, or a "Re:" email in the same thread, from the same account.
- The AI must return structured output (`answer`, `needs_human`, `reason`). Only a non-empty answer under 1 500 characters that does not need a human is sent.
- Hands over to you when the customer asks for a person (your keywords), when the AI says it cannot answer, or when the AI step fails: the bot pauses in that conversation, tells the customer someone will answer, and notifies you on WhatsApp with the reason and the message, or by email if the WhatsApp notification fails.
- When you answer a WhatsApp chat yourself from your phone, the bot steps back in that chat. Send `#bot on` in the chat to hand it back. Pauses expire after `pauseHours`.
- Voice notes are answered from their transcript once it is ready; photos, files and long audios get a short "please write your question" reply.
- If the reply cannot be sent (account disconnected, API error), you get an email with the customer's message and the prepared answer.

## Requirements
- An [Unlimited Messaging](https://app.unlimitedmessaging.app?utm_source=n8n&utm_medium=template&utm_campaign=ai_front_desk) account on the Max plan (webhooks and voice transcripts), with your WhatsApp number linked by QR code and your mailbox connected.
- The community node `n8n-nodes-unlimited-messaging`, version 0.1.42 or later (tested with 0.1.42). It is verified, so it works on n8n Cloud and self-hosted. Install: Settings > Community nodes > `n8n-nodes-unlimited-messaging` ([repository](https://github.com/UnlimitedMessaging/n8n-nodes-unlimited-messaging)).
- An OpenAI API key, or any chat model n8n supports.
- n8n with Data Tables. Tested on n8n 3.7.6.

## Setup
1. In Unlimited Messaging > Webhooks, create a webhook with the **Production URL** of **Unlimited Messaging event** and the events `message.received`, `message.self_sent` and `message.transcribed`. Copy the `whsec_` secret it shows once.
2. Add an **Unlimited Messaging API** credential: the API key from the app's API page, and that secret in **Webhook Signing Secret**. Select it in every Unlimited Messaging node.
3. Add your OpenAI credential to **OpenAI Chat Model**.
4. In n8n, create a data table named `front_desk_pauses` with the columns `conversation` (string), `pausedUntil` (date) and `reason` (string).
5. Fill **Settings**: `businessFacts`, your own WhatsApp number in `ownerWhatsApp` (a different number from the one linked) and `ownerEmail`, then the keywords, pause length and the two automatic replies.
6. Activate the workflow and write to your number from another phone.

## Customize
- Add `SMS` to `answerChannels` to answer texts received on your Android phone too (replies go back by SMS).
- Swap the model for Claude, Gemini, Mistral or a local one; give the agent tools such as a calendar or an order lookup.
- Replace Simple Memory with Postgres or Redis memory if you run n8n in queue mode.

## Good to know
- "Sent" here means accepted by Unlimited Messaging. A message that fails later is reported by the `message.status` event, which this workflow does not handle.
- Your own handwritten replies pause the bot on WhatsApp only. On email, the pause starts at the handover and ends after `pauseHours`.
- Two messages sent within seconds can get two answers.
- Leave the Webhook node's **Raw Body** option on: the signature is checked on the exact bytes received.
