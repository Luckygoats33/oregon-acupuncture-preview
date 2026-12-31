// The intake form. Everything typed stays in the page: no storage, no requests. It only prints.
const intake = document.getElementById('intake'), note = document.getElementById('intake-msg');
const texts = [...intake.querySelectorAll('.fill > input, .fill > textarea')];
let unsaved = false;

// Each answer is copied beside its box, so long answers wrap on paper instead of being cut off.
const mirror = (el) => { el.parentElement.dataset.value = el.value; };
const mirrorAll = () => texts.forEach(mirror);
intake.classList.add('is-mirrored'); mirrorAll();
intake.addEventListener('input', (e) => { unsaved = true; note.textContent = ''; if (texts.includes(e.target)) mirror(e.target); });
addEventListener('pageshow', mirrorAll);
addEventListener('beforeprint', mirrorAll);
addEventListener('afterprint', () => { unsaved = false; });
addEventListener('beforeunload', (e) => { if (unsaved) e.preventDefault(); });

// A second tap on a chosen answer takes it back.
let held = null;
const radioOf = (e) => e.target.closest?.('.tick')?.querySelector('input[type="radio"]');
intake.addEventListener('pointerdown', (e) => { const r = radioOf(e); held = r && r.checked ? r : null; });
intake.addEventListener('click', (e) => { if (e.target.type === 'radio' && e.target === held) { e.target.checked = false; held = null; unsaved = true; } });

intake.addEventListener('submit', (e) => e.preventDefault());
document.querySelectorAll('[data-print]').forEach((b) => b.addEventListener('click', () => print()));
document.getElementById('clear').addEventListener('click', () => {
  if (!confirm('Clear every answer on this form?')) return;
  intake.reset(); mirrorAll(); unsaved = false;
  note.textContent = 'The form is empty.';
});
