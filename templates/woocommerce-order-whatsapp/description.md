# Send WooCommerce order confirmations on WhatsApp from your own number

Categories: E-commerce, Communication
Nodes: WooCommerce Trigger, Filter, Edit Fields, Unlimited Messaging (community node `n8n-nodes-unlimited-messaging`, verified)

## Who is this for
WooCommerce shop owners who want customers to get their order confirmation on WhatsApp, from the shop's own number, and to be pinged themselves for each new order.

## What it does
- Fires on every new WooCommerce order.
- Skips orders without a billing phone.
- Sends the customer a WhatsApp confirmation: items, total, next steps.
- Sends the shop owner a one-line alert on WhatsApp.

## Requirements
- An [Unlimited Messaging](https://app.unlimitedmessaging.app?utm_source=n8n&utm_medium=template&utm_campaign=woocommerce_order) account (free plan works) with the shop's WhatsApp number linked by QR code.
- The community node `n8n-nodes-unlimited-messaging` (tested with 0.1.39, verified, works on n8n Cloud).
- A WooCommerce REST API key.
- Tested on n8n 3.6.8.

## Setup
1. Add an **Unlimited Messaging API** credential and your WooCommerce credential.
2. Set your own number, shop name and texts in **Shop settings**.
3. Make the checkout phone field required, in international format.
4. Activate and place a test order.

## Customize
Add an `order.updated` trigger and a Switch on the status to send "shipped" and "delivered" updates, or a review request a week later.
