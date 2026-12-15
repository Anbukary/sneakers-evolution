
(() => {
  'use strict';
  const THEME_KEY = 'se-theme';
  const FAV_KEY = 'se-favorites';
  const pages = [
    ['index.html','Головна'], ['history.html','Історія'], ['brands.html','Бренди'],
    ['sneakers.html','Моделі'], ['culture.html','Культура'],
    ['releases.html','Новини та релізи'], ['gallery.html','Галерея'],
    ['account.html','Кабінет']
  ];
  const current = location.pathname.split('/').pop() || 'index.html';
  const readFavorites = () => {
    try { return JSON.parse(localStorage.getItem(FAV_KEY) || '[]'); }
    catch { return []; }
  };
  const saveFavorites = list => { localStorage.setItem(FAV_KEY, JSON.stringify(list)); localStorage.setItem('se-favorites-ts', String(Date.now())); };
  const notify = text => {
    let el = document.querySelector('.se-site-notice');
    if (!el) { el = document.createElement('div'); el.className='se-site-notice'; el.setAttribute('role','status'); document.body.appendChild(el); }
    el.textContent = text;
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.remove(), 2600);
  };
  const applyTheme = () => {
    const dark = localStorage.getItem(THEME_KEY) === 'dark';
    document.body.classList.toggle('se-dark', dark);
    document.body.classList.toggle('dark-theme', dark);
  };
  applyTheme();

  // Hide the preloader as soon as the page is usable, without waiting for fonts and every image.
  setTimeout(() => document.querySelector('.preloader')?.classList.add('hide'), 200);

  // A consistent, keyboard-accessible set of global tools on every page.
  const tools = document.createElement('div');
  tools.className = 'se-global-tools';
  tools.innerHTML = '<button type="button" id="se-theme-toggle" aria-label="Перемкнути світлу або темну тему">🌓 Тема</button>' +
    '<button type="button" id="se-favorites-link" aria-label="Відкрити збережені моделі">♥ Обране <span id="se-fav-count">0</span></button>';
  document.body.appendChild(tools);
  document.getElementById('se-theme-toggle').addEventListener('click', () => {
    localStorage.setItem(THEME_KEY, document.body.classList.contains('se-dark') ? 'light' : 'dark');
    applyTheme();
  });
  const updateCount = () => { const el=document.getElementById('se-fav-count'); if(el) el.textContent=readFavorites().length; };
  updateCount();
  document.getElementById('se-favorites-link').addEventListener('click', () => {
    const favorites = readFavorites();
    if (!favorites.length) return notify('Список обраного поки порожній. Натисни «♡ Зберегти» біля моделі.');
    if (current === 'account.html') { document.getElementById('ptab-favs')?.click(); return; }
    location.href = './account.html#favorites';
  });

  // Signed-in user: show avatar + name instead of the plain "Кабінет" link (data written by the account page).
  const renderSession = () => {
    let s = null;
    try { s = JSON.parse(localStorage.getItem('se-session') || 'null'); } catch {}
    document.querySelectorAll('header nav a').forEach(a => {
      if ((a.getAttribute('href') || '').split('/').pop() !== 'account.html') return;
      a.classList.toggle('se-account-link', !!s);
      a.replaceChildren();
      if (s && s.avatar) {
        const img = document.createElement('img'); img.src = s.avatar; img.alt = ''; img.className = 'se-nav-avatar';
        const name = document.createElement('span'); name.textContent = (s.name || 'Кабінет').split(' ')[0];
        a.append(img, name); a.title = 'Особистий кабінет';
      } else a.textContent = 'Кабінет';
    });
  };
  renderSession();
  window.addEventListener('se-session', renderSession);
  window.addEventListener('storage', e => { if (e.key === 'se-session') renderSession(); if (e.key === FAV_KEY) updateCount(); });

  // Compact header after scrolling.
  const header = document.querySelector('header');
  const onScroll = () => header && header.classList.toggle('se-scrolled', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // Mark current page in the navigation and make all sections share one navigation model.
  document.querySelectorAll('header nav a[href]').forEach(a => {
    const target = a.getAttribute('href').split('#')[0].split('/').pop();
    if (target === current) a.setAttribute('aria-current','page');
  });

  // Shared favorites: sneaker cards can be saved from any page and remain saved between pages.
  document.querySelectorAll('.sneaker-card').forEach((card, index) => {
    if (card.querySelector('.se-fav')) return;
    const title = card.querySelector('.sneaker-name, h3, h2')?.textContent?.trim() || `Модель ${index+1}`;
    const year = card.querySelector('.sneaker-year')?.textContent?.trim() || '';
    const key = `${title}|${year}`;
    const btn = document.createElement('button');
    btn.type='button'; btn.className='se-fav';
    const refresh = () => {
      const saved = readFavorites().some(x => x.key === key);
      btn.setAttribute('aria-pressed', String(saved));
      btn.textContent = saved ? '♥ Збережено' : '♡ Зберегти';
    };
    btn.addEventListener('click', event => {
      event.stopPropagation();
      let list=readFavorites();
      if (list.some(x=>x.key===key)) { list=list.filter(x=>x.key!==key); notify('Модель видалено з обраного.'); }
      else { list.push({key,name:title,year,page:current}); notify('Модель додано до обраного.'); }
      saveFavorites(list); refresh(); updateCount();
    });
    card.appendChild(btn); refresh();
  });

  // Add account access to pages that have a minimal header or no account shortcut.
  const nav = document.querySelector('header nav');
  if (nav && ![...nav.querySelectorAll('a')].some(a => a.href.endsWith('account.html'))) {
    const link=document.createElement('a'); link.href='account.html'; link.textContent='Кабінет';
    link.style.marginLeft='12px'; nav.appendChild(link);
  }

  // Keep internal navigation links working when a page is served from a nested URL.
  document.querySelectorAll('a[href]').forEach(a => {
    const href=a.getAttribute('href');
    if (!href || href.startsWith('#') || /^(https?:|mailto:|tel:|javascript:)/i.test(href)) return;
    const [path, hash=''] = href.split('#');
    if (pages.some(([p]) => p===path)) a.href = './' + path + (hash ? '#'+hash : '');
  });
})();
