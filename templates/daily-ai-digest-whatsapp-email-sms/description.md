# Get a daily AI digest of your WhatsApp, email and SMS messages

Categories: AI, Productivity, Communication
Nodes: Schedule Trigger, Edit Fields, Unlimited Messaging (community node `n8n-nodes-unlimited-messaging`, verified), Code, Basic LLM Chain, OpenAI Chat Model

## Who is this for
Founders, freelancers and managers who receive customer messages on several channels and want one short summary each morning: who wrote, what they want, what is urgent.

## What it does
- Every morning at 8:00, reads your latest 100 messages on Unlimited Messaging (WhatsApp, email and SMS).
- Keeps the ones received in the last 24 hours, outside groups.
- Summarizes them with an LLM: urgent items first, then one line per person with the next action.
- Sends the digest to you on WhatsApp and by email.

## Requirements
- An [Unlimited Messaging](https://app.unlimitedmessaging.app?utm_source=n8n&utm_medium=template&utm_campaign=daily_digest) account (free plan works, no webhook needed) with your WhatsApp linked, and optionally your mailbox and Android phone (SMS).
- The community node `n8n-nodes-unlimited-messaging` (tested with 0.1.39, verified, works on n8n Cloud).
- An OpenAI API key, or another chat model.
- Tested on n8n 3.6.8.

## Setup
1. Add an **Unlimited Messaging API** credential and your OpenAI credential.
2. Put your phone number and email in **Where to send**.
3. Change the hour in **Every morning** if needed, then activate.

## Customize
Write the digest in your language, add a per-customer to-do list, or post it to Slack instead.
