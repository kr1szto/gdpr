import { makeDraft, bccGroup, bccMailto, validBccName, duplicateMailboxes } from './drafts.mjs';
import { historyKey, historyStates, historyChannels, historyDate, readHistory, saveHistory, recordHistory, editHistory, markBatchSent, exportHistory } from './history.mjs';

const data = /* APP_DATA */ null;
const stages = ['Spoločnosti', 'Typ žiadosti', 'Vaše údaje', 'Kontrola a odoslanie'];
const $ = (id) => document.getElementById(id);
const contacts = new Map(data.contacts.map(item => [item.id, item]));
const sharedMailboxes = duplicateMailboxes(data.contacts);
const model = {
  step: 0, query: '', sector: '', chosen: new Set(), type: '',
  profile: { name: '', reply: '' },
  specific: {}, edits: {}, stale: new Set(), results: {}, confirmed: false, sending: false, status: {}, useBcc: false,
};
const h = (value) => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const normalize = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const routes = { request: 'E-mail pre žiadosti', privacy: 'Kontakt pre ochranu údajov', official: 'Oficiálny postup alebo formulár' };
const type = () => data.templates.find(item => item.id === model.type);
const picked = () => Array.from(model.chosen, id => contacts.get(id));
const validEmail = value => /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value);
const validProfile = () => !!model.profile.name.trim() && validEmail(model.profile.reply.trim()) &&
  (!type()?.fields || picked().every(c => model.specific[c.id]?.a?.trim() && (model.type === 'consent' || model.specific[c.id]?.b?.trim())));
const complete = () => model.chosen.size > 0 && !!type() && validProfile();
const sameAddress = () => validEmail(model.status.email || '') && model.status.email.toLowerCase() === model.profile.reply.trim().toLowerCase();

function notify(message) { $('notice').textContent = message; }
const historyIds = new Map();
const historyBatches = new Map();
const historyStorage = {
  getItem: key => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
};
const showingHistory = () => location.hash === '#historia';

function changeHistory(change) {
  try {
    const current = readHistory(historyStorage);
    const next = change(current);
    if (next !== current) saveHistory(historyStorage, next);
    return true;
  } catch {
    notify('Históriu sa nepodarilo uložiť. Skontrolujte nastavenia úložiska prehliadača.');
    return false;
  }
}

function recordWizard(companies, event, right = type()) {
  if (!right) return;
  changeHistory(log => {
    if (!log.enabled) return log;
    const entries = companies.map(c => {
      const key = right.id + '/' + c.id;
      if (!historyIds.has(key)) historyIds.set(key, crypto.randomUUID());
      return { id: historyIds.get(key), company: c.name, right: right.short, channel: c.route === 'official' ? 'form' : 'email' };
    });
    return recordHistory(log, entries, event);
  });
}

function batchReference(companies) {
  const key = model.type + '/' + companies.map(c => c.id).sort().join('/');
  if (!historyBatches.has(key)) historyBatches.set(key, crypto.randomUUID());
  return historyBatches.get(key);
}

function historyRow(record, today) {
  const active = !['replied', 'closed'].includes(record.status);
  const due = active && record.followUpOn && record.followUpOn <= today;
  return `<details class="history-row">
    <summary>${h(record.company)} <span class="subtle">${h(record.right)} · ${h(historyStates[record.status])}${record.sentOn ? ' · ' + h(record.sentOn) : ''}</span>${due ? ' <span class="history-pending">Pripomenutie</span>' : ''}</summary>
    <p class="subtle">${h(historyChannels[record.channel])}${record.batch ? ' · Dávka ' + h(record.batch.slice(0, 8)) : ''} · Vytvorená ${h(record.createdAt.slice(0, 10))}${record.repliedOn ? ' · Odpoveď ' + h(record.repliedOn) : ''}</p>
    <form data-history-record="${h(record.id)}">
      <label class="field">Stav<select name="status">${Object.entries(historyStates).map(([id, label]) => `<option value="${id}" ${id === record.status ? 'selected' : ''}>${h(label)}</option>`).join('')}</select></label>
      <div class="history-dates">
        <label class="field">Dátum odoslania<input type="date" name="sentOn" value="${h(record.sentOn)}" max="${today}"></label>
        <label class="field">Pripomenúť dňa<input type="date" name="followUpOn" value="${h(record.followUpOn)}"></label>
      </div>
      <label class="field">Poznámka (bez osobných údajov)<input name="note" maxlength="240" value="${h(record.note)}"></label>
      <button class="secondary" type="submit">Uložiť zmeny</button>
    </form>
  </details>`;
}

