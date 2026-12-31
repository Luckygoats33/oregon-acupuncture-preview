// Nothing here is sent or stored. The answers are copied into the printed sheet, in this browser only.
const intake = document.getElementById('intake'), imsg = document.getElementById('imsg');
const live = (el) => { const o = el.closest('.more') && el.closest('.opt'); return !o || [...o.querySelectorAll('input:checked')].some((c) => c.value !== 'No'); };
const fill = () => {
  document.querySelectorAll('.sheet [data-v]').forEach((u) => { const el = u.dataset.v && intake.elements[u.dataset.v]; u.textContent = el && live(el) ? el.value.trim() : ''; });
  document.querySelectorAll('.sheet [data-c]').forEach((s) => s.classList.toggle('on', !!intake.querySelector(`[name="${s.dataset.c}"][value="${s.dataset.o}"]:checked`)));
};
window.addEventListener('beforeprint', fill);
const flag = (el, bad) => { if (bad) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', 'imsg'); } else { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); } };
intake.addEventListener('submit', (e) => {
  e.preventDefault();
  const missing = [...intake.querySelectorAll('[required]')].filter((el) => { const bad = !el.value.trim(); flag(el, bad); return bad; });
  if (missing.length) {
    const names = missing.map((el) => el.labels[0].textContent.replace(' (required)', '').toLowerCase());
    imsg.textContent = 'Still needed: ' + names.join(', ') + '.'; missing[0].focus(); return;
  }
  imsg.textContent = ''; fill(); window.print();
});
intake.addEventListener('input', (e) => { if (e.target.value.trim()) flag(e.target, false); });
intake.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input')) e.preventDefault(); });
document.getElementById('wipe').addEventListener('click', () => {
  if (!window.confirm('Clear everything you typed?')) return;
  intake.reset(); intake.querySelectorAll('[aria-invalid]').forEach((el) => flag(el, false)); fill(); imsg.textContent = 'The form is empty.';
});
