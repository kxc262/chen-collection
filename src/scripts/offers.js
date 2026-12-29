// Removes offers whose last booking day has passed, using the visitor's date.
const section = document.getElementById('offers');
if (section) {
  const now = new Date();
  const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  for (const offer of section.querySelectorAll('[data-ends]')) if (offer.dataset.ends < today) offer.remove();
  if (!section.querySelector('.offers li')) section.remove();
}
