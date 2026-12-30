import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker, { securityHeaders } from '../worker/index.js';
import { needs, flexes, budgets, states, maxLength, trap } from '../src/form.js';
import { statesToCheckWithLegato } from '../src/content.js';

const site = 'https://thechencollection.com';
const person = { name: 'Test Person', email: 'person@example.com' };

// Encodes the answers first, as a browser does. Some versions of Node 24 throw
// an error when a request made straight from FormData is not read to the end.
async function encode(answers) {
  const form = new FormData();
  for (const [field, value] of Object.entries(answers)) for (const each of [value].flat()) form.append(field, each);
  const encoded = new Response(form);
  return { body: await encoded.arrayBuffer(), type: encoded.headers.get('Content-Type') };
}

// Runs the Worker with a fake email binding. No email leaves this machine.
async function submit(answers, { method = 'POST', origin = site, accept = 'application/json', body, headers, error, allowed = true, env } = {}) {
  const sent = [];
  const logs = [];
  const keys = [];
  const form = body ? { body } : await encode(answers);
  const log = console.log;
  console.log = (line) => logs.push(line);
  try {
    const response = await worker.fetch(
      new Request(`${site}/api/request`, {
        method,
        headers: { ...(origin && { Origin: origin }), Accept: accept, 'CF-Connecting-IP': '192.0.2.1', ...(form.type && { 'Content-Type': form.type }), ...headers },
        body: method === 'POST' ? form.body : undefined,
        duplex: 'half',
      }),
      {
        EMAIL: { send: async (email) => { if (error) throw error; sent.push(email); return { messageId: 'fake' }; } },
        LIMIT: { limit: async ({ key }) => { keys.push(key); return { success: allowed }; } },
        ...env,
      },
    );
    return { response, status: response.status, text: await response.text(), sent, logs, keys };
  } finally {
    console.log = log;
  }
}

async function refuses(answers, status, problem, options) {
  const result = await submit(answers, options);
  assert.equal(result.status, status);
  assert.equal(result.sent.length, 0);
  assert.match(result.text, problem);
  return result;
}

const full = {
  need: ['Cruise', 'Flight'], from: 'Boston', where: 'Alaska', start: '2027-07-04', end: '2027-07-11', flex: flexes[1],
  adults: '2', kids: '1', ages: '7', budget: budgets[2], ...person, state: 'Ohio', referrer: 'A friend', notes: 'First line\r\nSecond line',
};

test('a full request is emailed with every answer', async () => {
  const { status, text, sent, keys } = await submit(full);
  assert.equal(status, 200);
  assert.deepEqual(JSON.parse(text), { ok: true });
  assert.equal(sent.length, 1);
  assert.deepEqual(sent[0].from, { name: 'The Chen Collection', email: 'requests@thechencollection.com' });
  assert.equal(sent[0].to, 'kevin@thechencollection.com');
  assert.equal(sent[0].replyTo, person.email);
  assert.equal(sent[0].subject, 'Trip request - Cruise, Flight - Test Person');
  assert.equal(sent[0].text, `THE TRIP
Needs: Cruise, Flight
Leaving from: Boston
Going to: Alaska
First day: Sun, Jul 4, 2027
Last day: Sun, Jul 11, 2027
Can the dates move: Yes, by a few days
Adults: 2
Children: 1
Ages of the children: 7
Budget for everyone: $2,000 to $5,000

ABOUT THEM
Name: Test Person
Email: person@example.com
State: Ohio
Who sent them: A friend

NOTES
First line
Second line`);
  for (const group of ['The trip', 'About them', 'Notes']) assert.ok(sent[0].html.includes(`>${group}</th>`));
  assert.ok(sent[0].html.includes('First line<br>Second line'));
  assert.deepEqual(keys, ['192.0.2.1']);
});

test('blank answers are left out', async () => {
  const { sent } = await submit({ ...person, from: '', kids: '', notes: '  ' });
  assert.equal(sent[0].subject, 'Trip request - Test Person');
  assert.equal(sent[0].text, 'ABOUT THEM\nName: Test Person\nEmail: person@example.com');
  assert.doesNotMatch(sent[0].html, /The trip|Notes/);
});

test('a question gets its own subject', async () => {
  const { sent } = await submit({ ...person, need: 'Question', notes: 'When should I book?' });
  assert.equal(sent[0].subject, 'Question - Test Person');
  assert.doesNotMatch(sent[0].text, /THE TRIP/);
});

