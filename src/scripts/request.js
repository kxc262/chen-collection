import { describe } from './describe.js';
const form = document.getElementById('request');
const sentence = document.getElementById('sentence');
const trip = document.getElementById('trip');
const ages = document.getElementById('ages');
const { start, end, kids } = form.elements;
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
  // Setting `min` again would clear a date that someone is still typing.
  if (end.min !== start.value) end.min = start.value;
}

// The homepage passes its picks in the address, such as /request/?need=Cruise.
const wanted = new URLSearchParams(location.search).getAll('need');
for (const box of boxes) if (wanted.includes(box.value)) box.checked = true;

form.addEventListener('input', update);
// The browser can restore earlier answers after a reload or the back button.
window.addEventListener('pageshow', update);
update();

const day = (value) => value && new Date(`${value}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const answer = (field) => form.elements[field].value.trim();
  const line = (label, value) => value && `${label}: ${value}`;
  const group = (title, lines) => {
    const filled = lines.filter(Boolean);
    return filled.length ? [title, ...filled, ''] : [];
  };
  const body = [
    describe(form),
    '',
    ...(trip.hidden ? [] : group('THE TRIP', [
      line('Leaving from', answer('from')),
      line('Going to', answer('where')),
      line('First day', day(answer('start'))),
      line('Last day', day(answer('end'))),
      line('Can dates move', answer('flex')),
      line('Adults', answer('adults')),
      line('Children', answer('kids')),
      !ages.hidden && line('Ages', answer('ages')),
      line('Budget', answer('budget')),
    ])),
    ...group('ABOUT ME', [
      line('Name', answer('name')),
      line('Email', answer('email')),
      line('State', answer('state')),
      line('Who sent me', answer('referrer')),
    ]),
    ...group('NOTES', [answer('notes')]),
  ].join('\r\n');
  const subject = `${trip.hidden ? 'Question' : 'Trip request'} from ${answer('name')}`;
  location.href = `${form.getAttribute('action')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});
