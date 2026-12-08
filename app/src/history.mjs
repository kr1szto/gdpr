export const historyKey = 'gdpr-asistent.history.v1';
export const historyStates = {
  draft: 'Rozpracovaná', opened: 'Otvorená v pošte alebo vo formulári', accepted: 'Prijatá na odoslanie',
  review: 'Treba overiť odoslanie', sent: 'Odoslaná', replied: 'Odpoveď prijatá', closed: 'Uzavretá',
};
export const historyChannels = { email: 'E-mail', bcc: 'E-mail BCC', form: 'Oficiálny postup', web: 'Odoslanie z webu' };
const initialHistory = () => ({ enabled: false, requests: [] });

export function readHistory(storage) {
  try {
    const raw = storage.getItem(historyKey);
    if (!raw) return initialHistory();
    const log = JSON.parse(raw);
    if (typeof log.enabled !== 'boolean' || !Array.isArray(log.requests)) return initialHistory();
    return log;
  } catch {
    return initialHistory();
  }
}

export function saveHistory(storage, log) {
  storage.setItem(historyKey, JSON.stringify(log));
  return log;
}

export function historyDate(value = new Date()) {
  const local = new Date(value.getTime() - value.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export function recordHistory(log, entries, event, now = new Date()) {
  if (!log.enabled) return log;
  const next = new Map(log.requests.map(record => [record.id, record]));
  for (const entry of entries) {
    const existing = next.get(entry.id);
    if (existing && ['sent', 'replied', 'closed'].includes(existing.status)) continue;
    if (existing && event.status === 'draft' && existing.status !== 'draft') continue;
    if (existing && event.status === 'opened' && ['accepted', 'review'].includes(existing.status)) continue;
    const record = existing ? { ...existing } : {
      id: entry.id, company: entry.company, right: entry.right, createdAt: now.toISOString(),
      status: 'draft', channel: entry.channel, batch: '', openedAt: '', acceptedAt: '',
      sentOn: '', repliedOn: '', followUpOn: '', note: '',
    };
    next.set(record.id, {
      ...record, status: event.status, channel: event.channel || record.channel,
      batch: event.batch === undefined ? record.batch : event.batch,
      openedAt: event.status === 'opened' ? now.toISOString() : record.openedAt,
      acceptedAt: event.status === 'accepted' ? now.toISOString() : record.acceptedAt,
    });
  }
  return { ...log, requests: [...next.values()] };
}

function validDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(date + 'T00:00:00Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

export function editHistory(log, id, fields, now = new Date()) {
  const today = historyDate(now);
  return { ...log, requests: log.requests.map(record => {
    if (record.id !== id || !Object.hasOwn(historyStates, fields.status)) return record;
    const sent = fields.status === 'sent' || fields.status === 'replied';
    return {
      ...record, status: fields.status,
      sentOn: validDate(fields.sentOn) ? fields.sentOn : sent ? record.sentOn || today : '',
      repliedOn: fields.status === 'replied' ? record.repliedOn || today : fields.status === 'closed' ? record.repliedOn : '',
      followUpOn: validDate(fields.followUpOn) ? fields.followUpOn : '',
      note: String(fields.note || '').trim().slice(0, 240),
    };
  }) };
}

export function markBatchSent(log, batch, ids, date) {
  if (!batch || !validDate(date)) return log;
  const selected = new Set(ids);
  return { ...log, requests: log.requests.map(record =>
    record.batch === batch && selected.has(record.id) && !['sent', 'replied', 'closed'].includes(record.status)
      ? { ...record, status: 'sent', sentOn: date }
      : record
  ) };
}

export function exportHistory(log) {
  const header = ['Spoločnosť', 'Právo', 'Spôsob', 'Stav', 'Dávka', 'Vytvorená', 'Otvorená', 'Prijatá na odoslanie', 'Odoslaná', 'Odpoveď', 'Pripomenutie', 'Poznámka'];
  const quote = value => {
    const raw = String(value ?? '');
    const safe = /^(?:\s*[=+\-@＝＋－＠]|[\t\r\n])/.test(raw) ? "'" + raw : raw;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  return [header, ...log.requests.map(record => [
    record.company, record.right, historyChannels[record.channel], historyStates[record.status], record.batch,
    record.createdAt, record.openedAt, record.acceptedAt, record.sentOn, record.repliedOn, record.followUpOn, record.note,
  ])].map(row => row.map(quote).join(';')).join('\r\n');
}
