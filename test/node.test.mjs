// Unit tests of the built node (run `npm run build` first): node --test test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { verifyStandardWebhook } = require('../dist/nodes/UnlimitedMessaging/verifySignature.js');
const { UnlimitedMessaging } = require('../dist/nodes/UnlimitedMessaging/UnlimitedMessaging.node.js');

const SECRET = 'whsec_' + Buffer.from('a-test-secret-of-32-bytes-length').toString('base64');
const NOW = 1_800_000_000;
const BODY = JSON.stringify({ eventId: 'whd_1', type: 'message.received', data: { message: { id: 'msg_1', content: 'Bonjour, ça va ?' } } });

function signed(body = BODY, { secret = SECRET, id = 'whd_1', timestamp = NOW } = {}) {
	const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
	const sig = createHmac('sha256', key).update(`${id}.${timestamp}.${body}`).digest('base64');
	return { 'webhook-id': id, 'webhook-timestamp': String(timestamp), 'webhook-signature': `v1,${sig}` };
}

const verify = (headers, rawBody = BODY, secret = SECRET) =>
	verifyStandardWebhook({ secret, headers, rawBody, toleranceSeconds: 300, nowSeconds: NOW });

test('a valid signature is verified', () => {
	assert.deepEqual(verify(signed()), { verified: true, reason: 'valid' });
});

test('the raw body can be a Buffer, and header names any case', () => {
	const h = signed();
	const upper = { 'Webhook-Id': h['webhook-id'], 'WEBHOOK-TIMESTAMP': h['webhook-timestamp'], 'Webhook-Signature': h['webhook-signature'] };
	assert.equal(verify(upper, Buffer.from(BODY)).verified, true);
});

test('the secret works with or without its whsec_ prefix', () => {
	assert.equal(verify(signed(), BODY, SECRET.replace(/^whsec_/, '')).verified, true);
});

test('one matching entry among several (secret rotation) is enough', () => {
	const h = signed();
	h['webhook-signature'] = `v1,AAAA ${h['webhook-signature']}`;
	assert.equal(verify(h).verified, true);
});

test('a wrong secret is refused', () => {
	const other = 'whsec_' + Buffer.from('another-secret-of-32-bytes-long!').toString('base64');
	assert.deepEqual(verify(signed(BODY, { secret: other })), { verified: false, reason: 'invalid_signature' });
});

test('a modified body is refused', () => {
	assert.equal(verify(signed(), BODY.replace('ça va', 'ca va')).reason, 'invalid_signature');
});

test('an old timestamp is refused, even with a valid signature', () => {
	assert.deepEqual(verify(signed(BODY, { timestamp: NOW - 301 })), {
		verified: false,
		reason: 'timestamp_out_of_tolerance',
	});
	assert.equal(verify(signed(BODY, { timestamp: NOW + 400 })).reason, 'timestamp_out_of_tolerance');
	assert.equal(verify(signed(BODY, { timestamp: NOW - 299 })).verified, true);
});

test('a non-numeric timestamp is refused', () => {
	const h = signed();
	h['webhook-timestamp'] = 'yesterday';
	assert.equal(verify(h).reason, 'invalid_timestamp');
});

test('missing headers are refused', () => {
	for (const name of ['webhook-id', 'webhook-timestamp', 'webhook-signature']) {
		const h = signed();
		delete h[name];
		assert.deepEqual(verify(h), { verified: false, reason: 'missing_headers' });
	}
	assert.equal(verify({}).reason, 'missing_headers');
});

// ─── The node itself ─────────────────────────────────────────────────────────

function context(params, items, { credentials = { apiToken: 't', webhookSecret: SECRET }, requests = [] } = {}) {
	return {
		getInputData: () => items,
		getNodeParameter: (name, i, fallback) => {
			const value = typeof params === 'function' ? params(i)[name] : params[name];
			return value === undefined ? fallback : value;
		},
		getNode: () => ({ name: 'Unlimited Messaging', type: 'unlimitedMessaging', typeVersion: 1 }),
		getCredentials: async () => credentials,
		continueOnFail: () => false,
		helpers: {
			httpRequestWithAuthentication: async (_c, options) => {
				requests.push(options);
				return { id: 'out_1' };
			},
			getBinaryDataBuffer: async (i, prop) => items[i].binary[prop].buffer,
			returnJsonArray: (data) => data.map((json) => ({ json })),
			constructExecutionMetaData: (data) => data,
		},
	};
}