test('a question with a service is a trip request, and the email mentions the question', async () => {
  const { sent } = await submit({ ...person, need: ['Question', 'Hotel'] });
  assert.equal(sent[0].subject, 'Trip request - Hotel - Test Person');
  assert.match(sent[0].text, /Needs: Hotel, Question/);
});

test('a preview marks the subject', async () => {
  const { sent } = await submit(person, { env: { PREVIEW: 'true' } });
  assert.equal(sent[0].subject, '[Preview] Trip request - Test Person');
});

test('some states start with a reminder to check with Legato', async () => {
  for (const state of statesToCheckWithLegato) {
    assert.ok(states.includes(state), `${state} is not spelled the way the form spells it`);
    const { sent } = await submit({ ...person, state });
    const line = `Check with Legato before booking: this person lives in ${state}.`;
    assert.ok(sent[0].text.startsWith(line));
    assert.ok(sent[0].html.startsWith(`<p><strong>${line}`));
  }
  const { sent } = await submit({ ...person, state: 'Texas' });
  assert.doesNotMatch(sent[0].text + sent[0].html, /Legato/);
});

test('a blank form is refused', async () => {
  await refuses({}, 400, /name is missing/);
  await refuses({ name: ' \r\n ', email: person.email }, 400, /name is missing/);
  await refuses({ name: person.name }, 400, /email address is missing/);
});

test('a bad email address is refused', async () => {
  for (const email of ['person', 'person@example', 'a b@example.com', 'a@example.com, b@example.com', 'a@example.com\r\nBcc: b@example.com', '"A" <a@example.com>', '@example.com']) {
    await refuses({ ...person, email }, 400, /email address/);
  }
});

test('every field has a length limit', async () => {
  for (const [field, max] of Object.entries(maxLength)) {
    await refuses({ ...person, [field]: 'a'.repeat(max + 1) }, 400, /too long/);
  }
  const { sent } = await submit({ ...person, notes: 'a'.repeat(maxLength.notes) });
  assert.equal(sent.length, 1);
});

test('the longest answers the form allows are accepted', async () => {
  // Browsers count a line break as one character and send it as two.
  const lines = await submit({ ...person, notes: `${'\r\n'.repeat(maxLength.notes - 2)}ab` });
  assert.equal(lines.sent.length, 1);
  // The largest characters take three bytes for each one the browser counts.
  const wide = Object.fromEntries(Object.entries(maxLength).map(([field, max]) => [field, '海'.repeat(max)]));
  const { sent } = await submit({ ...full, ...wide, need: needs, email: `${'a'.repeat(60)}@${'b'.repeat(60)}.com`, state: 'District of Columbia' });
  assert.equal(sent.length, 1);
});

test('a request over 20 KB is refused, even when the size is missing', async () => {
  await refuses({ ...person, notes: 'a'.repeat(21000) }, 413, /too long/);
  let pulls = 0;
  let stopped = false;
  const endless = new ReadableStream({
    pull(controller) {
      pulls += 1;
      if (!stopped) controller.enqueue(new Uint8Array(1024));
    },
    cancel() { stopped = true; },
  });
  await refuses({}, 413, /too long/, { body: endless, headers: { 'Content-Type': 'multipart/form-data; boundary=x' } });
  assert.ok(stopped && pulls < 40, 'the Worker kept reading past the limit');
  await refuses({}, 413, /too long/, { body: 'small', headers: { 'Content-Length': '30000' } });
});

test('line breaks in a name cannot reach the subject', async () => {
  const { sent } = await submit({ ...person, name: 'Test\r\nBcc: other@example.com\u2028Person\u0000' });
  assert.equal(sent[0].subject, 'Trip request - Test Bcc: other@example.com Person');
  assert.doesNotMatch(sent[0].subject + sent[0].replyTo, /[\p{Cc}\u2028\u2029]/u);
});

test('HTML in any answer is shown as text', async () => {
  const { sent } = await submit({ ...full, name: '<b>Test</b>', where: '"><img src=x>', notes: '<script>alert(1)</script> & \'more\'' });
  assert.doesNotMatch(sent[0].html, /<(b|img|script)\b/);
  assert.ok(sent[0].html.includes('&lt;script&gt;alert(1)&lt;/script&gt; &amp; &#39;more&#39;'));
  assert.ok(sent[0].text.includes('<script>alert(1)</script> & \'more\''));
});

