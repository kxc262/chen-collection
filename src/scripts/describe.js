// Turns the picked services into a sentence: "I need a cruise and flights."
export function describe(form) {
  const picked = [...form.querySelectorAll('input[name="need"]:checked')];
  const needs = picked.map((box) => box.dataset.phrase).filter(Boolean);
  const asks = picked.some((box) => box.value === 'Question');
  if (!needs.length) return asks ? 'I have a question.' : 'I am not sure yet. Help me figure it out.';
  const list = needs.length < 3 ? needs.join(' and ') : `${needs.slice(0, -1).join(', ')}, and ${needs.at(-1)}`;
  return `I need ${list}${asks ? ', and I have a question' : ''}.`;
}
