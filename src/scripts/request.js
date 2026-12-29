const form = document.getElementById('request');
const sentence = document.getElementById('sentence');

function describe() {
  const picked = [...form.querySelectorAll('input[name="need"]:checked')];
  const needs = picked.map((box) => box.dataset.phrase);
  if (!needs.length) return 'I am not sure yet. Help me figure it out.';
  if (needs.length < 3) return `I need ${needs.join(' and ')}.`;
  return `I need ${needs.slice(0, -1).join(', ')}, and ${needs.at(-1)}.`;
}

// Setting the same text again could make a screen reader repeat it.
function update() {
  const text = describe();
  if (sentence.textContent !== text) sentence.textContent = text;
}

form.addEventListener('change', update);
// The browser can restore earlier picks after a reload or the back button.
window.addEventListener('pageshow', update);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const answer = (field) => form.elements[field].value.trim() || '(blank)';
  const subject = `Trip request from ${answer('name')}`;
  const body = [
    describe(),
    '',
    `Going to: ${answer('where')}`,
    `Dates or month: ${answer('when')}`,
    `Number of people: ${answer('people')}`,
    `Budget: ${answer('budget')}`,
    `State I live in: ${answer('state')}`,
    `Who sent me: ${answer('referrer')}`,
    `Name: ${answer('name')}`,
    `Email: ${answer('email')}`,
  ].join('\r\n');
  location.href = `${form.getAttribute('action')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});
