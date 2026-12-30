import { describe } from './describe.js';
const form = document.getElementById('request');
const sentence = document.getElementById('sentence');
const trip = document.getElementById('trip');
const ages = document.getElementById('ages');
const { start, end, kids } = form.elements;
let sending = false;
const problem = document.getElementById('problem');
const button = form.querySelector('button');
const buttonText = button.textContent;
const boxes = [...form.querySelectorAll('input[name="need"]')];

function update() {
  const text = describe(form);
  // Setting the same text again could make a screen reader repeat it.
  if (sentence.textContent !== text) sentence.textContent = text;
  const picked = boxes.filter((box) => box.checked);
  trip.hidden = picked.length === 1 && picked[0].value === 'Question';
  // Otherwise a mistake in the hidden section would block Send without a message.
  trip.disabled = trip.hidden;
  ages.hidden = !(Number(kids.value) > 0);
  // A hidden answer is not sent.
  form.elements.ages.disabled = ages.hidden;
  // Setting `min` again would clear a date that someone is still typing.
  if (end.min !== start.value) end.min = start.value;
}

function setSending(value) {
  sending = value;
  button.textContent = value ? 'Sending' : buttonText;
}

// The homepage passes its picks in the address, such as /request/?need=Cruise.
const wanted = new URLSearchParams(location.search).getAll('need');
for (const box of boxes) if (wanted.includes(box.value)) box.checked = true;

form.addEventListener('input', update);
// The browser can restore earlier answers after a reload or the back button.
window.addEventListener('pageshow', () => {
  update();
  setSending(false);
});
update();

// The page stays put until the email is accepted, so a failure loses no answers.
// Without this script, the browser sends the same form to the same address.
async function send() {
  try {
    const response = await fetch(form.action, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new FormData(form),
      signal: AbortSignal.timeout?.(30000),
    });
    const { ok, problem } = await response.json();
    return ok === true ? null : `Your request was not sent. ${problem ?? ''}`;
  } catch {
    return 'I could not confirm that your request was sent.';
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (sending) return;
  setSending(true);
  problem.hidden = true;
  const message = await send();
  if (!message) return location.assign('/request/sent/');
  problem.firstElementChild.textContent = message;
  problem.hidden = false;
  setSending(false);
});