function historyBatch(batchId, records, today) {
  return `<details class="history-batch">
    <summary>Dávka BCC ${h(batchId.slice(0, 8))} <span class="subtle">${records.length} na potvrdenie</span></summary>
    <form data-history-batch="${h(batchId)}">
      <p class="subtle">Ponechajte označené iba spoločnosti, ktorým ste e-mail skutočne odoslali.</p>
      ${records.map(record => `<label class="confirmation"><input type="checkbox" name="recipients" value="${h(record.id)}" checked>${h(record.company)}</label>`).join('')}
      <label class="field">Dátum odoslania<input type="date" name="date" value="${today}" max="${today}" required></label>
      <button class="secondary" type="submit">Označiť dávku ako odoslanú</button>
    </form>
  </details>`;
}

function renderHistory() {
  const log = readHistory(historyStorage);
  const today = historyDate();
  const records = [...log.requests].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const pending = new Map();
  for (const record of records) {
    if (!record.batch || ['sent', 'replied', 'closed'].includes(record.status)) continue;
    if (!pending.has(record.batch)) pending.set(record.batch, []);
    pending.get(record.batch).push(record);
  }
  $('history-view').innerHTML = `<h2 id="history-title" tabindex="-1">História žiadostí</h2>
    <p>História sa ukladá v tomto prehliadači. Eviduje spoločnosť, právo, stav, dátumy a vašu poznámku. Texty žiadostí, e-mailové adresy, identifikátory účtov a prílohy sa do nej automaticky neukladajú.</p>
    <div class="history-tools">
      <a href="/" class="secondary">Nová žiadosť</a>
      <button type="button" class="${log.enabled ? 'secondary' : 'primary'}" data-history-action="toggle">${log.enabled ? 'Pozastaviť zapisovanie' : 'Zapnúť históriu'}</button>
      ${records.length ? '<button type="button" class="secondary" data-history-action="export">Exportovať CSV</button><button type="button" class="secondary" data-history-action="ask-clear">Vymazať históriu</button>' : ''}
    </div>
    <div id="history-clear" class="alert" hidden>Vymazať všetky záznamy z tohto prehliadača?
      <div class="history-tools"><button type="button" class="secondary" data-history-action="clear">Áno, vymazať</button><button type="button" class="secondary" data-history-action="cancel-clear">Zrušiť</button></div>
    </div>
    ${pending.size ? `<div class="history-batches"><h3>Dávky na potvrdenie</h3>${[...pending].map(([id, group]) => historyBatch(id, group, today)).join('')}</div>` : ''}
    ${records.length ? `<h3>Žiadosti podľa spoločnosti</h3>${records.map(record => historyRow(record, today)).join('')}` : '<p>Zatiaľ tu nie sú žiadne žiadosti.</p>'}`;
}

function showView(focus = false) {
  const history = showingHistory();
  $('wizard-view').hidden = history;
  $('history-view').hidden = !history;
  $('history-link').toggleAttribute('aria-current', history);
  $('wizard-link').toggleAttribute('aria-current', !history);
  (history ? $('history-link') : $('wizard-link')).setAttribute('aria-current', 'page');
  if (history) renderHistory();
  if (focus) (history ? $('history-title') : $('stage-title'))?.focus();
}
window.addEventListener('hashchange', () => { notify(''); showView(true); });
window.addEventListener('storage', event => {
  if ((event.key === historyKey || event.key === null) && showingHistory()) renderHistory();
});

