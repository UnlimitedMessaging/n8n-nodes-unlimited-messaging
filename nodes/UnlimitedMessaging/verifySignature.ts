import { createHmac, timingSafeEqual } from 'crypto';

/**
 * Checks a delivery signed per Standard Webhooks (https://www.standardwebhooks.com),
 * which is how Unlimited Messaging signs every webhook delivery:
 *
 * - `webhook-id`: the delivery id (equal to the body's eventId),
 * - `webhook-timestamp`: Unix seconds of this attempt,
 * - `webhook-signature`: space-separated `v1,<base64 HMAC-SHA256>` entries (several during a
 *   secret rotation), computed over `{id}.{timestamp}.{raw body}` with the base64-decoded
 *   secret (after its `whsec_` prefix).
 */

export type VerifyReason =
	| 'valid'
	| 'missing_headers'
	| 'invalid_timestamp'
	| 'timestamp_out_of_tolerance'
	| 'invalid_signature';

export interface VerifyResult {
	verified: boolean;
	reason: VerifyReason;
}

export interface VerifyInput {
	/** The webhook secret, with or without its `whsec_` prefix. */
	secret: string;
	/** Request headers. Names are matched case-insensitively. */
	headers: Record<string, unknown>;
	/** The body exactly as received. */
	rawBody: string | Buffer;
	/** How far the timestamp may be from now, in seconds. */
	toleranceSeconds: number;
	/** Current time in Unix seconds (for tests). */
	nowSeconds?: number;
}

function header(headers: Record<string, unknown>, name: string): string {
	for (const [key, value] of Object.entries(headers ?? {})) {
		if (key.toLowerCase() === name) return Array.isArray(value) ? String(value[0] ?? '') : String(value ?? '');
	}
	return '';
}

export function signingKey(secret: string): Buffer {
	return Buffer.from(secret.trim().replace(/^whsec_/, ''), 'base64');
}

export function sign(secret: string, id: string, timestamp: string, rawBody: string | Buffer): string {
	const hmac = createHmac('sha256', signingKey(secret));
	hmac.update(`${id}.${timestamp}.`);
	hmac.update(rawBody);
	return hmac.digest('base64');
}

export function verifyStandardWebhook(input: VerifyInput): VerifyResult {
	const id = header(input.headers, 'webhook-id');
	const timestamp = header(input.headers, 'webhook-timestamp');
	const signatures = header(input.headers, 'webhook-signature');
	if (!id || !timestamp || !signatures) return { verified: false, reason: 'missing_headers' };

	const seconds = Number(timestamp);
	if (!/^\d+$/.test(timestamp) || !Number.isFinite(seconds)) {
		return { verified: false, reason: 'invalid_timestamp' };
	}
	const now = input.nowSeconds ?? Math.floor(Date.now() / 1000);
	if (Math.abs(now - seconds) > input.toleranceSeconds) {
		return { verified: false, reason: 'timestamp_out_of_tolerance' };
	}

	const expected = Buffer.from(sign(input.secret, id, timestamp, input.rawBody));
	const match = signatures.split(' ').some((entry) => {
		const [version, value] = entry.split(',', 2);
		if (version !== 'v1' || !value) return false;
		const candidate = Buffer.from(value);
		return candidate.length === expected.length && timingSafeEqual(candidate, expected);
	});
	return match ? { verified: true, reason: 'valid' } : { verified: false, reason: 'invalid_signature' };
}
