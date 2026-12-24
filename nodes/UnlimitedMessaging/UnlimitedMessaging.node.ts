import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestOptions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	IAllExecuteFunctions,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError, NodeApiError } from 'n8n-workflow';
import type { JsonObject } from 'n8n-workflow';

const BASE_URL = 'https://api.unlimitedmessaging.app';

// Identifies this node to the API. Unlike the TypeScript and Python SDKs, which
// Fern makes self-describing via X-Fern-Language, this node talks raw HTTP
// through n8n's request helper - without this header its traffic is
// indistinguishable from someone calling the API with curl.
const CLIENT_HEADER = 'X-UM-Client';
const CLIENT_NAME = 'n8n';

// httpRequestWithAuthentication requires `this: IAllExecuteFunctions` (union type in n8n-workflow 2.x).
// IExecuteFunctions is a member of that union, so we cast for the .call() invocation.
function request(
	ctx: IExecuteFunctions,
	credentialName: string,
	options: IHttpRequestOptions,
): Promise<IDataObject> {
	return ctx.helpers.httpRequestWithAuthentication.call(
		ctx as unknown as IAllExecuteFunctions,
		credentialName,
		{
			...options,
			headers: { [CLIENT_HEADER]: CLIENT_NAME, ...options.headers },
		},
	);
}

