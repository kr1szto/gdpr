export const machineFormat = 'Prosím o poskytnutie štruktúrovaných údajov v strojovo čitateľnom formáte, prednostne CSV pri tabuľkových údajoch alebo JSON pri zložitejších údajoch. Dokumenty a prílohy prosím poskytnite v pôvodnom elektronickom formáte, ak je dostupný. Ak štruktúrovaný export neviete poskytnúť, prosím o kópiu v bežne používanom elektronickom formáte.';

export function makeDraft(contact, template, details, specific = {}) {
  const fields = { a: specific.a?.trim(), b: specific.b?.trim() };
  const replacements = {
    correct: [fields.a, fields.b, ''],
    erase: [fields.a, fields.b],
    restrict: [fields.a, fields.b],
    recipients: [fields.a, fields.b],
    marketing: [specific.identifier || details.reply],
    object: [fields.a, 'oprávneného záujmu, verejného záujmu alebo výkonu verejnej moci', fields.b],
    automated: [fields.a, fields.b, specific.statement?.trim() ?? ''],
    consent: [fields.a, fields.b]
  };
  let index = 0;
  let text = template.body.replace(/^\[(?:Voliteľné|Voliteľne).+\]\s*$/gm, '')
    .replace(/^\*Tento text môžete.+\*\s*$/gm, '')
    .replace(/\s*\[Ak je to potrebné:[^\]]+\]/g, '')
    .replace(/\[([^\]]+)\]/g, (_, placeholder) => {
      if (template.id === 'portability') {
        return placeholder.startsWith('služba') ? specific.identifier || 'mojím účtom alebo službou' : 'súhlasu alebo zmluvy';
      }
      return replacements[template.id]?.[index++] ?? '[doplňte]';
    }).trim();
  if (template.id === 'consent' && !fields.b) text = text.replace(' Tento súhlas som udelil [doplňte].', '');
  if (template.id === 'automated' && !specific.statement?.trim()) {
    text = text.replace(' Moje stanovisko je .', '');
  }
  if (template.id === 'access') text += '\n\n' + machineFormat;
  if (template.id === 'portability') text += '\n\nAk sú súčasťou prenosných údajov dokumenty alebo prílohy, prosím o ich pôvodný elektronický formát, ak je dostupný.';
  const identification = specific.identifier?.trim() ? '\nIdentifikátor účtu alebo služby: ' + specific.identifier.trim() : '';
  return {
    subject: template.subject,
    body: 'Dobrý deň,\n\n' + (contact ? 'ako dotknutá osoba adresujem túto žiadosť prevádzkovateľovi ' + contact.controller.replace(/\.$/, '') + '. ' : '') + 'Moje meno je ' + details.name.trim() +
      '.' + identification + '\n\n' + text +
      '\n\nOdpoveď prosím pošlite na ' + details.reply.trim() +
      '. Ak údaje sprístupňujete cez zabezpečený kanál, pošlite mi na túto adresu postup na ich prevzatie.' +
      '\n\nS pozdravom\n' + details.name.trim(),
  };
}

const sharedRights = new Set(['access', 'portability', 'marketing']);
const separateContacts = new Set(['mBank', 'Allianz – Slovenská poisťovňa', 'Východoslovenská distribučná', 'Tesco', 'Decathlon', 'Muziker']);

export function validBccName(name) {
  return typeof name === 'string' && name.trim().length <= 120 && /^[\p{L}\p{M}][\p{L}\p{M} .’'\-]*$/u.test(name.trim());
}

export function bccEligible(contact, type) {
  return sharedRights.has(type) && Boolean(contact?.email) && contact.route !== 'official' && !separateContacts.has(contact.name);
}

export function duplicateMailboxes(contacts) {
  const counts = new Map();
  for (const contact of contacts) {
    const email = contact.email?.toLowerCase();
    if (email) counts.set(email, (counts.get(email) ?? 0) + 1);
  }
  return new Set([...counts].filter(([, count]) => count > 1).map(([email]) => email));
}

export function bccGroup(contacts, type, hasPersonalDetails = () => false, shared = duplicateMailboxes(contacts)) {
  const eligible = contacts.filter(contact => bccEligible(contact, type)
    && !shared.has(contact.email.toLowerCase()) && !hasPersonalDetails(contact));
  return eligible.length >= 2 ? eligible : [];
}

export function bccMailto(reply, recipients, draft) {
  const address = value => encodeURIComponent(value).replace('%40', '@');
  return 'mailto:' + address(reply) + '?bcc=' + recipients.map(address).join(',')
    + '&subject=' + encodeURIComponent(draft.subject)
    + '&body=' + encodeURIComponent(draft.body.replace(/\r?\n/g, '\r\n'));
}
