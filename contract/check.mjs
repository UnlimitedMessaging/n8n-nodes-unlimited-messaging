#!/usr/bin/env node
/**
 * Checks that the public API contract (openapi.yaml) still offers everything
 * this package uses, and that the list of what it uses is complete.
 *
 *     node contract/check.mjs [openapi.yaml path or URL]
 *
 * Default spec: the public SDK repository's openapi.yaml on main, the file
 * every public client is generated from or checked against.
 *
 * Two checks, both must pass:
 *
 * 1. contract/uses.json against the spec: every operation, path, query and
 *    body field, and response field listed there must still exist with the
 *    same type, the enum values listed must still be accepted, and the spec
 *    must not require a field this package does not send.
 * 2. The code against contract/uses.json: contract/capture.mjs runs the real
 *    code with a fake HTTP layer, records every request it makes and every
 *    response field it reads, and each one must be listed in uses.json. A new
 *    call or field added to the code without updating the list fails here.
 *
 * This file is the same in every hand-written client repository (n8n,
 * Node-RED). Only uses.json and capture.mjs are specific to the package.
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parse } from 'yaml';
import { capture } from './capture.mjs';

const DEFAULT_SPEC =
	'https://raw.githubusercontent.com/UnlimitedMessaging/unlimited-messaging-sdk/main/openapi.yaml';
const here = dirname(fileURLToPath(import.meta.url));
const source = process.argv[2] || process.env.OPENAPI_SPEC || DEFAULT_SPEC;

async function loadSpec(where) {
	if (/^https?:\/\//.test(where)) {
		const res = await fetch(where);
		if (!res.ok) throw new Error(`Could not download ${where}: HTTP ${res.status}`);
		return parse(await res.text());
	}
	return parse(await readFile(where, 'utf8'));
}

const spec = await loadSpec(source);
const uses = JSON.parse(await readFile(join(here, 'uses.json'), 'utf8'));
const errors = [];
const warnings = [];

// ─── Schema helpers ──────────────────────────────────────────────────────────

function resolve(node) {
	let n = node;
	const seen = new Set();
	while (n && typeof n === 'object' && n.$ref) {
		if (seen.has(n.$ref)) break;
		seen.add(n.$ref);
		n = n.$ref
			.replace(/^#\//, '')
			.split('/')
			.reduce((t, part) => (t ? t[part.replace(/~1/g, '/').replace(/~0/g, '~')] : undefined), spec);
	}
	if (n && typeof n === 'object' && (n.allOf || n.oneOf || n.anyOf)) {
		// Good enough for a contract check: a field offered by any branch counts.
		const merged = { ...n, properties: { ...(n.properties || {}) }, required: [...(n.required || [])] };
		for (const sub of n.allOf || []) {
			const r = resolve(sub);
			Object.assign(merged.properties, r.properties || {});
			merged.required.push(...(r.required || []));
			if (!merged.type && r.type) merged.type = r.type;
			if (!merged.items && r.items) merged.items = r.items;
		}
		for (const sub of [...(n.oneOf || []), ...(n.anyOf || [])]) {
			const r = resolve(sub);
			Object.assign(merged.properties, r.properties || {});
			if (!merged.type && r.type && r.type !== 'null') merged.type = r.type;
			if (!merged.items && r.items) merged.items = r.items;
			if (!merged.enum && r.enum) merged.enum = r.enum;
		}
		return merged;
	}
	return n || {};
}

/** The types a schema allows, `null` left out, integer counted as number. */
function types(schema) {
	const s = resolve(schema);
	let t = s.type;
	if (!t) {
		if (s.properties) t = 'object';
		else if (s.items) t = 'array';
		else if (s.enum) t = typeof s.enum[0];
		else return null; // unconstrained
	}
	const list = (Array.isArray(t) ? t : [t]).filter((x) => x !== 'null');
	return new Set(list.map((x) => (x === 'integer' ? 'number' : x)));
}

function sameType(expected, schema) {
	const allowed = types(schema);
	if (!allowed) return true;
	return allowed.has(expected === 'integer' ? 'number' : expected);
}

/** `data[].id`, `[].owner`, `to.phone` inside a schema. */
function field(schema, path) {
	let node = resolve(schema);
	for (const raw of path.split('.')) {
		const parts = raw.split('[]');
		const name = parts[0];
		const arrays = parts.length - 1;
		if (name) {
			node = resolve(node).properties?.[name];
			if (!node) return null;
		}
		for (let i = 0; i < arrays; i++) {
			node = resolve(node).items;
			if (!node) return null;
		}
	}
	return resolve(node);
}

function checkEnum(where, name, expected, schema) {
	if (!expected.enum) return;
	const offered = new Set(resolve(schema).enum || []);
	const missing = expected.enum.filter((v) => !offered.has(v));
	if (missing.length) errors.push(`${where}: \`${name}\` no longer accepts ${JSON.stringify(missing)}`);
}

function checkField(where, name, expected, schema) {
	if (!schema) {
		errors.push(`${where}: \`${name}\` is gone`);
		return;
	}
	if (!sameType(expected.type, schema)) {
		errors.push(
			`${where}: \`${name}\` is now ${JSON.stringify([...(types(schema) || [])])}, the package uses it as ${expected.type}`,
		);
	}
	checkEnum(where, name, expected, schema);
}

