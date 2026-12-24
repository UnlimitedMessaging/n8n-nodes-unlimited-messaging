# Log incoming WhatsApp messages to Google Sheets and auto-reply after hours

Categories: Communication, Productivity, CRM
Nodes: Webhook, Filter, Edit Fields, Google Sheets, If, Unlimited Messaging (community node `n8n-nodes-unlimited-messaging`, verified)

## Who is this for
Shops, agencies, clinics and teams that receive requests on one WhatsApp number and want a shared, searchable log of every message, plus a polite automatic answer when nobody is there.

## What it does
- Receives every WhatsApp message sent to your own number (Unlimited Messaging webhook).
- Skips groups and your own messages.
- Appends one row per message to Google Sheets: time, phone, name, text.
- Outside your opening hours (timezone, days and hours you set), replies with your away message from the same number.

## Requirements
- An [Unlimited Messaging](https://app.unlimitedmessaging.app?utm_source=n8n&utm_medium=template&utm_campaign=inbox_sheets) account with your WhatsApp number linked by QR code. Webhooks are part of the Max plan.
- The community node `n8n-nodes-unlimited-messaging` (tested with 0.1.39, verified, works on n8n Cloud).
- A Google account for Google Sheets.
- Tested on n8n 3.6.8.

## Setup
1. Add an **Unlimited Messaging API** credential with your API key.
2. Create a Google Sheet with the headers `received_at`, `phone`, `name`, `message` and select it in **Append to sheet**.
3. Set timezone, opening days (1 = Monday ... 7 = Sunday), hours and away text in **Opening hours**.
4. Activate the workflow and register the **Production URL** of **Incoming WhatsApp message** in Unlimited Messaging > Webhooks (`message.received`, WhatsApp channel).

## Customize
- Log to Airtable, Notion or a database instead of Sheets.
- Send the away message only once per person per night by checking the sheet first.
- Add an AI step to tag each message (order, complaint, question).