export class UnlimitedMessaging implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Unlimited Messaging',
		name: 'unlimitedMessaging',
		// Both files are the official logo (white tile), which reads on n8n's light
		// and dark canvases; n8n's lint wants two distinct files.
		icon: { light: 'file:unlimitedmessaging.svg', dark: 'file:unlimitedmessaging.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + " " + $parameter["resource"]}}',
		description:
			'Send and read WhatsApp, email and SMS messages from your own accounts via the Unlimited Messaging API',
		defaults: { name: 'Unlimited Messaging' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'unlimitedMessagingApi',
				required: true,
			},
		],
		properties: [
			// ─── Resource ──────────────────────────────────────────────────────────
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				// 'sim' is the value saved workflows store, so it stays: only the label
				// follows the API's rename of SIMs to accounts.
				options: [
					{ name: 'Account', value: 'sim' },
					{ name: 'Message', value: 'message' },
				],
				default: 'message',
			},

			// ─── Message operations ─────────────────────────────────────────────
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['message'] } },
				options: [
					{
						name: 'Get',
						value: 'get',
						description: 'Get a message by ID',
						action: 'Get a message',
					},
					{
						name: 'List',
						value: 'list',
						description: 'List messages with optional filters',
						action: 'List messages',
					},
					{
						name: 'Send',
						value: 'send',
						description: 'Send a WhatsApp message, an email or an SMS',
						action: 'Send a message',
					},
				],
				default: 'send',
			},

			// ─── Account operations (resource value 'sim', kept for saved workflows)
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['sim'] } },
				options: [
					{
						name: 'List',
						value: 'list',
						description: 'List your linked accounts (WhatsApp numbers, mailboxes, Android phones for SMS)',
						action: 'List accounts',
					},
				],
				default: 'list',
			},

			// ─── Message > Send ─────────────────────────────────────────────────
			{
				displayName: 'Recipient',
				name: 'recipient',
				type: 'string',
				required: true,
				default: '',
				placeholder: '+33612345678',
				description:
					'Phone number of the recipient in E.164 format, or an email address to send by email (needs a Subject, under Additional Fields). A phone number goes by WhatsApp, or by SMS when Account ID names an SMS account.',
				displayOptions: { show: { resource: ['message'], operation: ['send'] } },
			},
			{
				displayName: 'Text',
				name: 'text',
				type: 'string',
				required: true,
				default: '',
				typeOptions: { rows: 3 },
				description: 'Message content (max 1 600 characters on WhatsApp)',
				displayOptions: { show: { resource: ['message'], operation: ['send'] } },
			},
			{
				displayName: 'Additional Fields',
				name: 'additionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: { resource: ['message'], operation: ['send'] } },
				options: [
					{
						displayName: 'From Name',
						name: 'fromName',
						type: 'string',
						default: '',
						placeholder: 'Acme Team',
						description:
							'Email only: the sender name the recipient sees next to the address, as in "Acme Team" &lt;contact@acme.com&gt; (max 100 characters). Defaults to the sender name set on the email account.',
					},
					{
						displayName: 'HTML',
						name: 'html',
						type: 'string',
						default: '',
						typeOptions: { rows: 4 },
						description: 'Email only: rich body, sent alongside Text',
					},
					{
						displayName: 'Subject',
						name: 'subject',
						type: 'string',
						default: '',
						description: 'Email subject. Required when the recipient is an email address.',
					},
				],
			},
			{
				// Internal name stays 'simId' so saved workflows keep their value; it is
				// sent to the API as accountId.
				displayName: 'Account ID',
				name: 'simId',
				type: 'string',
				default: '',
				description:
					'ID of the account to send from (WhatsApp number, mailbox or Android phone for SMS), as returned by Account > List. Leave empty to use your only active account on the channel.',
				displayOptions: { show: { resource: ['message'], operation: ['send'] } },
			},

			// ─── Message > Get ──────────────────────────────────────────────────
			{
				displayName: 'Message ID',
				name: 'messageId',
				type: 'string',
				required: true,
				default: '',
				description: 'ID of the message to retrieve',
				displayOptions: { show: { resource: ['message'], operation: ['get'] } },
			},

			// ─── Message > List ─────────────────────────────────────────────────
			{
				displayName: 'Return All',
				name: 'returnAll',
				type: 'boolean',
				default: false,
				description: 'Whether to return all results or only up to a given limit',
				displayOptions: { show: { resource: ['message'], operation: ['list'] } },
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				default: 50,
				typeOptions: { minValue: 1, maxValue: 100 },
				description: 'Max number of results to return',
				displayOptions: {
					show: { resource: ['message'], operation: ['list'], returnAll: [false] },
				},
			},
			{
				displayName: 'Filters',
				name: 'filters',
				type: 'collection',
				placeholder: 'Add Filter',
				default: {},
				displayOptions: { show: { resource: ['message'], operation: ['list'] } },
				options: [
					{
						displayName: 'Status',
						name: 'status',
						type: 'options',
						options: [
							{ name: 'Cancelled', value: 'CANCELLED' },
							{ name: 'Delivered', value: 'DELIVERED' },
							{ name: 'Failed', value: 'FAILED' },
							{ name: 'Pending', value: 'PENDING' },
							{ name: 'Read', value: 'READ' },
							{ name: 'Sending', value: 'SENDING' },
							{ name: 'Sent', value: 'SENT' },
							{ name: 'Undeliverable', value: 'UNDELIVERABLE' },
						],
						default: 'SENT',
						description: 'Filter messages by delivery status',
					},
					{
						// Internal name stays 'simId' for saved workflows; sent as messagingAccountId.
						displayName: 'Account ID',
						name: 'simId',
						type: 'string',
						default: '',
						description: 'Only the messages of one account',
					},
					{
						displayName: 'Channel',
						name: 'channel',
						type: 'options',
						options: [
							{ name: 'Email', value: 'EMAIL' },
							{ name: 'SMS', value: 'SMS' },
							{ name: 'WhatsApp', value: 'WHATSAPP' },
						],
						default: 'WHATSAPP',
						description: 'Only the messages of one channel',
					},
					{
						displayName: 'Search',
						name: 'search',
						type: 'string',
						default: '',
						description: 'Text search in the content, the subject, the contact and the sender name',
					},
				],
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const results: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const operation = this.getNodeParameter('operation', i) as string;
				let responseData: IDataObject | IDataObject[];

				if (resource === 'message') {
					if (operation === 'send') {
						const recipient = this.getNodeParameter('recipient', i) as string;
						const text = this.getNodeParameter('text', i) as string;
						const simId = this.getNodeParameter('simId', i) as string;

						const additional = this.getNodeParameter('additionalFields', i, {}) as IDataObject;

						const body: IDataObject = { recipient, text };
						if (simId) body.accountId = simId;
						// Empty fields are left out: the API refuses an empty subject or name.
						for (const key of ['subject', 'html', 'fromName']) {
							const value = typeof additional[key] === 'string' ? (additional[key] as string).trim() : '';
							if (value) body[key] = value;
						}

						responseData = await request(this, 'unlimitedMessagingApi', {
							method: 'POST',
							url: `${BASE_URL}/message`,
							body,
							json: true,
						});
					} else if (operation === 'get') {
						const messageId = this.getNodeParameter('messageId', i) as string;

						responseData = await request(this, 'unlimitedMessagingApi', {
							method: 'GET',
							url: `${BASE_URL}/message/${encodeURIComponent(messageId)}`,
							json: true,
						});
					} else if (operation === 'list') {
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;
						const filters = this.getNodeParameter('filters', i) as IDataObject;

						// Strip empty strings so they don't appear in the query string
						const cleanFilters: IDataObject = Object.fromEntries(
							Object.entries(filters).filter(([, v]) => v !== '' && v !== null && v !== undefined),
						);
						// The filter keeps its saved name, simId; the API calls it messagingAccountId.
						if (cleanFilters.simId) {
							cleanFilters.messagingAccountId = cleanFilters.simId;
							delete cleanFilters.simId;
						}

						if (returnAll) {
							const all: IDataObject[] = [];
							let page = 1;
							let totalPages = 1;

							do {
								const resp = await request(this, 'unlimitedMessagingApi', {
									method: 'GET',
									url: `${BASE_URL}/message`,
									qs: { page, limit: 100, ...cleanFilters },
									json: true,
								});
								all.push(...(resp.data as IDataObject[]));
								totalPages = resp.totalPages as number;
								page++;
							} while (page <= totalPages);

							responseData = all;
						} else {
							const limit = this.getNodeParameter('limit', i) as number;
							const resp = await request(this, 'unlimitedMessagingApi', {
								method: 'GET',
								url: `${BASE_URL}/message`,
								qs: { page: 1, limit, ...cleanFilters },
								json: true,
							});
							responseData = resp.data as IDataObject[];
						}
					} else {
						throw new NodeOperationError(this.getNode(), `Unknown operation: ${operation}`, { itemIndex: i });
					}
				} else if (resource === 'sim') {
					if (operation === 'list') {
						const accounts = (await request(this, 'unlimitedMessagingApi', {
							method: 'GET',
							url: `${BASE_URL}/account`,
							json: true,
						})) as unknown as IDataObject[];
						// GET /sim (removed 2026-12-16) also returned `type`, derived from the
						// owner. Kept on each item so workflows that read it keep working.
						responseData = accounts.map((account) => ({
							type: account.owner === 'SYSTEM' ? 'SYSTEM' : 'USER',
							...account,
						}));
					} else {
						throw new NodeOperationError(this.getNode(), `Unknown operation: ${operation}`, { itemIndex: i });
					}
				} else {
					throw new NodeOperationError(this.getNode(), `Unknown resource: ${resource}`, { itemIndex: i });
				}

				const executionData = this.helpers.constructExecutionMetaData(
					this.helpers.returnJsonArray(
						Array.isArray(responseData) ? responseData : [responseData],
					),
					{ itemData: { item: i } },
				);

				results.push(...executionData);
			} catch (error) {
				if (this.continueOnFail()) {
					results.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
					continue;
				}
				throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex: i });
			}
		}

		return [results];
	}
}
