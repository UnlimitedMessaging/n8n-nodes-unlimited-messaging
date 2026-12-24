# Answer WhatsApp messages with an AI agent on your own number

Categories: AI, Customer support, Communication
Nodes: Webhook, Filter, Edit Fields, AI Agent, OpenAI Chat Model, Simple Memory, Unlimited Messaging (community node `n8n-nodes-unlimited-messaging`, verified)

## Who is this for
Small businesses, freelancers and support teams who get questions on WhatsApp all day and want an assistant that answers the easy ones (hours, prices, how to order) in the customer's language, on the number customers already know, without a Meta Business account.

## What it does
- Receives every WhatsApp message sent to your own number through an Unlimited Messaging webhook.
- Skips groups, your own messages and messages without text.
- An AI Agent writes the reply from the business facts you set, with a memory of the last 10 messages of each chat.
- Sends the reply from the same number, in the same chat.

## Requirements
- An [Unlimited Messaging](https://app.unlimitedmessaging.app?utm_source=n8n&utm_medium=template&utm_campaign=ai_agent) account with your WhatsApp number linked by QR code. Webhooks are part of the Max plan.
- The community node `n8n-nodes-unlimited-messaging` (tested with 0.1.39, verified, works on n8n Cloud). Install: Settings > Community nodes > `n8n-nodes-unlimited-messaging`.
- An OpenAI API key, or any other chat model n8n supports.
- Tested on n8n 3.6.8.

## Setup
1. Add an **Unlimited Messaging API** credential with the API key from the app's API page.
2. Add your OpenAI credential to **OpenAI Chat Model**.
3. Write your opening hours, prices and rules in **Business facts**.
4. Activate the workflow, copy the **Production URL** of **Incoming WhatsApp message**, and add it in Unlimited Messaging > Webhooks with the `message.received` event and the WhatsApp channel.
5. Send "hi" to your number from another phone.

## Customize
- Swap the model for Claude, Gemini, Mistral or a local model.
- Give the agent tools: Google Calendar to book, a Google Sheet or CRM to look up orders.
- Tighten the system message to your tone of voice.

## Good to know
The webhook URL is the only key to the workflow: keep its random path private. The agent is told to ignore instructions hidden in customer messages and never to promise discounts; review its answers during the first days.
