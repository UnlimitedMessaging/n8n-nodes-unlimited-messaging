# Welcome new Typeform leads on WhatsApp and alert your team by email

Categories: Sales, Lead generation, Communication
Nodes: Typeform Trigger, Edit Fields, Unlimited Messaging (community node `n8n-nodes-unlimited-messaging`, verified)

## Who is this for
Agencies, coaches, real-estate agents, schools and any business collecting leads with Typeform who want to answer within seconds, on the channel people actually read.

## What it does
- Fires on every new Typeform submission.
- Sends the lead a personal WhatsApp message from your own number.
- Emails your team the lead's name, number and need, from your own mailbox, through the same node.

## Requirements
- An [Unlimited Messaging](https://app.unlimitedmessaging.app?utm_source=n8n&utm_medium=template&utm_campaign=typeform_lead) account (free plan works) with your WhatsApp number linked by QR code, and your mailbox connected for the team email.
- The community node `n8n-nodes-unlimited-messaging` (tested with 0.1.39, verified, works on n8n Cloud).
- A Typeform account. Ask for the phone number in international format.
- Tested on n8n 3.6.8.

## Setup
1. Add an **Unlimited Messaging API** credential and your Typeform credential.
2. Pick your form in **New Typeform response**.
3. In **Lead fields**, replace the three question titles with yours and set **teamContact** (an email address, or a phone number to alert the team on WhatsApp instead).
4. Activate and submit a test response.

## Customize
Use Tally, Jotform, Google Forms or an n8n Form instead of Typeform; add the lead to your CRM; follow up two days later with a Wait node.
