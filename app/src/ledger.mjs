const encoder = new TextEncoder();
const hex = bytes => Array.from(new Uint8Array(bytes), value => value.toString(16).padStart(2, '0')).join('');

async function hmac(secret, value) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, encoder.encode(value)));
}

const hour = 60 * 60 * 1000;
const day = 24 * hour;

async function clearExpired(db, now) {
  await db.batch([
    db.prepare('DELETE FROM request_limits WHERE expires_at <= ?').bind(now),
    db.prepare('DELETE FROM dispatch_receipts WHERE expires_at <= ?').bind(now),
  ]);
}

async function consumeQuota(db, key, now, duration, max, cost = 1) {
  const result = await db.prepare(`INSERT INTO request_limits (quota_key, used, expires_at) VALUES (?, ?, ?)
    ON CONFLICT (quota_key) DO UPDATE SET
      used = CASE WHEN request_limits.expires_at <= ? THEN excluded.used ELSE request_limits.used + excluded.used END,
      expires_at = CASE WHEN request_limits.expires_at <= ? THEN excluded.expires_at ELSE request_limits.expires_at END
    WHERE request_limits.expires_at <= ? OR request_limits.used + excluded.used <= ? RETURNING used`)
    .bind(key, cost, now + duration, now, now, now, max).first();
  return Boolean(result);
}

async function reserveDispatch(db, requests, dispatchId, now) {
  const results = await db.batch(requests.map(request => db.prepare(`INSERT INTO dispatch_receipts
    (receipt_key, dispatch_id, state, provider_id, expires_at) VALUES (?, ?, 'processing', NULL, ?)
    ON CONFLICT (receipt_key) DO UPDATE SET dispatch_id = excluded.dispatch_id, state = 'processing',
      provider_id = NULL, expires_at = excluded.expires_at WHERE dispatch_receipts.expires_at <= ?
    RETURNING receipt_key`).bind(request.key, dispatchId, now + 7 * day, now)));
  return requests.filter((_, index) => results[index]?.results?.length);
}

async function saveDispatch(db, rows, dispatchId, outcome, now) {
  if (outcome.state === 'rejected' || outcome.state === 'limited') {
    await db.batch(rows.map(row => db.prepare('DELETE FROM dispatch_receipts WHERE receipt_key = ? AND dispatch_id = ?')
      .bind(row.key, dispatchId)));
    return;
  }
  await db.batch(rows.map(row => db.prepare(`UPDATE dispatch_receipts SET state = ?, provider_id = ?, expires_at = ?
    WHERE receipt_key = ? AND dispatch_id = ?`)
    .bind(outcome.state, outcome.reference || null, now + (outcome.state === 'accepted' ? day : 7 * day), row.key, dispatchId)));
}
