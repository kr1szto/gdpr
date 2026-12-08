import { app, css, html, catalog } from './assets.mjs';
import { makeDraft, bccGroup, validBccName } from './drafts.mjs';

const emailPattern = /^[A-Z0-9.!#$%&'+/=?^_`{|}~-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
const contactById = new Map(catalog.contacts.map(contact => [contact.id, contact]));
const templatesById = new Map(catalog.templates.map(template => [template.id, template]));
const sharedMailboxes = duplicateMailboxes(catalog.contacts);
const security = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'self'",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'private, no-store'
};
const json = (data, status = 200) => Response.json(data, { status, headers: security });
const asset = (body, mime) => new Response(body, { headers: { ...security, 'Content-Type': mime } });
const validEmail = value => typeof value === 'string' && value.length <= 254 && emailPattern.test(value);

function identity(request) {
  const id = request.headers.get('oai-authenticated-user-id');
  const email = request.headers.get('oai-authenticated-user-email');
  return id && validEmail(email) ? { id, email } : null;
}

async function readText(request, limit) {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0, text = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) { await reader.cancel(); return null; }
    text += decoder.decode(value, { stream: true });
  }
  return text + decoder.decode();
}

async function readBatch(request) {
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return null;
  try { return JSON.parse(await readText(request, 32_000)); } catch { return null; }
}

function validateSubmission(batch, asBcc) {
  if (!batch || !validEmail(batch.reply) || !validBccName(batch.name)) return null;
  const template = templatesById.get(batch.type);
  if (!template || !Array.isArray(batch.requests) || batch.requests.length < (asBcc ? 2 : 1)
      || batch.requests.length > 8 || new Set(batch.requests.map(item => item?.id)).size !== batch.requests.length) return null;
  const entries = [];
  for (const item of batch.requests) {
    const contact = contactById.get(item?.id);
    if (!contact || contact.route === 'official' || !validEmail(contact.email)) return null;
    const specific = item.fields || {};
    if (typeof specific !== 'object' || Array.isArray(specific) || Object.entries(specific).some(([key, value]) =>
      !['a', 'b', 'identifier'].includes(key) || typeof value !== 'string'
      || value.length > (key === 'identifier' ? 150 : 500) || /[\u0000-\u0008\u000b-\u001f]|https?:\/\/|www\./i.test(value)
    )) return null;
    if (asBcc && (Object.keys(specific).length || sharedMailboxes.has(contact.email.toLowerCase())
        || contact.email.toLowerCase() === batch.reply.toLowerCase())) return null;
    if (template.fields && (!specific.a?.trim() || (template.id !== 'consent' && !specific.b?.trim()))) return null;
    entries.push({ contact, specific });
  }
  if (asBcc && bccGroup(entries.map(entry => entry.contact), batch.type).length !== entries.length) return null;
  return { template, entries };
}

async function dispatch(message, dispatchId, user, env, providerFetch) {
  try {
    const response = await providerFetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json', 'Idempotency-Key': 'gdpr/' + dispatchId },
      body: JSON.stringify({ from: env.GDPR_FROM, reply_to: user.email, ...message }),
      signal: AbortSignal.timeout(7000)
    });
    const data = await response.json().catch(() => ({}));
    if (response.ok && typeof data?.id === 'string') return { state: 'accepted', reference: data.id };
    if (response.status === 409) return { state: data?.name === 'invalid_idempotent_request' ? 'conflict' : 'processing' };
    if (response.status === 429) return { state: 'limited' };
    return { state: response.ok || response.status >= 500 ? 'unknown' : 'rejected' };
  } catch {
    return { state: 'unknown' };
  }
}

