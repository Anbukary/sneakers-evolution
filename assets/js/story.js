// Сторінки «Історія» та «Культура»: навігація за розділами й пошук у словнику.
(() => {
  'use strict';
  const jumps = [...document.querySelectorAll('[data-jump]')];
  jumps.forEach(b => b.addEventListener('click', () => document.getElementById(b.dataset.jump)?.scrollIntoView({ block: 'start' })));

  const bar = document.querySelector('.st-eras');
  if (bar) {
    const eras = [...document.querySelectorAll('.st-era')];
    let current = '', queued = false;
    const update = () => {
      queued = false;
      const line = bar.getBoundingClientRect().bottom + 60;
      const era = eras.filter(e => e.getBoundingClientRect().top <= line).pop() || eras[0];
      if (era.id === current) return;
      current = era.id;
      jumps.forEach(b => {
        const on = b.dataset.jump === current;
        if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
        if (on) bar.scrollTo({ left: b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
      });
    };
    window.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  const search = document.getElementById('slangSearch');
  if (search) {
    const rows = [...document.querySelectorAll('#slangList > div')], empty = document.getElementById('slangEmpty');
    search.addEventListener('input', () => {
      const q = search.value.trim().toLowerCase();
      let shown = 0;
      rows.forEach(r => { r.hidden = !r.textContent.toLowerCase().includes(q); if (!r.hidden) shown++; });
      empty.hidden = shown > 0;
    });
  }
})();
