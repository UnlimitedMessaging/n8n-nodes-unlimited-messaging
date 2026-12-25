import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
	Icon,
} from 'n8n-workflow';

export class UnlimitedMessagingApi implements ICredentialType {
	name = 'unlimitedMessagingApi';
	displayName = 'Unlimited Messaging API';
	documentationUrl = 'https://docs.unlimitedmessaging.app';
	// The official logo in both files: its white tile reads on light and dark.
	icon: Icon = { light: 'file:unlimitedmessaging.svg', dark: 'file:unlimitedmessaging.dark.svg' };

	properties: INodeProperties[] = [
		{
			displayName: 'API Token',
			name: 'apiToken',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			hint: 'Generate your token at https://app.unlimitedmessaging.app/api',
		},
		{
			// Only read by Webhook > Verify Signature. Never sent to the API.
			displayName: 'Webhook Signing Secret',
			name: 'webhookSecret',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			placeholder: 'whsec_...',
			description:
				'Optional. The secret (whsec_...) shown once when you create a webhook in Unlimited Messaging. Used by the Webhook > Verify Signature operation to check that an incoming event really comes from Unlimited Messaging.',
		},
	];

	// Injects "Authorization: Bearer <token>" on every request automatically
	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiToken}}',
			},
		},
	};

	// n8n uses this to let users test their credential in the UI
	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://api.unlimitedmessaging.app',
			url: '/account',
			method: 'GET',
		},
	};
}