async function sendRequests(submission, user, env, providerFetch, asBcc, name) {
  const { entries, template } = submission;
  const now = Date.now();
  const result = new Map();
  await clearExpired(env.DB, now);
  const keys = await Promise.all(entries.map(async entry => {
    const mail = entry.contact.email.toLowerCase();
    return { ...entry,
      key: await hmac(env.GDPR_SESSION_KEY, JSON.stringify(['receipt/v1', user.id, template.id, entry.contact.controller, mail])),
      recipientQuota: await hmac(env.GDPR_SESSION_KEY, 'recipient/v1/' + mail),
    };
  }));
  const accountQuota = await hmac(env.GDPR_SESSION_KEY, 'account/v1/' + user.id);
  const dispatchId = crypto.randomUUID();
  const preliminary = await reserveDispatch(env.DB, keys, dispatchId, now);
  const allocated = new Set(preliminary.map(entry => entry.key));
  for (const entry of keys) {
    if (allocated.has(entry.key)) continue;
    const prior = await env.DB.prepare('SELECT state, provider_id FROM dispatch_receipts WHERE receipt_key = ?').bind(entry.key).first();
    result.set(entry.contact.id, {
      state: prior?.state === 'accepted' ? 'duplicate' : prior?.state || 'unknown',
      ...(prior?.provider_id ? { reference: prior.provider_id } : {}),
    });
  }
  if (!preliminary.length) return keys.map(entry => ({ id: entry.contact.id, ...result.get(entry.contact.id) }));
  if ((asBcc && preliminary.length < 2) ||
      !await consumeQuota(env.DB, accountQuota, now, day, 16, preliminary.length)) {
    const outcome = { state: asBcc && preliminary.length < 2 ? 'separate' : 'limited' };
    await saveDispatch(env.DB, preliminary, dispatchId, { state: 'limited' }, now);
    for (const entry of preliminary) result.set(entry.contact.id, outcome);
    return keys.map(entry => ({ id: entry.contact.id, ...result.get(entry.contact.id) }));
  }
  const eligible = [];
  for (const entry of preliminary) {
    if (await consumeQuota(env.DB, entry.recipientQuota, now, day, 60)) eligible.push(entry);
    else {
      await saveDispatch(env.DB, [entry], dispatchId, { state: 'limited' }, now);
      result.set(entry.contact.id, { state: 'limited' });
    }
  }
  const details = { name, reply: user.email };
  if (asBcc && eligible.length) {
    const draft = makeDraft(null, template, details);
    const message = { to: [user.email], bcc: eligible.map(entry => entry.contact.email), subject: draft.subject, text: draft.body };
    const outcome = eligible.length >= 2 ? await dispatch(message, dispatchId, user, env, providerFetch) : { state: 'separate' };
    await saveDispatch(env.DB, eligible, dispatchId, outcome.state === 'separate' ? { state: 'limited' } : outcome, Date.now());
    for (const entry of eligible) result.set(entry.contact.id, outcome);
  } else if (!asBcc) {
    for (const entry of eligible) {
      const draft = makeDraft(entry.contact, template, details, entry.specific);
      const message = { to: [entry.contact.email], subject: draft.subject, text: draft.body };
      const outcome = await dispatch(message, dispatchId + '-' + entry.contact.id, user, env, providerFetch);
      await saveDispatch(env.DB, [entry], dispatchId, outcome, Date.now());
      result.set(entry.contact.id, outcome);
    }
  }
  return keys.map(entry => ({ id: entry.contact.id, ...result.get(entry.contact.id) }));
}

export async function handle(request, env = {}, providerFetch = fetch, { localPreview = false } = {}) {
  const url = new URL(request.url);
  if (url.pathname === '/style.css' && request.method === 'GET') return asset(css, 'text/css; charset=utf-8');
  const user = identity(request);
  const available = !localPreview && Boolean(
    env.RESEND_API_KEY && env.GDPR_FROM && env.DB && /^[a-f0-9]{64}$/.test(env.GDPR_SESSION_KEY || '')
  );
  if (request.method === 'GET') {
    if (url.pathname === '/login') return new Response(null, { status: 302, headers: { ...security, Location: '/' } });
    if (url.pathname === '/') return asset(html, 'text/html; charset=utf-8');
    if (url.pathname === '/app.js') return asset(app, 'text/javascript; charset=utf-8');
    if (url.pathname === '/api/status') return json({ available, email: user?.email ?? null });
  }
  const isBcc = url.pathname === '/api/send-bcc';
  if (!isBcc && url.pathname !== '/api/send') return json({ error: 'Stránka sa nenašla.' }, 404);
  if (request.method !== 'POST') return json({ error: 'Táto akcia vyžaduje POST.' }, 405);
  if (request.headers.get('origin') !== url.origin) return json({ error: 'Neplatný pôvod požiadavky.' }, 403);
  if (!available) return json({ error: 'Priame odosielanie nie je nakonfigurované.' }, 503);
  if (!user) return json({ error: 'Prihláste sa, aby ste mohli odoslať žiadosti.' }, 401);
  const batch = await readBatch(request);
  const submission = validateSubmission(batch, isBcc);
  if (!submission) return json({ error: 'Skontrolujte adresátov a údaje v žiadosti.' }, 400);
  if (batch.reply.toLowerCase() !== user.email.toLowerCase()) {
    return json({ error: 'Adresa na odpovede musí zodpovedať overenej adrese prihláseného účtu.' }, 403);
  }
  try {
    return json({ results: await sendRequests(submission, user, env, providerFetch, isBcc, batch.name) });
  } catch {
    return json({ error: 'Výsledok odoslania sa nepodarilo overiť.' }, 503);
  }
}

export default { fetch: (request, env) => handle(request, env) };