test('choices must be on the list', async () => {
  for (const field of ['need', 'flex', 'budget', 'state']) await refuses({ ...person, [field]: 'Something else' }, 400, /not on the list/);
  for (const [field, list] of Object.entries({ need: needs, flex: flexes, budget: budgets, state: states })) {
    for (const choice of list) assert.equal((await submit({ ...person, [field]: choice })).status, 200, choice);
  }
});

test('dates and counts must be real', async () => {
  for (const start of ['2027-02-30', '20270-01-01', 'soon']) await refuses({ ...person, start }, 400, /dates/);
  for (const adults of ['-1', '100', '1.5', 'two']) await refuses({ ...person, adults }, 400, /number of adults/);
  await refuses({ ...person, notes: new File(['x'], 'x.txt') }, 400, /files/);
});

test('the hidden field sends nothing and looks like a success', async () => {
  const caught = await submit({ ...person, [trap]: 'Buy now' });
  const real = await submit(person);
  assert.equal(caught.sent.length, 0);
  assert.equal(caught.status, real.status);
  assert.equal(caught.text, real.text);
  const page = await submit({ ...person, [trap]: 'Buy now' }, { accept: 'text/html' });
  assert.equal(page.response.headers.get('Location'), '/request/sent/');
});

test('only a POST from this site is accepted', async () => {
  for (const method of ['GET', 'PUT', 'DELETE']) {
    const { response } = await refuses({}, 405, /only accepts the form/, { method });
    assert.equal(response.headers.get('Allow'), 'POST');
  }
  for (const origin of [null, 'null', 'https://example.com', 'http://thechencollection.com', `${site}.example.com`]) {
    await refuses(person, 403, /did not come from this website/, { origin });
  }
});

test('the rate limit and unreadable answers are refused', async () => {
  await refuses(person, 429, /Wait a minute/, { allowed: false });
  await refuses({}, 400, /did not arrive/, { body: '{"name":"Test"}', headers: { 'Content-Type': 'application/json' } });
  await refuses({}, 400, /did not arrive/, { body: 'broken', headers: { 'Content-Type': 'multipart/form-data; boundary=x' } });
});

test('a failed email is never reported as sent', async () => {
  const error = Object.assign(new Error(`could not send to ${person.email}`), { code: 'E_SENDER_DOMAIN_NOT_AVAILABLE' });
  const { text, logs } = await refuses(full, 502, /did not go through/, { error });
  assert.equal(JSON.parse(text).ok, false);
  assert.deepEqual(logs, ['{"result":"failed","code":"E_SENDER_DOMAIN_NOT_AVAILABLE"}']);
  await refuses(person, 502, /did not go through/, { env: { EMAIL: undefined } });
});

test('the logs never hold an answer', async () => {
  const results = [
    await submit(full),
    await submit({ ...full, email: 'wrong' }),
    await submit({ ...full, [trap]: 'x' }),
    await submit(full, { error: new TypeError(`${full.name} ${full.where}`) }),
  ];
  assert.deepEqual(results.flatMap((r) => r.logs), ['{"result":"sent"}', '{"result":"refused"}', '{"result":"spam"}', '{"result":"failed","code":"none"}']);
});

test('without JavaScript, the visitor gets a page', async () => {
  const good = await submit(person, { accept: 'text/html' });
  assert.equal(good.status, 303);
  assert.equal(good.response.headers.get('Location'), '/request/sent/');
  const bad = await submit(person, { accept: 'text/html', error: new Error('no') });
  assert.equal(bad.status, 502);
  assert.match(bad.response.headers.get('Content-Type'), /^text\/html/);
  assert.match(bad.text, /<h1>Your request was not sent\.<\/h1>/);
  assert.match(bad.text, /mailto:kevin@thechencollection\.com/);
  assert.doesNotMatch(bad.text, /was sent\.|Test Person/);
});

test('Worker responses carry the same security headers as the pages', async () => {
  const pages = Object.fromEntries(readFileSync(new URL('../public/_headers', import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('  ')).map((l) => l.trim().split(/: (.*)/s)));
  assert.deepEqual(securityHeaders, pages);
  for (const accept of ['application/json', 'text/html']) {
    for (const error of [undefined, new Error('no')]) {
      const { response } = await submit(person, { accept, error });
      for (const [name, value] of Object.entries(pages)) assert.equal(response.headers.get(name), value);
    }
  }
});

test('other addresses go to the static files', async () => {
  const response = await worker.fetch(new Request(`${site}/api/other`), { ASSETS: { fetch: async () => new Response('static', { status: 404 }) } });
  assert.equal(await response.text(), 'static');
});
