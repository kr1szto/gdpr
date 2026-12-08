import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { handle } from './dist/server/index.js';
import { makeDraft, bccGroup, bccMailto, duplicateMailboxes } from './src/drafts.mjs';

const origin = 'https://example.test';
const data = JSON.parse(await fs.readFile(new URL('./src/data.json', import.meta.url)));
const schema = await fs.readFile(new URL('./drizzle/0000_request_safety.sql', import.meta.url), 'utf8');
const userEmail = 'visitor@example.test';
const identity = { 'oai-authenticated-user-id': 'visitor-1', 'oai-authenticated-user-email': userEmail };
const [vub, orange, alza, o2, union, slsp] = ['VÚB banka', 'Orange', 'Alza.sk', 'O2', 'Union zdravotná poisťovňa', 'Slovenská sporiteľňa']
  .map(name => data.contacts.find(c => c.name === name));
const byRight = id => data.templates.find(t => t.id === id);
const profile = { name: 'Test Osoba', reply: userEmail };

function setup() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(schema);
  const db = {
    prepare(sql) {
      return { bind(...args) {
        return {
          first: async () => sqlite.prepare(sql).get(...args) ?? null,
          run: async () => sqlite.prepare(sql).run(...args),
          readResults: () => ({ results: sqlite.prepare(sql).all(...args) }),
        };
      } };
    },
    async batch(statements) {
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        const results = statements.map(s => s.readResults());
        sqlite.exec('COMMIT');
        return results;
      } catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    }
  };
  return { DB: db, GDPR_SESSION_KEY: randomBytes(32).toString('hex'), RESEND_API_KEY: 'mock-key', GDPR_FROM: 'web@example.test' };
}

function get(path, headers = {}) { return new Request(origin + path, { headers }); }

const requestFor = contacts => contacts.map(c => ({ id: c.id }));
function send(env, path, requests, provider, extra = {}, account = identity) {
  return handle(new Request(origin + path, { method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin, ...account },
    body: JSON.stringify({ ...profile, type: 'access', requests, ...extra })
  }), env, provider);
}

test('opens the wizard to guests and redirects old sign-in links', async () => {
  const page = await handle(get('/'));
  assert.equal(page.status, 200);
  assert.match(await page.text(), /GDPR asistent/);
  assert.equal((await handle(get('/app.js'))).status, 200);
  assert.equal((await handle(get('/login'))).headers.get('location'), '/');
  assert.deepEqual(await (await handle(get('/api/status'))).json(), { available: false, email: null });
});

test('isolates company-specific fields and retains the ten existing templates', () => {
  assert.equal(data.contacts.length, 48);
  assert.equal(data.templates.length, 10);
  assert.equal(alza.route, 'official');
  assert.equal(o2.email, '');
  for (const template of data.templates) {
    const draft = makeDraft(vub, template, profile, { identifier: 'CLIENT-A', a: 'RECORD-A', b: 'VALUE-A' });
    assert.match(draft.body, /CLIENT-A/);
    assert.doesNotMatch(draft.body, /\[doplňte\]/);
    if (['access', 'portability'].includes(template.id)) assert.match(draft.body, /strojovo čitateľnom formáte/);
  }
  const bank = makeDraft(vub, byRight('correct'), profile, { a: 'RECORD-A', b: 'VALUE-A' });
  const telecom = makeDraft(orange, byRight('correct'), { ...profile, a: 'RECORD-A', b: 'VALUE-A' }, { a: 'RECORD-B', b: 'VALUE-B' });
  assert.match(bank.body, /RECORD-A/);
  assert.match(telecom.body, /RECORD-B/);
  assert.doesNotMatch(telecom.body, /RECORD-A|VALUE-A/);
});

test('excludes shared mailboxes across the catalog, company forms, and tailored requests from BCC', () => {
  const shared = duplicateMailboxes(data.contacts);
  assert.deepEqual(bccGroup([vub, orange, union, alza], 'access', undefined, shared), [vub, orange]);
  assert.deepEqual(bccGroup([vub, orange, union], 'access', contact => contact === orange, shared), []);
  const draft = makeDraft(null, byRight('access'), profile);
  const uri = new URL(bccMailto(userEmail, [vub.email, orange.email], draft));
  assert.equal(uri.pathname, userEmail);
  assert.equal(uri.searchParams.get('bcc'), [vub.email, orange.email].join(','));
  assert.doesNotMatch(uri.searchParams.get('body'), /Orange Slovensko|Identifikátor účtu/);
});

test('builds direct mail from known templates and preserves provider references', async () => {
  const env = setup();
  const outgoing = [];
  const provider = async (_, options) => {
    outgoing.push(JSON.parse(options.body));
    return Response.json({ id: 'provider-123' });
  };
  const response = await send(env, '/api/send-bcc', requestFor([vub, orange]), provider, { body: 'untrusted arbitrary body' });
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).results, [vub, orange].map(c => ({ id: c.id, state: 'accepted', reference: 'provider-123' })));
  assert.equal(outgoing.length, 1);
  assert.deepEqual(outgoing[0].to, [userEmail]);
  assert.deepEqual(outgoing[0].bcc, [vub.email, orange.email]);
  assert.equal(outgoing[0].reply_to, userEmail);
  assert.doesNotMatch(outgoing[0].text, /arbitrary|Orange Slovensko/);
});

