// Receives the Request form and emails it to Kevin. Every other page is a
// static file from dist/. Nothing is stored, and the logs never hold an answer.
import { name as siteName, email as kevin } from '../src/site.js';
import { trap } from '../src/form.js';
import { readAnswers } from './answers.js';
import { writeEmail } from './email.js';

const maxBytes = 20 * 1024;

// public/_headers covers the static pages only. A test keeps the two the same.
export const securityHeaders = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/request') return env.ASSETS.fetch(request);

    let outcome;
    try {
      outcome = await handle(request, env);
    } catch (error) {
      // The error message can quote the email, so only the code is safe to log.
      outcome = { status: 502, result: 'failed', code: error?.code ?? 'none', problem: 'The email did not go through.' };
    }
    const { status = 200, result, code, problem, headers } = outcome;
    console.log(JSON.stringify({ result, code }));
    return reply(request, status, problem, headers);
  },
};

async function handle(request, env) {
  if (request.method !== 'POST') return { status: 405, result: 'wrong method', problem: 'This address only accepts the form.', headers: { Allow: 'POST' } };
  if (request.headers.get('Origin') !== new URL(request.url).origin) return { status: 403, result: 'wrong site', problem: 'The form did not come from this website.' };

  const { success } = await env.LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'none' });
  if (!success) return { status: 429, result: 'too many', problem: 'Too many requests came from your connection. Wait a minute before you try again.' };

  const body = await readBody(request);
  if (!body) return { status: 413, result: 'too large', problem: 'Your request is too long.' };

  let form;
  try {
    form = await new Response(body, { headers: { 'Content-Type': request.headers.get('Content-Type') ?? '' } }).formData();
  } catch {
    return { status: 400, result: 'not a form', problem: 'The answers did not arrive in one piece.' };
  }

  // Looks like a success, so a spam program does not try again.
  if (form.get(trap)) return { result: 'spam' };

  const { answers, problem } = readAnswers(form);
  if (problem) return { status: 400, result: 'refused', problem };

  await env.EMAIL.send({
    from: { name: siteName, email: 'requests@thechencollection.com' },
    to: kevin,
    replyTo: answers.email,
    ...writeEmail(answers, { preview: Boolean(env.PREVIEW) }),
  });
  return { result: 'sent' };
}

// Stops reading at the limit, since a sender can leave out or fake the size.
async function readBody(request) {
  if (Number(request.headers.get('Content-Length')) > maxBytes) return null;
  const chunks = [];
  let size = 0;
  for await (const chunk of request.body ?? []) {
    size += chunk.byteLength;
    if (size > maxBytes) return null;
    chunks.push(chunk);
  }
  return new Blob(chunks);
}

// The script on the page asks for JSON. Without it, the browser shows a page.
function reply(request, status, problem, extra) {
  const headers = { ...securityHeaders, 'Cache-Control': 'no-store', ...extra };
  if (request.headers.get('Accept') === 'application/json') return Response.json({ ok: !problem, problem }, { status, headers });
  if (!problem) return new Response(null, { status: 303, headers: { ...headers, Location: '/request/sent/' } });
  return new Response(failurePage(problem), { status, headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8' } });
}

const failurePage = (problem) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Your request was not sent - ${siteName}</title>
</head>
<body>
<h1>Your request was not sent.</h1>
<p>${problem}</p>
<p>Go back to the form to try again, or write to <!--email_off--><a href="mailto:${kevin}">${kevin}</a><!--/email_off-->.</p>
<p><a href="/request/">Open a new form</a></p>
</body>
</html>
`;