const realNow = Date.now;
const withNow = async (fn) => {
	Date.now = () => NOW * 1000;
	try {
		return await fn();
	} finally {
		Date.now = realNow;
	}
};

function verifyParams(item, onInvalid = 'mark') {
	return {
		resource: 'webhook',
		operation: 'verifySignature',
		headers: item.json.headers,
		body: item.json.body,
		onInvalid,
		verifyOptions: {},
	};
}

test('Verify Signature marks each item verified or not, keeping its data', async () => {
	const good = { json: { headers: signed(), body: JSON.parse(BODY) } };
	const bad = { json: { headers: { ...signed(), 'webhook-signature': 'v1,AAAA' }, body: JSON.parse(BODY) } };
	const items = [good, bad];
	const [out] = await withNow(() =>
		new UnlimitedMessaging().execute.call(context((i) => verifyParams(items[i]), items)),
	);
	assert.equal(out.length, 2);
	assert.equal(out[0].json.verified, true);
	assert.equal(out[0].json.body.data.message.id, 'msg_1');
	assert.deepEqual([out[1].json.verified, out[1].json.reason], [false, 'invalid_signature']);
});

test('Verify Signature prefers the raw body when the item has one', async () => {
	const raw = BODY.replace('{', '{ '); // not what re-serialising would give
	const item = { json: { headers: signed(raw), body: JSON.parse(raw) }, binary: { data: { buffer: Buffer.from(raw) } } };
	const [out] = await withNow(() =>
		new UnlimitedMessaging().execute.call(context(verifyParams(item), [item])),
	);
	assert.equal(out[0].json.verified, true);
});

test('Verify Signature can discard or fail on an invalid item', async () => {
	const item = { json: { headers: {}, body: {} } };
	const [dropped] = await withNow(() =>
		new UnlimitedMessaging().execute.call(context(verifyParams(item, 'discard'), [item])),
	);
	assert.equal(dropped.length, 0);
	await assert.rejects(
		withNow(() => new UnlimitedMessaging().execute.call(context(verifyParams(item, 'error'), [item]))),
		/missing_headers/,
	);
});

test('Verify Signature asks for the secret when the credential has none', async () => {
	const item = { json: { headers: signed(), body: JSON.parse(BODY) } };
	await assert.rejects(
		new UnlimitedMessaging().execute.call(context(verifyParams(item), [item], { credentials: { apiToken: 't' } })),
		/Webhook Signing Secret/,
	);
});

test('Send with Reply To Message ID sends replyToMessageId instead of a recipient', async () => {
	const requests = [];
	const params = {
		resource: 'message',
		operation: 'send',
		recipient: '',
		text: 'Thanks!',
		simId: 'acc_1',
		additionalFields: { replyToMessageId: 'msg_1', subject: '' },
	};
	await new UnlimitedMessaging().execute.call(context(params, [{ json: {} }], { requests }));
	assert.deepEqual(requests[0].body, { replyToMessageId: 'msg_1', text: 'Thanks!' });
});

test('Send without a recipient or a reply target fails clearly', async () => {
	const params = { resource: 'message', operation: 'send', recipient: '', text: 'Hi', simId: '', additionalFields: {} };
	await assert.rejects(
		new UnlimitedMessaging().execute.call(context(params, [{ json: {} }])),
		/Recipient, or a Reply To Message ID/,
	);
});

test('Send to a recipient is unchanged', async () => {
	const requests = [];
	const params = {
		resource: 'message',
		operation: 'send',
		recipient: '+33600000000',
		text: 'Hi',
		simId: 'acc_1',
		additionalFields: { subject: '' },
	};
	await new UnlimitedMessaging().execute.call(context(params, [{ json: {} }], { requests }));
	assert.deepEqual(requests[0].body, { recipient: '+33600000000', text: 'Hi', accountId: 'acc_1' });
});