$('history-view').addEventListener('click', event => {
  const action = event.target.closest('[data-history-action]')?.dataset.historyAction;
  if (!action) return;
  if (action === 'ask-clear' || action === 'cancel-clear') {
    $('history-clear').hidden = action === 'cancel-clear';
    $('history-clear').querySelector('button').focus();
    return;
  }
  if (action === 'export') {
    const csv = exportHistory(readHistory(historyStorage));
    const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'GDPR_Historia.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  const ok = changeHistory(log => action === 'toggle' ? { ...log, enabled: !log.enabled } : { ...log, requests: [] });
  if (ok) {
    if (action === 'toggle' && model.step === 3) {
      recordWizard(picked(), { status: 'draft' });
      const group = model.useBcc ? bccCandidates() : [];
      if (group.length) recordWizard(group, { status: 'draft', channel: 'bcc', batch: batchReference(group) });
    }
    renderHistory();
    if (action === 'clear') notify('História bola vymazaná.');
  }
});

$('history-view').addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  const values = new FormData(form);
  if (form.dataset.historyBatch) {
    if (!values.getAll('recipients').length) return notify('Vyberte aspoň jednu spoločnosť.');
    if (changeHistory(log => markBatchSent(log, form.dataset.historyBatch, values.getAll('recipients'), values.get('date')))) {
      renderHistory();
      notify('Vybrané žiadosti boli označené ako odoslané.');
    }
  } else if (form.dataset.historyRecord) {
    const openId = form.dataset.historyRecord;
    if (changeHistory(log => editHistory(log, openId, Object.fromEntries(values)))) {
      renderHistory();
      const saved = [...$('history-view').querySelectorAll('[data-history-record]')].find(item => item.dataset.historyRecord === openId);
      saved.closest('details').open = true;
      saved.closest('details').querySelector('summary').focus();
      notify('Zmeny boli uložené.');
    }
  }
});

