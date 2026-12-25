/**
 * Runs the built node (dist/, so `npm run build` first) with a fake n8n
 * runtime and records what it asks of the API: every request (method, path,
 * query and body fields with their values) and every response field it reads.
 *
 * Every operation of every resource is run with every field filled, once per
 * value of each option list (a status filter, a channel...), and both ways for
 * each boolean, so a new operation, field or option added to the node
 * description is exercised without touching this file.
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { UnlimitedMessaging } = require('../dist/nodes/UnlimitedMessaging/UnlimitedMessaging.node.js');
const { UnlimitedMessagingApi } = require('../dist/credentials/UnlimitedMessagingApi.credentials.js');

const IGNORED_READS = new Set(['then', 'toJSON', 'constructor', 'length']);

/** An object that records every property read on it, under `prefix`. */
function recorder(reads, prefix, values = {}) {
	return new Proxy(values, {
		get(target, prop) {
			if (typeof prop === 'string' && !IGNORED_READS.has(prop)) reads.add(prefix + prop);
			return target[prop];
		},
	});
}

/** A fake response shaped by the path, whose reads are recorded. */
function fakeResponse(method, path, reads) {
	if (method === 'GET' && path === '/account') {
		return [recorder(reads, '[].')];
	}
	if (method === 'GET' && path === '/message') {
		return recorder(reads, '', { data: [recorder(reads, 'data[].')], totalPages: 1 });
	}
	return recorder(reads, '');
}

function jsType(value) {
	return Array.isArray(value) ? 'array' : typeof value;
}

function sample(prop) {
	switch (prop.type) {
		case 'number':
			return prop.default || 1;
		case 'boolean':
			return true;
		case 'options':
			return prop.options[0].value;
		case 'collection':
		case 'fixedCollection':
			return Object.fromEntries(prop.options.map((o) => [o.name, sample(o)]));
		default:
			return `sample-${prop.name}`;
	}
}

function shown(prop, params) {
	const show = prop.displayOptions?.show;
	if (!show) return true;
	return Object.entries(show).every(([k, allowed]) => allowed.includes(params[k]));
}

/**
 * Every set of parameters to run: one with the first value of everything, then
 * one more per other option value and per boolean flipped, nested collection
 * options included.
 */
function parameterSets(properties, resource, operation) {
	const base = { resource, operation };
	const visible = () => properties.filter((p) => p.name !== 'resource' && p.name !== 'operation' && shown(p, base));
	// Booleans first, so fields shown only for one value (Limit) get filled.
	for (const p of visible()) if (p.type === 'boolean') base[p.name] = false;
	for (const p of visible()) if (!(p.name in base)) base[p.name] = sample(p);

	const sets = [base];
	for (const p of visible()) {
		if (p.type === 'boolean') sets.push({ ...base, [p.name]: true });
		if (p.type === 'options') {
			for (const o of p.options.slice(1)) sets.push({ ...base, [p.name]: o.value });
		}
		if (p.type === 'collection') {
			for (const sub of p.options) {
				if (sub.type !== 'options') continue;
				for (const o of sub.options.slice(1)) {
					sets.push({ ...base, [p.name]: { ...base[p.name], [sub.name]: o.value } });
				}
			}
		}
	}
	// A set can reveal fields that depend on a flipped boolean: fill them.
	for (const set of sets) {
		for (const p of properties) {
			if (!(p.name in set) && shown(p, set)) set[p.name] = sample(p);
		}
	}
	return sets;
}

async function run(node, params) {
	const calls = [];
	const ctx = {
		getInputData: () => [{ json: {} }],
		getNodeParameter: (name, _i, fallback) => (name in params ? params[name] : fallback),
		getNode: () => ({ name: 'Unlimited Messaging', type: 'unlimitedMessaging', typeVersion: 1 }),
		// Webhook > Verify Signature reads the secret and makes no API call.
		getCredentials: async () => ({ apiToken: 'token', webhookSecret: 'whsec_c2VjcmV0' }),
		continueOnFail: () => false,
		helpers: {
			httpRequestWithAuthentication: async (_credential, options) => {
				const url = new URL(options.url);
				const reads = new Set();
				calls.push({ method: options.method, url, options, reads });
				return fakeResponse(options.method, url.pathname, reads);
			},
			returnJsonArray: (data) => data.map((json) => ({ json })),
			constructExecutionMetaData: (data) => data,
		},
	};
	try {
		await node.execute.call(ctx);
	} catch (error) {
		// Webhook > Verify Signature set to "Stop With an Error" fails on the
		// unsigned sample item by design; it calls no API either way.
		if (params.resource !== 'webhook') throw error;
	}
	return calls;
}

export async function capture() {
	const node = new UnlimitedMessaging();
	const { properties } = node.description;
	const uses = [];

	const resources = properties.find((p) => p.name === 'resource').options.map((o) => o.value);
	for (const resource of resources) {
		const operations = properties
			.filter((p) => p.name === 'operation' && shown(p, { resource }))
			.flatMap((p) => p.options.map((o) => o.value));
		for (const operation of operations) {
			for (const params of parameterSets(properties, resource, operation)) {
				for (const call of await run(node, params)) {
					const fields = [];
					for (const [name, value] of Object.entries(call.options.qs || {})) {
						fields.push({ location: 'query', name, type: jsType(value), value });
					}
					if (call.options.body && typeof call.options.body === 'object') {
						for (const [name, value] of Object.entries(call.options.body)) {
							fields.push({ location: 'body', name, type: jsType(value), value });
						}
					}
					for (const name of call.reads) fields.push({ location: 'response', name });
					uses.push({ method: call.method, path: call.url.pathname, fields });
				}
			}
		}
	}

	// The credential's "Test" button.
	const test = new UnlimitedMessagingApi().test.request;
	uses.push({ method: test.method, path: test.url, fields: [] });
	return uses;
}