function successResponse(op, status) {
	const codes = Object.keys(op.responses || {});
	const code = status || codes.find((c) => /^2/.test(c));
	const response = code && resolve(op.responses[code]);
	return { code, schema: response?.content?.['application/json']?.schema };
}

// ─── 1. uses.json against the spec ───────────────────────────────────────────

for (const [key, expected] of Object.entries(uses.operations)) {
	const [method, path] = key.split(' ');
	const op = spec.paths?.[path]?.[method.toLowerCase()];
	if (!op) {
		errors.push(`${key} is gone`);
		continue;
	}
	const params = [...(spec.paths[path].parameters || []), ...(op.parameters || [])].map(resolve);

	for (const location of ['path', 'query']) {
		for (const [name, want] of Object.entries(expected[location] || {})) {
			const p = params.find((x) => x.in === location && x.name === name);
			checkField(`${key} ${location}`, name, want, p && (p.schema || {}));
		}
		const sent = expected[location] || {};
		const required = params
			.filter((x) => x.in === location && x.required && !(x.name in sent))
			.map((x) => x.name);
		if (required.length) {
			errors.push(`${key}: new required ${location} parameter(s) the package does not send: ${JSON.stringify(required)}`);
		}
	}

	if (expected.body) {
		const body = op.requestBody && resolve(op.requestBody).content?.['application/json']?.schema;
		if (!body) {
			errors.push(`${key}: no longer takes a JSON body`);
		} else {
			for (const [name, want] of Object.entries(expected.body)) {
				checkField(`${key} body`, name, want, field(body, name));
			}
			const topLevel = new Set(Object.keys(expected.body).map((n) => n.split(/[.[]/)[0]));
			const required = (resolve(body).required || []).filter((n) => !topLevel.has(n));
			if (required.length) {
				errors.push(`${key} body: new required field(s) the package does not send: ${JSON.stringify(required)}`);
			}
		}
	}

	if (expected.response) {
		const { code, schema } = successResponse(op, expected.response.status);
		if (!code || !op.responses?.[code]) {
			errors.push(`${key}: no ${expected.response.status || '2xx'} response any more`);
		} else if (!schema) {
			if (Object.keys(expected.response.fields || {}).length) errors.push(`${key} ${code}: no longer returns JSON`);
		} else {
			if (expected.response.type && !sameType(expected.response.type, schema)) {
				errors.push(`${key} ${code}: the response is no longer ${expected.response.type === 'array' ? 'an' : 'a'} ${expected.response.type}`);
			}
			for (const [name, want] of Object.entries(expected.response.fields || {})) {
				checkField(`${key} ${code} response`, name, want, field(schema, name));
			}
		}
	}
}

// ─── 2. The code against uses.json ───────────────────────────────────────────

const templates = Object.keys(uses.operations).map((key) => {
	const [method, path] = key.split(' ');
	const pattern = new RegExp(
		'^' + path.replace(/[.*+?^$()|\\]/g, '\\$&').replace(/\{[^}]+\}/g, '[^/]+') + '$',
	);
	return { key, method, pattern };
});

const JS_TO_SCHEMA = { string: 'string', number: 'number', boolean: 'boolean', object: 'object', array: 'array' };
const seen = new Set();

for (const use of await capture()) {
	const path = use.path.split('?')[0];
	const op = templates.find((t) => t.method === use.method && t.pattern.test(path));
	if (!op) {
		errors.push(`the code calls ${use.method} ${path}, which contract/uses.json does not list`);
		continue;
	}
	seen.add(op.key);
	const declared = op && uses.operations[op.key];
	for (const f of use.fields || []) {
		const list = f.location === 'response' ? declared.response?.fields : declared[f.location];
		const want = list?.[f.name];
		const where = `${op.key} ${f.location}`;
		if (!want) {
			errors.push(`the code uses ${where} \`${f.name}\`, which contract/uses.json does not list`);
			continue;
		}
		if (f.type) {
			const t = JS_TO_SCHEMA[f.type];
			const ok = t === want.type || (t === 'number' && want.type === 'integer');
			if (!ok) errors.push(`the code sends ${where} \`${f.name}\` as ${f.type}, contract/uses.json says ${want.type}`);
		}
		if (f.location !== 'response' && want.enum && f.value !== undefined && !want.enum.includes(f.value)) {
			errors.push(`the code sends ${where} \`${f.name}\` = ${JSON.stringify(f.value)}, not in contract/uses.json`);
		}
	}
}

for (const key of Object.keys(uses.operations)) {
	if (!seen.has(key)) warnings.push(`contract/uses.json lists ${key}, which the code no longer calls`);
}

for (const w of warnings) console.log(`warning: ${w}`);
if (errors.length) {
	console.log(`${uses.package} no longer matches the public API (${source}):`);
	for (const e of new Set(errors)) console.log(`  - ${e}`);
	console.log('Update the code and contract/uses.json before releasing.');
	process.exit(1);
}
console.log(
	`${uses.package} matches the public API (${source}): ${Object.keys(uses.operations).length} operation(s) checked.`,
);