function navigate(step) {
  if (model.sending || step < 0 || step > 3 || (step > 0 && !model.chosen.size) ||
      (step > 1 && !type()) || (step === 3 && !complete())) return;
  model.step = step;
  notify('');
  if (step === 3) recordWizard(picked(), { status: 'draft' });
  render();
  $('stage-title').focus();
}
function renderSummary() {
  $('summary').innerHTML = `<p>${model.chosen.size ? 'Vybrané spoločnosti · ' + model.chosen.size : 'Zatiaľ ste nevybrali spoločnosť.'}</p>
    ${model.chosen.size ? '<ul>' + picked().map(c => `<li><span>${h(c.name)}</span>${model.step === 0 ? `<button class="remove" type="button" data-remove="${c.id}" aria-label="Odobrať ${h(c.name)}">×</button>` : ''}</li>`).join('') + '</ul>' : ''}
    ${type() ? `<p><strong>${h(type().short)}</strong><br>Článok ${h(type().article)} GDPR</p>` : ''}`;
}
function renderSteps() {
  const available = [true, model.chosen.size > 0, !!type() && model.chosen.size > 0, complete()];
  $('steps').innerHTML = stages.map((title, i) => `<button class="step" type="button" data-step="${i}" data-done="${i < model.step}" ${i === model.step ? 'aria-current="step"' : ''} ${!available[i] || model.sending ? 'disabled' : ''}><span class="step-num">${i + 1}</span><span>${title}</span></button>`).join('');
}
function companies() {
  const values = [...new Set(data.contacts.map(item => item.sector))];
  return `<h2 id="stage-title" tabindex="-1">Vyberte spoločnosti</h2>
    <p>Môžete vybrať najviac osem spoločností naraz.</p>
    <div class="filter">
      <label class="field">Názov spoločnosti<input id="search" type="search" placeholder="Napríklad Orange alebo VÚB" autocomplete="off" value="${h(model.query)}"></label>
      <label class="field">Odvetvie<select id="sector"><option value="">Všetky odvetvia</option>${values.map(sector => `<option ${sector === model.sector ? 'selected' : ''}>${h(sector)}</option>`).join('')}</select></label>
    </div><p class="list-count" id="list-count"></p><div id="company-list" class="company-list"></div>
    <div class="actions"><span class="subtle">Zdroj kontaktov overený ${h(data.date)}</span><button type="button" id="company-next" class="primary" data-step="1" ${model.chosen.size ? '' : 'disabled'}>Pokračovať</button></div>`;
}
function companyList() {
  const query = normalize(model.query.trim());
  const matches = data.contacts.filter(c => (!model.sector || c.sector === model.sector) && normalize(c.name + ' ' + c.controller).includes(query));
  $('list-count').textContent = matches.length + ' z ' + data.contacts.length + ' záznamov';
  $('company-list').innerHTML = matches.length ? matches.map(c => `<label class="company"><input type="checkbox" data-company="${c.id}" ${model.chosen.has(c.id) ? 'checked' : ''}><span><span class="company-name">${h(c.name)}</span><span class="company-route">${h(routes[c.route])}</span></span><span class="company-sector">${h(c.sector)}</span></label>`).join('') : '<p>Nenašli sa žiadne spoločnosti.</p>';
}
function chooseType() {
  return `<h2 id="stage-title" tabindex="-1">Čo chcete dosiahnuť?</h2><p>Vybraný typ sa použije pre všetky vybrané spoločnosti.</p>
  <div class="goal-list">${data.templates.map(t => `<label class="choice"><input name="goal" type="radio" value="${t.id}" ${t.id === model.type ? 'checked' : ''}><span>${h(t.title)}<small>Čl. ${h(t.article)} GDPR</small></span></label>`).join('')}</div>
  <div class="actions"><button type="button" class="secondary" data-step="0">Späť</button><button type="button" class="primary" id="type-next" data-step="2" ${type() ? '' : 'disabled'}>Pokračovať</button></div>`;
}
function profile() {
  const t = type();
  return `<h2 id="stage-title" tabindex="-1">Doplňte svoje údaje</h2><p>Tento e-mail sa vloží do každej žiadosti ako adresa na odpoveď. Identifikátor účtu môžete doplniť v každej žiadosti zvlášť.</p>
  <form id="profile-form">
    <label class="field">Meno a priezvisko<input name="name" autocomplete="name" maxlength="120" required value="${h(model.profile.name)}"></label>
    <label class="field">E-mail na odpovede<input name="reply" type="email" autocomplete="email" maxlength="254" required value="${h(model.profile.reply || model.status.email || '')}"></label>
    ${t.fields ? picked().map(c => `<fieldset class="case-fields"><legend>${h(c.name)}</legend>
    ${t.fields.map((label, i) => `<label class="field">${h(label)}${i && model.type === 'consent' ? ' (nepovinné)' : ''}<textarea name="${c.id}.${i ? 'b' : 'a'}" maxlength="500" rows="2" ${i && model.type === 'consent' ? '' : 'required'}>${h(model.specific[c.id]?.[i ? 'b' : 'a'])}</textarea></label>`).join('')}</fieldset>`).join('') : ''}
    <p class="subtle">Údaje z dokladu totožnosti sem nevkladajte.</p>
    <div class="actions"><button type="button" class="secondary" data-step="1">Späť</button><button class="primary" type="submit">Skontrolovať žiadosti</button></div>
  </form>`;
}
function draftFor(c) {
  return { ...makeDraft(c, type(), model.profile, model.specific[c.id]), ...model.edits[c.id] };
}
function draftMarkup(c) {
  const draft = draftFor(c);
  const result = model.results[c.id];
  const stale = model.stale.has(c.id);
  const edited = Object.keys(model.edits[c.id] ?? {}).length > 0;
  return `<article class="draft" data-card="${c.id}">
    <div class="draft-head"><h3>${h(c.name)}</h3><span class="subtle" data-result="${c.id}">${h(result?.label || routes[c.route])}</span></div>
    <p class="subtle">${c.email ? 'Komu: ' + h(c.email) : 'Podanie podľa pokynov prevádzkovateľa'}</p>
    ${c.note ? `<p class="subtle">${h(c.note)}</p>` : ''}
    ${sharedMailboxes.has(c.email.toLowerCase()) ? '<p class="subtle">Túto adresu používa viac prevádzkovateľov. V texte uveďte konkrétneho prevádzkovateľa.</p>' : ''}
    ${result?.reference ? `<p class="subtle">Referenčné číslo odoslania: ${h(result.reference)}</p>` : ''}
    ${stale ? `<div class="alert">Údaje v sprievodcovi sa zmenili. Skontrolujte a potvrďte upravený text alebo obnovte šablónu.
      <button type="button" class="secondary" data-keep="${c.id}">Potvrdiť upravený text</button>
      <button type="button" class="secondary" data-reset-draft="${c.id}">Obnoviť šablónu</button></div>` : ''}
    ${edited && !stale && model.status.available ? `<p class="subtle">Upravený text odošlite cez poštovú aplikáciu. <button type="button" class="secondary" data-reset-draft="${c.id}">Obnoviť šablónu</button></p>` : ''}
    <label class="field">Identifikátor účtu alebo služby (nepovinné)<input maxlength="150" data-identifier="${c.id}" value="${h(model.specific[c.id]?.identifier)}" ${model.sending || result?.done ? 'disabled' : ''}></label>
    <label class="field">Predmet<input maxlength="180" data-edit="subject" value="${h(draft.subject)}" ${model.sending || result?.done ? 'disabled' : ''}></label>
    <label class="field">Text žiadosti<textarea rows="8" maxlength="10000" data-edit="body" ${model.sending || result?.done ? 'disabled' : ''}>${h(draft.body)}</textarea></label>
    <div class="draft-tools">
      <button class="secondary" type="button" data-copy="${c.id}" ${stale ? 'disabled' : ''}>Kopírovať žiadosť</button>
      ${c.route === 'official' ? `<a class="secondary" href="${h(c.source)}" data-history-form="${c.id}" target="_blank" rel="noopener noreferrer">Otvoriť oficiálny postup</a>` :
        (!result?.done && !result?.uncertain && !stale && !model.sending ? `<button type="button" class="secondary" data-mail="${c.id}">Otvoriť v pošte</button>` : '')}
      ${c.route !== 'official' ? `<a href="${h(c.source)}" target="_blank" rel="noopener noreferrer">Oficiálny zdroj</a>` : ''}
    </div></article>`;
}
function dispatchable() {
  return picked().filter(c => c.email && !Object.keys(model.edits[c.id] ?? {}).length && !model.stale.has(c.id) && !model.results[c.id]?.done && !model.results[c.id]?.uncertain);
}