test('suppresses repeat mail across overlapping groups, individual sends and concurrent submits', async () => {
  const env = setup();
  const outgoing = [];
  const provider = async (_, options) => { outgoing.push(JSON.parse(options.body)); return Response.json({ id: 'sent-once' }); };
  await send(env, '/api/send-bcc', requestFor([vub, orange]), provider);
  const repeat = await send(env, '/api/send-bcc', requestFor([vub, slsp]), provider);
  assert.deepEqual((await repeat.json()).results.map(x => x.state), ['duplicate', 'separate']);
  await Promise.all([1, 2].map(() => send(env, '/api/send', requestFor([vub, slsp]), provider)));
  assert.equal(outgoing.filter(mail => [...mail.to, ...(mail.bcc ?? [])].includes(vub.email)).length, 1);
  assert.equal(outgoing.filter(mail => mail.to.includes(slsp.email)).length, 1);
});

test('rejects invalid recipients, unrestricted fields and missing personal identity', async () => {
  const env = setup();
  const unexpected = () => assert.fail('provider must not be called');
  const path = '/api/send-bcc';
  for (const recipients of [[vub, vub], [vub, union], [orange, alza]]) {
    assert.equal((await send(env, path, requestFor(recipients), unexpected)).status, 400);
  }
  assert.equal((await send(env, path, requestFor([vub, orange]), unexpected, {}, {})).status, 401);
  assert.equal((await send(env, path, requestFor([vub, orange]), unexpected, { reply: 'other@example.test' })).status, 403);
  assert.equal((await send(env, '/api/send', [{ id: vub.id, fields: { html: 'custom' } }], unexpected)).status, 400);
  assert.equal((await send(env, '/api/send', requestFor([vub]), unexpected, { type: 'correct' })).status, 400);
});

test('distinguishes provider pending, conflict, acceptance and rate limiting', async () => {
  const env = setup();
  const provider = async (_, options) => {
    const mail = JSON.parse(options.body);
    if (mail.to.includes(vub.email)) return Response.json({ name: 'concurrent_idempotent_requests' }, { status: 409 });
    if (mail.to.includes(orange.email)) return Response.json({ name: 'invalid_idempotent_request' }, { status: 409 });
    return Response.json({}, { status: 429 });
  };
  const response = await send(env, '/api/send', requestFor([vub, orange, slsp]), provider);
  assert.deepEqual((await response.json()).results.map(x => x.state), ['processing', 'conflict', 'limited']);
});

test('limits direct sends by account across batches and request types', async () => {
  const env = setup();
  const contacts = data.contacts.filter(c => c.email).slice(0, 8);
  let count = 0;
  const provider = async () => Response.json({ id: 'receipt-' + ++count });
  await send(env, '/api/send', requestFor(contacts), provider);
  await send(env, '/api/send', requestFor(contacts), provider, { type: 'marketing' });
  const limited = await send(env, '/api/send', requestFor([orange]), provider, { type: 'portability' });
  assert.equal((await limited.json()).results[0].state, 'limited');
  assert.equal(count, 16);
});

test('history stays opt-in and does not store draft contents or account details', async () => {
  const { readHistory, saveHistory, recordHistory } = await import('./src/history.mjs');
  const data = new Map();
  const storage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) };
  const draft = { id: 'one', company: 'VÚB banka', right: 'Prístup', channel: 'email',
    name: 'Private Person', email: 'private@example.test', text: 'Confidential text', identifier: 'ACCOUNT-123' };
  const empty = readHistory(storage);
  assert.equal(recordHistory(empty, [draft], { status: 'draft' }), empty);
  saveHistory(storage, recordHistory({ ...empty, enabled: true }, [draft], { status: 'opened' }));
  const record = readHistory(storage).requests[0];
  assert.equal(record.status, 'opened');
  assert.equal(record.sentOn, '');
  assert.ok(record.openedAt);
  assert.doesNotMatch(JSON.stringify(record), /Private Person|private@example.test|Confidential|ACCOUNT-123/);
});

test('one BCC batch tracks separate replies and only marks selected recipients as sent', async () => {
  const { recordHistory, markBatchSent, editHistory } = await import('./src/history.mjs');
  const entries = [{ id: 'one', company: 'VÚB banka' }, { id: 'two', company: 'Orange' }]
    .map(entry => ({ ...entry, right: 'Prístup', channel: 'email' }));
  const now = new Date(2026, 11, 1, 12);
  const event = { status: 'opened', channel: 'bcc', batch: 'example-batch' };
  const opened = recordHistory({ enabled: true, requests: [] }, entries, event, now);
  const sent = markBatchSent(opened, 'example-batch', ['one'], '2026-12-01');
  assert.deepEqual(sent.requests.map(record => [record.status, record.sentOn]), [['sent', '2026-12-01'], ['opened', '']]);
  assert.deepEqual(recordHistory(sent, entries, event, now).requests[0], sent.requests[0]);
  const replied = editHistory(sent, 'one', { status: 'replied', followUpOn: '2026-12-02', note: 'Overenie totožnosti' }, now);
  assert.equal(replied.requests[0].repliedOn, '2026-12-01');
  assert.equal(replied.requests[0].sentOn, '2026-12-01');
  assert.equal(replied.requests[1].status, 'opened');
});

test('exports a quoted CSV with spreadsheet formula protection', async () => {
  const { recordHistory, editHistory, exportHistory } = await import('./src/history.mjs');
  const entry = { id: 'one', company: 'Firma; s.r.o.', right: 'Prístup', channel: 'email' };
  const draft = recordHistory({ enabled: true, requests: [] }, [entry], { status: 'draft' });
  const csv = exportHistory(editHistory(draft, 'one', { status: 'draft', note: '=1+1; "poznámka"' }));
  assert.match(csv, /"Firma; s\.r\.o\."/);
  assert.match(csv, /"'=1\+1; ""poznámka"""/);
});
