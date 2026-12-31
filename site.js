const toggle = document.querySelector('.nav__toggle'), menu = document.getElementById('menu');
const setMenu = (open) => { menu.classList.toggle('is-open', open); toggle.setAttribute('aria-expanded', open); toggle.textContent = open ? 'Close' : 'Menu'; };
toggle.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); toggle.focus(); } });

const form = document.getElementById('request');
if (form) {
  const msg = document.getElementById('msg');
  const say = (text, office) => {
    msg.textContent = text;
    if (office) { const a = document.createElement('a'); a.href = 'tel:' + office.dataset.e164; a.className = 'tel'; a.textContent = office.dataset.tel; msg.append(' ', a); }
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = form.elements.name, phone = form.elements.phone;
    const office = form.querySelector('[name="office"]:checked'), button = form.querySelector('[type="submit"]');
    const badName = !name.value.trim(), badPhone = phone.value.replace(/\D/g, '').length < 10;
    [[name, badName], [phone, badPhone]].forEach(([el, bad]) => { if (bad) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', 'msg'); } else { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); } });
    if (badName) { say('Add your name so the office knows who to ask for.'); name.focus(); return; }
    if (badPhone) { say('That phone number looks short. Include the area code.'); phone.focus(); return; }
    if (form.elements.website.value) return;
    if (!form.dataset.endpoint) { say('Nothing was sent: this form is not connected yet. Call ' + office.value + ' at', office); return; }
    button.disabled = true;
    try {
      const r = await fetch(form.dataset.endpoint, { method: 'POST', body: new FormData(form) });
      if (!r.ok) throw new Error(r.status);
      form.reset(); say('Your request went to the ' + office.value + ' office. To confirm sooner, call', office);
    } catch { say('That did not go through. Call ' + office.value + ' at', office); }
    button.disabled = false;
  });
}
