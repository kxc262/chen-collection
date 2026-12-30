// Checks the answers from the Request form. Returns `answers` when they can be
// emailed, or `problem` with a sentence for the visitor.
import { needs, flexes, budgets, states, maxLength, maxPeople } from '../src/form.js';

// The same rule browsers use for email fields, plus a dot in the domain.
const emailRule = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

// Line breaks here could add a second subject or address to the email.
const oneLine = (text) => text.replace(/[\s\p{Cc}]+/gu, ' ').trim();
const manyLines = (text) => text.replace(/[^\P{Cc}\n\t]/gu, '').trim();

function isDate(text) {
  if (!/^\d{4}-\d\d-\d\d$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

const isCount = (text) => /^\d+$/.test(text) && Number(text) <= maxPeople;

export function readAnswers(form) {
  if ([...form.values()].some((value) => typeof value !== 'string')) return { problem: 'This form does not accept files.' };

  const picked = form.getAll('need');
  const answers = { needs: needs.filter((need) => picked.includes(need)) };
  for (const field of ['from', 'where', 'start', 'end', 'flex', 'adults', 'kids', 'ages', 'budget', 'name', 'email', 'state', 'referrer']) {
    answers[field] = oneLine(form.get(field) ?? '');
  }
  answers.notes = manyLines(form.get('notes') ?? '');

  const { name, email, start, end, adults, kids, flex, budget, state } = answers;
  if (Object.entries(maxLength).some(([field, max]) => answers[field].length > max)) return { problem: 'One of your answers is too long.' };
  if (!name) return { problem: 'Your name is missing.' };
  if (!emailRule.test(email)) return { problem: 'Your email address is missing or has a mistake.' };
  if ([start, end].some((date) => date && !isDate(date))) return { problem: 'One of your dates has a mistake.' };
  if ([adults, kids].some((count) => count && !isCount(count))) return { problem: `The number of adults or children is not between 0 and ${maxPeople}.` };
  const listed = picked.every((need) => needs.includes(need))
    && (!flex || flexes.includes(flex))
    && (!budget || budgets.includes(budget))
    && (!state || states.includes(state));
  if (!listed) return { problem: 'One of your choices is not on the list.' };

  return { answers };
}
