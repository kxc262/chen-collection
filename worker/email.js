// Writes the email Kevin gets from the checked answers.
import { statesToCheckWithLegato } from '../src/content.js';
import { question } from '../src/form.js';

const day = (date) => date && new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

const escapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = (text) => text.replace(/[&<>"']/g, (character) => escapes[character]);

export function writeEmail(a, { preview = false } = {}) {
  const services = a.needs.filter((need) => need !== question);
  const questionOnly = a.needs.length > 0 && services.length === 0;

  const subject = [questionOnly ? 'Question' : 'Trip request', services.join(', '), a.name].filter(Boolean).join(' - ');
  const warning = statesToCheckWithLegato.includes(a.state) && `Check with Legato before booking: this person lives in ${a.state}.`;

  const groups = [
    ['The trip', [
      ['Needs', questionOnly ? '' : a.needs.join(', ')],
      ['Leaving from', a.from],
      ['Going to', a.where],
      ['First day', day(a.start)],
      ['Last day', day(a.end)],
      ['Can the dates move?', a.flex],
      ['Adults', a.adults],
      ['Children', a.kids],
      ['Ages of the children', a.ages],
      ['Budget for everyone', a.budget],
    ]],
    ['About them', [
      ['Name', a.name],
      ['Email', a.email],
      ['State', a.state],
      ['Who sent them', a.referrer],
    ]],
    ['Notes', [['', a.notes]]],
  ]
    .map(([title, rows]) => [title, rows.filter(([, answer]) => answer)])
    .filter(([, rows]) => rows.length);

  const text = [
    ...(warning ? [warning, ''] : []),
    ...groups.flatMap(([title, rows]) => [
      title.toUpperCase(),
      ...rows.map(([label, answer]) => (label ? label.replace(/\??$/, ': ') : '') + answer),
      '',
    ]),
  ].join('\n').trimEnd();

  const cell = (tag, content, attributes = '') => `<${tag} align="left" valign="top"${attributes}>${content}</${tag}>`;
  const row = ([label, answer]) => {
    const content = escape(answer).replaceAll('\n', '<br>');
    return `<tr>${label ? cell('td', escape(label)) + cell('td', content) : cell('td', content, ' colspan="2"')}</tr>`;
  };
  const html = [
    warning && `<p><strong>${escape(warning)}</strong></p>`,
    '<table cellpadding="6">',
    ...groups.flatMap(([title, rows]) => [`<tr>${cell('th', title, ' colspan="2"')}</tr>`, ...rows.map(row)]),
    '</table>',
  ].filter(Boolean).join('\n');

  return { subject: (preview ? '[Preview] ' : '') + subject, text, html };
}
