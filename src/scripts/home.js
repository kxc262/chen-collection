import { describe } from './describe.js';
const form = document.getElementById('start');
const sentence = document.getElementById('sentence');

// Setting the same text again could make a screen reader repeat it.
function update() {
  const text = describe(form);
  if (sentence.textContent !== text) sentence.textContent = text;
}

form.addEventListener('change', update);
// The browser can restore earlier picks after a reload or the back button.
window.addEventListener('pageshow', update);