function bccCandidates() {
  if (!validBccName(model.profile.name)) return [];
  return bccGroup(picked(), model.type, c => c.email.toLowerCase() === model.profile.reply.trim().toLowerCase()
    || model.specific[c.id]?.identifier?.trim() || Object.keys(model.edits[c.id] ?? {}).length
    || model.results[c.id]?.done || model.results[c.id]?.uncertain || model.results[c.id]?.useIndividual, sharedMailboxes);
}

function bccReview(group, canSend) {
  const draft = makeDraft(null, type(), model.profile);
  return `<article class="draft">
    <h3>Spoločný e-mail pre ${group.length} ${group.length < 5 ? 'spoločnosti' : 'spoločností'}</h3>
    <p class="subtle">Komu: ${h(model.profile.reply.trim())}. Spoločnosti budú v skrytej kópii. Najistejšie je skopírovať adresy do poľa BCC ručne. Pri otvorení v pošte pred odoslaním skontrolujte pole BCC.</p>
    <ul>${group.map(c => `<li>${h(c.name)} · ${h(c.email)}</li>`).join('')}</ul>
    <label class="field">Predmet<input readonly value="${h(draft.subject)}"></label>
    <label class="field">Spoločný text žiadosti<textarea id="bcc-body" rows="8" readonly>${h(draft.body)}</textarea></label>
    <div class="draft-tools">
      <button type="button" class="primary" id="bcc-copy-addresses">Kopírovať adresy BCC</button>
      <button type="button" class="secondary" id="bcc-copy-text">Kopírovať žiadosť</button>
      <button type="button" class="secondary" id="bcc-open" ${model.sending ? 'disabled' : ''}>Otvoriť BCC v pošte</button>
      ${canSend ? `<button type="button" class="primary" id="send-bcc" ${model.confirmed && !model.sending ? '' : 'disabled'}>Odoslať jeden e-mail v BCC</button>` : ''}
    </div>
  </article>`;
}

function review() {
  const dispatch = dispatchable();
  const candidates = bccCandidates();
  const group = model.useBcc ? candidates : [];
  const groupedIds = new Set(group.map(c => c.id));
  const individual = picked().filter(c => !groupedIds.has(c.id));
  const individualCount = dispatch.filter(c => !groupedIds.has(c.id)).length;
  const canSend = model.status.available && sameAddress();
  let message = 'Priame odosielanie zatiaľ nie je aktivované. Môžete otvoriť poštovú aplikáciu alebo žiadosť skopírovať.';
  if (!dispatch.length) message = 'Zostávajúce kroky nájdete pri jednotlivých spoločnostiach.';
  else if (model.status.available && sameAddress()) message = 'Správy sa odošlú z adresy služby. Odpovede budú smerovať na váš overený e-mail ' + model.profile.reply.trim() + '.';
  else if (model.status.available && model.status.email) message = 'Priame odoslanie vyžaduje e-mail prihláseného účtu. Zadanú adresu môžete upraviť v predchádzajúcom kroku.';
  else if (model.status.available) message = 'Na priame odoslanie sa prihláste. Najprv si skopírujte rozpracované texty, pretože prihlásenie znova načíta stránku.';
  return `<h2 id="stage-title" tabindex="-1">Skontrolujte a odošlite</h2>
  <p>Spoločný e-mail v BCC je dostupný pre prístup, prenosnosť a námietku proti marketingu, ak spoločnostiam môžete poslať rovnaký text bez zákazníckych údajov.</p>
  <div class="alert">${h(message)}${model.status.available && !model.status.email && dispatch.length ? ' <a href="/signin-with-chatgpt" target="_top">Prihlásiť sa</a>' : ''}</div>
  ${candidates.length ? `<button type="button" class="secondary" id="bcc-toggle" aria-pressed="${model.useBcc}" ${model.sending ? 'disabled' : ''}>${model.useBcc ? 'Použiť samostatné žiadosti' : 'Pripraviť jeden e-mail v BCC'}</button>` : ''}
  ${canSend && dispatch.length ? `<label class="confirmation"><input id="confirm" type="checkbox" ${model.confirmed ? 'checked' : ''} ${model.sending ? 'disabled' : ''}>Skontroloval som texty a adresátov a chcem tieto žiadosti odoslať.</label>` : ''}
  ${group.length ? bccReview(group, canSend) : ''}
  ${group.length && individual.length ? '<h3 class="individual-heading">Samostatné žiadosti</h3>' : ''}
  ${individual.map(draftMarkup).join('')}
  <div class="actions"><button type="button" class="secondary" data-step="2" ${model.sending ? 'disabled' : ''}>Späť</button>
  ${canSend && individualCount ? `<button type="button" class="primary" id="send" ${model.confirmed && !model.sending ? '' : 'disabled'}>${model.sending ? 'Odosielam…' : 'Odoslať samostatne (' + individualCount + ')'}</button>` : ''}</div>`;
}
function render() {
  renderSteps();
  renderSummary();
  $('stage').innerHTML = [companies, chooseType, profile, review][model.step]();
  if (model.step === 0) companyList();
}
function clearConfirmation() {
  model.confirmed = false;
  if ($('confirm')) $('confirm').checked = false;
  if ($('send')) $('send').disabled = true;
  if ($('send-bcc')) $('send-bcc').disabled = true;
}
function changedCompany(id, checked) {
  if (checked && model.chosen.size >= 8) {
    const input = document.querySelector(`[data-company="${id}"]`);
    if (input) input.checked = false;
    return notify('Naraz môžete vybrať najviac osem spoločností.');
  }
  if (checked) model.chosen.add(id);
  else model.chosen.delete(id);
  notify('');
  $('company-next').disabled = !model.chosen.size;
  renderSummary();
  renderSteps();
}
async function send(asBcc = false) {
  if (!model.confirmed || model.sending || !sameAddress()) return;
  const group = model.useBcc ? bccCandidates() : [];
  const excluded = new Set(group.map(c => c.id));
  const pending = asBcc ? group : dispatchable().filter(c => !excluded.has(c.id));
  if (!pending.length) return;
  if (!validBccName(model.profile.name)) return notify('Skontrolujte meno a priezvisko.');
  if (!asBcc && pending.some(c => draftFor(c).body.includes('[doplňte]'))) return notify('Doplňte údaje v žiadosti.');
  const logBatch = asBcc ? batchReference(pending) : '';
  const logChannel = asBcc ? 'bcc' : 'web';
  model.sending = true;
  render();
  try {
    const payload = { reply: model.profile.reply.trim(), type: model.type, name: model.profile.name.trim(),
      requests: pending.map(c => ({ id: c.id, ...(asBcc ? {} : { fields: model.specific[c.id] ?? {} }) })) };
    const response = await fetch(asBcc ? '/api/send-bcc' : '/api/send', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (!response.ok) throw Object.assign(new Error(result.error || 'Odoslanie sa nepodarilo.'), { definite: response.status < 500 });
    for (const pendingDraft of pending) {
      const item = result.results.find(row => row.id === pendingDraft.id);
      if (item?.state === 'accepted' || !item || ['unknown', 'processing', 'conflict'].includes(item.state)) {
        recordWizard([pendingDraft], { status: item?.state === 'accepted' ? 'accepted' : 'review', channel: logChannel, batch: logBatch });
      }
      model.results[pendingDraft.id] = {
        done: item?.state === 'accepted' || item?.state === 'duplicate',
        uncertain: !item || ['unknown', 'processing', 'conflict'].includes(item.state),
        useIndividual: item?.state === 'separate' || item?.state === 'limited',
        reference: item?.reference,
        label: ({ accepted: 'Prijaté na odoslanie', rejected: 'Odoslanie zlyhalo',
          duplicate: 'Rovnaké právo už bolo prijaté na odoslanie', processing: 'Odoslanie sa spracúva',
          conflict: 'Konflikt pri odoslaní. Overte stav', unknown: 'Výsledok treba overiť',
          limited: 'Limit odosielania bol dosiahnutý', separate: 'Odošlite samostatne' })[item?.state] || 'Výsledok treba overiť',
      };
    }
    notify('Výsledok je uvedený pri každej spoločnosti. Potvrdenie prijatia na odoslanie ešte nepotvrdzuje doručenie.');
  } catch (error) {
    if (!error.definite) {
      recordWizard(pending, { status: 'review', channel: logChannel, batch: logBatch });
      for (const d of pending) model.results[d.id] = { uncertain: true, label: 'Výsledok treba overiť' };
      notify('Výsledok odoslania sa nepodarilo overiť. Pred ďalším pokusom si overte stav žiadostí.');
    } else notify(error.message);
  } finally {
    model.sending = false;
    model.confirmed = false;
    render();
  }
}
$('stage').addEventListener('input', (event) => {
  const input = event.target;
  if (input.id === 'search') { model.query = input.value; companyList(); }
  if (input.form?.id === 'profile-form') {
    saveProfileValue(input.name, input.value);
    renderSteps();
  }
  const id = input.closest('[data-card]')?.dataset.card;
  if (!id) return;
  if (input.dataset.identifier) {
    const before = makeDraft(contacts.get(id), type(), model.profile, model.specific[id]).body;
    (model.specific[id] ??= {}).identifier = input.value;
    const after = makeDraft(contacts.get(id), type(), model.profile, model.specific[id]).body;
    const textarea = input.closest('[data-card]').querySelector('textarea');
    if (textarea.value === before) textarea.value = after;
    else if (textarea.value !== after) {
      notify('Text ste už upravili. Identifikátor skontrolujte a doplňte priamo v texte.');
      clearConfirmation();
      return;
    }
    if (model.edits[id]) delete model.edits[id].body;
    clearConfirmation();
  }
  if (input.dataset.edit) {
    (model.edits[id] ??= {})[input.dataset.edit] = input.value;
    $('send')?.setAttribute('disabled', '');
    clearConfirmation();
  }
});
$('stage').addEventListener('change', (event) => {
  const input = event.target;
  if (input.dataset.company) changedCompany(input.dataset.company, input.checked);
  if (input.id === 'sector') { model.sector = input.value; companyList(); }
  if (input.name === 'goal' && input.value !== model.type) {
    model.type = input.value;
    for (const fields of Object.values(model.specific)) { delete fields.a; delete fields.b; }
    model.edits = {}; model.stale.clear(); model.results = {};
    model.useBcc = false;
    $('type-next').disabled = false;
    renderSteps();
    renderSummary();
  }
  if (input.id === 'confirm') {
    model.confirmed = input.checked;
    if ($('send')) $('send').disabled = !model.confirmed || !dispatchable().some(c => !model.useBcc || !bccCandidates().includes(c));
    if ($('send-bcc')) $('send-bcc').disabled = !model.confirmed;
  }
});
function saveProfileValue(key, value) {
  const [id, field] = key.split('.');
  if (field) {
    const specific = model.specific[id] ??= {};
    if (specific[field] !== value && Object.keys(model.edits[id] ?? {}).length) model.stale.add(id);
    specific[field] = value;
  } else {
    if (model.profile[key] !== value) {
      for (const id of Object.keys(model.edits)) if (Object.keys(model.edits[id]).length) model.stale.add(id);
    }
    model.profile[key] = value;
  }
}
$('stage').addEventListener('submit', (event) => {
  event.preventDefault();
  for (const [key, value] of new FormData(event.target)) saveProfileValue(key, String(value));
  if (validProfile()) navigate(3);
  else notify('Skontrolujte meno, e-mail a potrebné údaje.');
});
document.addEventListener('click', async (event) => {
  const formLink = event.target.closest('[data-history-form]');
  if (formLink) recordWizard([contacts.get(formLink.dataset.historyForm)], { status: 'opened', channel: 'form', batch: '' });
  const control = event.target.closest('button');
  if (!control || control.disabled) return;
  if (control.hasAttribute('data-step')) { clearConfirmation(); return navigate(Number(control.dataset.step)); }
  if (control.dataset.remove) {
    const box = document.querySelector(`[data-company="${control.dataset.remove}"]`);
    if (box) box.checked = false;
    return changedCompany(control.dataset.remove, false);
  }
  const draftId = control.dataset.keep || control.dataset.resetDraft;
  if (draftId) {
    if (control.dataset.resetDraft) delete model.edits[draftId];
    model.stale.delete(draftId);
    clearConfirmation();
    render();
    return;
  }
  if (control.id === 'send') return send();
  if (control.id === 'send-bcc') return send(true);
  if (control.id === 'bcc-toggle') {
    clearConfirmation();
    model.useBcc = !model.useBcc;
    const group = model.useBcc ? bccCandidates() : [];
    if (group.length) recordWizard(group, { status: 'draft', channel: 'bcc', batch: batchReference(group) });
    render();
    $('bcc-toggle')?.focus();
    return;
  }
  if (['bcc-open', 'bcc-copy-addresses', 'bcc-copy-text'].includes(control.id)) {
    const group = bccCandidates();
    if (!model.useBcc || !group.length) return;
    const draft = makeDraft(null, type(), model.profile);
    const addresses = group.map(c => c.email);
    if (control.id === 'bcc-open') {
      const href = bccMailto(model.profile.reply.trim(), addresses, draft);
      if (href.length > 7000) return notify('Text je dlhý. Skopírujte žiadosť a adresy BCC do pošty.');
      recordWizard(group, { status: 'opened', channel: 'bcc', batch: batchReference(group) });
      window.location.href = href;
      return notify('V poštovej aplikácii pred odoslaním skontrolujte, či sú firmy len v poli BCC.');
    }
    try {
      await navigator.clipboard.writeText(control.id === 'bcc-copy-addresses' ? addresses.join(', ') : draft.subject + '\n\n' + draft.body);
      recordWizard(group, { status: 'draft', channel: 'bcc', batch: batchReference(group) });
      notify(control.id === 'bcc-copy-addresses' ? 'Adresy boli skopírované. Vložte ich do poľa BCC.' : 'Žiadosť bola skopírovaná.');
    } catch {
      if (control.id === 'bcc-copy-text') { $('bcc-body').focus(); $('bcc-body').select(); }
      notify('Automatické kopírovanie sa nepodarilo. Skopírujte údaje z náhľadu.');
    }
    return;
  }
  const id = control.dataset.copy || control.dataset.mail;
  if (!id || model.stale.has(id)) return;
  const c = contacts.get(id), draft = draftFor(c);
  if (control.dataset.copy) {
    try {
      await navigator.clipboard.writeText(draft.subject + '\n\n' + draft.body);
      notify('Žiadosť bola skopírovaná.');
    } catch {
      const box = control.closest('[data-card]').querySelector('textarea');
      box.focus(); box.select();
      notify('Text je označený. Skopírujte ho v zariadení.');
    }
  } else if (c.email && !model.results[id]?.done && !model.results[id]?.uncertain) {
    const href = 'mailto:' + c.email + '?subject=' + encodeURIComponent(draft.subject) + '&body=' + encodeURIComponent(draft.body.replace(/\r?\n/g, '\r\n'));
    if (href.length > 7000) return notify('Text je dlhý. Použite Kopírovať žiadosť a vložte ju do poštovej aplikácie.');
    recordWizard([c], { status: 'opened', channel: 'email', batch: '' });
    window.location.href = href;
    notify('Otvorí sa koncept v poštovej aplikácii. Odošlite ho tam.');
  }
});
if (location.protocol === 'http:' || location.protocol === 'https:') fetch('/api/status', { cache: 'no-store' }).then(r => r.json()).then(status => {
  model.status = status;
  if (model.step === 3) render();
}).catch(() => {});
render();
showView();
