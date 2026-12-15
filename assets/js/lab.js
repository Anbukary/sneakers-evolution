// «Снікер-лаб»: вкладки, підбір пари з каталогу та конструктор власної пари.
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[<&>"]/g, c => ({ '<': '&lt;', '&': '&amp;', '>': '&gt;', '"': '&quot;' }[c]));
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const pick = a => a[Math.floor(Math.random() * a.length)];

  /* ---------- вкладки ---------- */
  const tabs = $$('.lab-tabs [role="tab"]');
  if (!tabs.length) return;
  function openTab(id, focus) {
    if (!tabs.some(t => t.dataset.tab === id)) id = 'match';
    tabs.forEach(t => {
      const on = t.dataset.tab === id;
      t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
      document.getElementById('lab-' + t.dataset.tab).hidden = !on;
      if (on && focus) t.focus();
    });
    history.replaceState(null, '', '#' + id);
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => openTab(t.dataset.tab));
    t.addEventListener('keydown', e => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (step) { e.preventDefault(); openTab(tabs[(i + step + tabs.length) % tabs.length].dataset.tab, true); }
    });
  });
  openTab(location.hash.slice(1));
  window.addEventListener('hashchange', () => openTab(location.hash.slice(1)));

  /* ---------- підбір пари ---------- */
  const QUESTIONS = [
    { title: 'Де носитимеш найчастіше?', options: [
      ['city', 'Щодня в місті'], ['walk', 'Багато ходитиму'], ['smart', 'Офіс, побачення, кафе'], ['show', 'На події та для колекції']] },
    { title: 'Який характер тобі ближчий?', options: [
      ['clean', 'Чистий і простий'], ['retro', 'Ретро зі старих стадіонів'], ['street', 'Вулиця й хіп-хоп'], ['tech', 'Видно, що всередині технології']] },
    { title: 'Яка форма подобається?', options: [
      ['slim', 'Низька й тонка'], ['classic', 'Класична, середня підошва'], ['chunky', 'Масивна та м’яка'], ['high', 'Висока, до щиколотки']] },
    { title: 'Чия історія цікавіша?', options: [
      ['ball', 'Баскетбол'], ['run', 'Біг'], ['court', 'Футбол, теніс, зал'], ['music', 'Музика й кіно']] },
    { title: 'Що головне в парі?', options: [
      ['comfort', 'Комфорт'], ['match', 'Пасує до всього'], ['icon', 'Її впізнають усі'], ['rare', 'Її мало хто носить']] }
  ];
  const TRAITS = {
    'Air Jordan 1': 'city show street high ball icon', 'Chuck Taylor All Star': 'city clean retro high ball music match icon',
    'Nike Air Max 1': 'city walk tech retro classic run icon comfort', 'Adidas Superstar': 'city street classic ball music match icon',
    'Puma Suede': 'city smart street retro slim classic ball music rare', 'Nike Air Force 1': 'city street clean classic ball music match icon',
    'New Balance 991': 'walk smart tech chunky run comfort rare', 'New Balance 992': 'walk city tech chunky run comfort',
    'New Balance 993': 'walk tech chunky run comfort rare', 'New Balance 990v3': 'walk show tech street chunky run comfort rare',
    'New Balance 990v4': 'walk city tech chunky run comfort match', 'New Balance 990v5': 'walk city tech chunky run comfort',
    'Adidas Italia': 'smart show retro clean slim court rare', 'Adidas SL 72': 'city show retro slim run rare',
    'Adidas Handball Spezial': 'city smart retro slim court music', 'Adidas Samba': 'city smart retro slim court match icon',
    'Adidas Gazelle': 'city smart retro slim court music match', 'Adidas Stan Smith': 'smart city clean slim court match icon',
    'Nike Cortez': 'city retro slim run music icon', 'Nike Dunk': 'city show street classic ball',
    'Nike Air Max 90': 'walk city street tech chunky classic run comfort icon'
  };
  const LABEL = { city: 'для міста щодня', walk: 'для довгих прогулянок', smart: 'до охайного образу', show: 'для подій і колекції', clean: 'простий дизайн', retro: 'ретрохарактер', street: 'вулична історія', tech: 'технологічний вигляд', slim: 'тонка низька форма', classic: 'класична форма', chunky: 'масивна м’яка підошва', high: 'високий силует', ball: 'коріння в баскетболі', run: 'бігова історія', court: 'історія із зали чи корту', music: 'зв’язок із музикою та кіно', comfort: 'комфорт', match: 'пасує до всього', icon: 'упізнають усі', rare: 'трапляється нечасто' };
  const pool = (window.SE_POOL || []).filter(m => TRAITS[m.name]);
  const mRoot = $('#matchRoot');
  let step = 0, answers = [];

  function renderQuestion() {
    const q = QUESTIONS[step];
    mRoot.innerHTML = `<div class="qz-top"><span>Крок ${step + 1} з ${QUESTIONS.length}</span>${step ? '<button type="button" class="lab-link" data-back>Назад</button>' : ''}</div>
      <div class="qz-bar" aria-hidden="true"><i style="width:${step / QUESTIONS.length * 100}%"></i></div>
      <h2 tabindex="-1">${q.title}</h2>
      <div class="lab-answers">${q.options.map(([v, t]) => `<button type="button" data-v="${v}"${answers[step] === v ? ' aria-pressed="true"' : ''}>${t}</button>`).join('')}</div>`;
    $$('[data-v]', mRoot).forEach(b => b.addEventListener('click', () => {
      answers[step] = b.dataset.v; step++;
      if (step < QUESTIONS.length) renderQuestion(); else renderMatch();
      $('h2', mRoot).focus({ preventScroll: true });
    }));
    $('[data-back]', mRoot)?.addEventListener('click', () => { step--; renderQuestion(); $('h2', mRoot).focus({ preventScroll: true }); });
  }

  const hits = m => answers.filter(a => TRAITS[m.name].split(' ').includes(a));
  // Форма (3-тє питання) важить найбільше: саме її людина бачить одразу.
  const points = m => hits(m).reduce((s, a) => s + (a === answers[2] ? 1.6 : 1), 0);

  function favButton(m) {
    const key = `${m.name}|${m.year}`, b = document.createElement('button');
    b.type = 'button'; b.className = 'se-fav lab-fav';
    const draw = () => { const on = read('se-favorites', []).some(x => x.key === key); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? '♥ Збережено' : '♡ Зберегти'; };
    b.addEventListener('click', () => {
      let list = read('se-favorites', []);
      list = list.some(x => x.key === key) ? list.filter(x => x.key !== key) : [...list, { key, name: m.name, year: m.year, page: 'sneakers.html' }];
      write('se-favorites', list); localStorage.setItem('se-favorites-ts', String(Date.now()));
      const c = $('#se-fav-count'); if (c) c.textContent = list.length;
      draw();
    });
    draw(); return b;
  }

  function renderMatch() {
    const top = pool.map(m => ({ m, p: points(m), r: Math.random() })).sort((a, b) => b.p - a.p || a.r - b.r).slice(0, 3).map(x => x.m);
    const [m, ...others] = top, why = hits(m);
    mRoot.innerHTML = `<div class="lab-result">
      <figure><img src="${esc(m.img)}" alt="${esc(m.name)}">${m.credit ? `<figcaption>Фото: ${esc(m.credit)}</figcaption>` : ''}</figure>
      <div><p class="lab-kicker">Твоя пара</p><h2 tabindex="-1">${esc(m.name)}</h2><p>${esc(m.text)}</p>
        <p class="lab-why"><b>Збіглося ${why.length} з ${QUESTIONS.length}:</b> ${why.map(w => LABEL[w]).join(', ')}.</p>
        <div class="lab-row" data-main><button type="button" class="btn" data-design>Розфарбувати свою</button></div></div></div>
      <h3 class="lab-also">Теж можуть підійти</h3>
      <div class="lab-others">${others.map(o => `<article><img src="${esc(o.img)}" alt="${esc(o.name)}"${o.credit ? ` title="Фото: ${esc(o.credit)}"` : ''}><div><b>${esc(o.name)}</b><span>${hits(o).map(w => LABEL[w]).join(', ')}</span></div></article>`).join('')}</div>
      <p class="lab-again"><button type="button" class="lab-link" data-again>Пройти ще раз</button></p>`;
    $('[data-main]', mRoot).append(favButton(m));
    $$('.lab-others article', mRoot).forEach((a, i) => a.append(favButton(others[i])));
    $('[data-again]', mRoot).addEventListener('click', () => { step = 0; answers = []; renderQuestion(); });
    $('[data-design]', mRoot).addEventListener('click', () => {
      const f = answers[2];
      state = { ...state, shape: f === 'high' ? 'high' : 'low', sole: { slim: 'thin', chunky: 'runner' }[f] || 'cup', name: '' };
      drawDesigner(); openTab('design'); $('#lab-design').scrollIntoView({ block: 'start' });
    });
  }

  /* ---------- конструктор ---------- */
  const PARTS = { side: 'Бік', toe: 'Носок', guard: 'Накладка спереду', stay: 'Під шнурівкою', heel: 'П’ята', collar: 'Комір', tongue: 'Язик', laces: 'Шнурівки', mark: 'Малюнок', sole: 'Підошва', outsole: 'Протектор' };
  const COLORS = [['#ffffff', 'Білий'], ['#efe6d2', 'Вершковий'], ['#b9bec7', 'Світло-сірий'], ['#6d737e', 'Сірий'], ['#1b1c20', 'Чорний'], ['#8a5a36', 'Коричневий'], ['#c98a4b', 'Карамельний'], ['#c8202f', 'Червоний'], ['#ff5a1f', 'Помаранчевий'], ['#f6c027', 'Жовтий'], ['#2f7d4f', 'Зелений'], ['#9fd8c3', 'М’ятний'], ['#1f4fa3', 'Синій'], ['#8fc1ea', 'Блакитний'], ['#6b3fa0', 'Фіолетовий'], ['#f3a6bd', 'Рожевий']];
  const OPTIONS = {
    shape: ['Силует', { low: 'Низький', high: 'Високий' }],
    sole: ['Підошва', { thin: 'Тонка', cup: 'Класична', runner: 'Бігова' }],
    mark: ['Малюнок збоку', { bolt: 'Блискавка', wave: 'Хвиля', bars: 'Смуги', dots: 'Крапки', none: 'Без нього' }],
    material: ['Матеріал', { smooth: 'Шкіра', suede: 'Замша', mesh: 'Сітка', canvas: 'Канва' }]
  };
  const PALETTES = [
    { side: '#ffffff', toe: '#ffffff', guard: '#ff5a1f', stay: '#1b1c20', heel: '#ff5a1f', collar: '#1b1c20', tongue: '#efe6d2', laces: '#ffffff', mark: '#1b1c20', sole: '#ffffff', outsole: '#ff5a1f' },
    { side: '#b9bec7', toe: '#b9bec7', guard: '#6d737e', stay: '#6d737e', heel: '#6d737e', collar: '#1b1c20', tongue: '#b9bec7', laces: '#ffffff', mark: '#ffffff', sole: '#efe6d2', outsole: '#1b1c20' },
    { side: '#2f7d4f', toe: '#2f7d4f', guard: '#efe6d2', stay: '#efe6d2', heel: '#f6c027', collar: '#2f7d4f', tongue: '#efe6d2', laces: '#efe6d2', mark: '#f6c027', sole: '#efe6d2', outsole: '#c98a4b' },
    { side: '#8fc1ea', toe: '#ffffff', guard: '#1f4fa3', stay: '#1f4fa3', heel: '#1f4fa3', collar: '#ffffff', tongue: '#ffffff', laces: '#ffffff', mark: '#c8202f', sole: '#ffffff', outsole: '#1f4fa3' },
    { side: '#1b1c20', toe: '#1b1c20', guard: '#1b1c20', stay: '#1b1c20', heel: '#c8202f', collar: '#1b1c20', tongue: '#1b1c20', laces: '#efe6d2', mark: '#efe6d2', sole: '#efe6d2', outsole: '#c98a4b' },
    { side: '#efe6d2', toe: '#efe6d2', guard: '#f3a6bd', stay: '#f3a6bd', heel: '#6b3fa0', collar: '#efe6d2', tongue: '#f3a6bd', laces: '#ffffff', mark: '#6b3fa0', sole: '#ffffff', outsole: '#9fd8c3' }
  ];
  const DEFAULT = { shape: 'low', sole: 'cup', mark: 'bolt', material: 'smooth', name: '', colors: { ...PALETTES[0] } };
  const SAVES = 'se-designs', LIMIT = 12;
  // Дані зі сховища перевіряємо: у SVG потрапляють лише відомі значення.
  const clean = d => {
    d = d && typeof d === 'object' ? d : {};
    const out = { name: String(d.name || '').slice(0, 24), colors: {} };
    for (const k in OPTIONS) out[k] = Object.hasOwn(OPTIONS[k][1], d[k]) ? d[k] : DEFAULT[k];
    for (const p in PARTS) out.colors[p] = /^#[0-9a-f]{6}$/i.test(d.colors?.[p]) ? d.colors[p] : DEFAULT.colors[p];
    return out;
  };
  let state = clean(read('se-design-draft', null)), active = 'side', uid = 0;

  function shoe(d) {
    const c = d.colors, high = d.shape === 'high', id = 'k' + (++uid);
    const line = 'stroke="#000" stroke-opacity=".28" stroke-width="2" stroke-linejoin="round"';
    const part = (p, path, extra = '') => `<path data-part="${p}" d="${path}" fill="${c[p]}" ${line} ${extra}/>`;
    const stitch = path => `<path d="${path}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.8" stroke-dasharray="6 4" pointer-events="none"/><path d="${path}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1" stroke-dasharray="6 4" pointer-events="none"/>`;
    const UPPER = high
      ? 'M112 352C100 300 116 190 110 98C112 84 130 84 142 92C180 108 238 102 284 78L330 176L512 274C580 284 694 282 710 352Z'
      : 'M112 352C100 300 108 244 116 204C122 188 140 190 150 204C172 238 232 240 270 212L322 172L512 274C580 284 694 282 710 352Z';
    const SOLES = {
      thin: ['M98 348L716 348C726 354 724 372 714 376L108 376C94 372 92 356 98 348Z', 'M104 374L718 374C716 384 712 388 704 388L114 388C106 386 104 380 104 374Z'],
      cup: ['M94 344L720 344C732 356 728 384 716 390L104 390C88 384 86 356 94 344Z', 'M98 388L722 388C720 400 714 404 706 404L112 404C102 402 98 396 98 388Z'],
      runner: ['M88 330C180 350 320 352 430 346C560 340 660 338 718 326C746 334 746 366 716 388C640 400 520 392 440 394L112 398C74 392 66 350 88 330Z', 'M86 388C180 400 300 396 440 392C540 390 640 398 726 380C722 400 700 408 660 410L120 412C98 410 88 400 86 388Z']
    };
    const MARKS = {
      bolt: 'M214 322L292 252L300 282L398 270L318 336L308 306Z',
      wave: 'M204 304C228 268 252 268 276 296C300 324 324 324 348 296C364 278 380 272 400 284L396 304C380 296 372 302 358 316C326 350 294 346 264 314C248 298 236 302 218 324Z',
      bars: 'M196 282L452 306L446 322L194 298ZM194 310L436 333L424 347L192 326Z',
      dots: [[226, 318, 13], [266, 292, 16], [312, 310, 18], [358, 306, 15], [398, 322, 11], [268, 332, 9]].map(([x, y, r]) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`).join('')
    };
    const TEXTURE = {
      suede: '<path d="M1 2h2M6 5h2M3 8h1M9 1h1" stroke="#000" stroke-opacity=".2" stroke-width="1.2"/><path d="M4 4h2M8 8h2" stroke="#fff" stroke-opacity=".25" stroke-width="1.2"/>',
      mesh: '<circle cx="3" cy="3" r="1.7" fill="#000" fill-opacity=".26"/><circle cx="8" cy="8" r="1.7" fill="#000" fill-opacity=".26"/>',
      canvas: '<path d="M0 2.5h10M0 7.5h10" stroke="#000" stroke-opacity=".16"/><path d="M2.5 0v10M7.5 0v10" stroke="#fff" stroke-opacity=".28"/>'
    };
    // Шнурівки: петлі поперек лінії від горла до носка.
    const rows = (x1, y1, x2, y2, n) => Array.from({ length: n }, (_, i) => {
      const t = (i + .5) / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t, l = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / l, ny = (x2 - x1) / l;
      const path = `M${(x + nx * 17).toFixed(1)} ${(y + ny * 17).toFixed(1)}L${(x - nx * 17 + 7).toFixed(1)} ${(y - ny * 17).toFixed(1)}`;
      return `<path d="${path}" stroke="#000" stroke-opacity=".35" stroke-width="13" stroke-linecap="round"/><path data-part="laces" d="${path}" stroke="${c.laces}" stroke-width="10" stroke-linecap="round"/>`;
    }).join('');
    const tongue = high ? 'M286 110C280 80 280 58 288 44C298 32 326 34 332 48C340 100 356 150 372 178C420 210 470 240 520 276L330 200Z'
      : 'M310 190C308 160 312 138 318 122C328 108 354 112 360 126C376 168 440 214 522 276Z';
    const stay = high ? 'M284 78L330 176L514 275C508 298 494 308 474 308L300 214L248 94Z' : 'M322 172L514 275C508 298 494 308 474 308L298 212L270 212Z';
    const collar = high ? 'M110 98C112 84 130 84 142 92C180 108 238 102 270 85L302 206C250 238 170 228 113 196C114 160 112 130 110 98Z'
      : 'M116 204C122 188 140 190 150 204C172 238 232 240 270 212L298 212C262 262 150 262 111 230Z';
    const lining = high ? 'M112 94C130 70 250 56 290 66L292 84C236 108 180 110 142 94Z' : 'M120 198C150 176 270 160 322 168L322 176L270 214C232 242 172 240 148 206Z';
    const [sole, out] = SOLES[d.sole];
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="40 20 720 410" role="img" aria-label="Ескіз кросівка">
      <defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient>
      <clipPath id="${id}c"><path d="${UPPER}"/></clipPath><pattern id="${id}t" width="10" height="10" patternUnits="userSpaceOnUse">${TEXTURE[d.material] || ''}</pattern></defs>
      <ellipse cx="406" cy="410" rx="330" ry="11" fill="#000" opacity=".16"/>
      <path d="${lining}" fill="#2a2b30"/>
      ${part('tongue', tongue)}
      ${part('side', UPPER)}
      <g clip-path="url(#${id}c)">${part('toe', 'M512 260C600 270 700 270 730 360L440 360C436 330 452 296 512 274Z')}</g>
      ${d.material === 'smooth' ? '' : `<path d="${UPPER}" fill="url(#${id}t)" pointer-events="none"/>`}
      ${d.mark === 'none' ? '' : part('mark', MARKS[d.mark])}
      <g clip-path="url(#${id}c)">${part('guard', 'M730 360C716 322 690 296 652 284C646 314 600 330 540 328C480 326 440 334 408 360Z')}${stitch('M644 292C634 316 596 336 540 335C490 334 452 340 424 356')}
      ${part('heel', 'M90 360L96 232C150 246 190 290 204 360Z')}${stitch('M104 242C148 256 182 296 195 354')}</g>
      ${part('collar', collar)}${high ? stitch('M116 188C172 218 246 226 292 200') : ''}
      ${part('stay', stay)}${stitch(high ? 'M258 98L307 209L474 299C488 299 498 292 504 279' : 'M302 206L474 299C488 299 498 292 504 279')}
      <path d="${UPPER}" fill="url(#${id}g)" pointer-events="none"/>
      ${high ? rows(280, 84, 324, 176, 3) : ''}${rows(334, 182, 500, 270, 5)}
      ${part('outsole', out)}${part('sole', sole)}
      ${d.sole === 'runner' ? '<path d="M96 366C180 380 260 360 330 368M470 372C560 362 640 372 716 352" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="3" pointer-events="none"/>' : stitch(d.sole === 'cup' ? 'M102 354L718 354' : 'M106 355L714 355')}
    </svg>`;
  }

  const dRoot = $('#designRoot');
  dRoot.innerHTML = `<div class="dz">
    <div class="dz-stage"><div id="dzShoe"></div><p class="dz-hint">Торкнись частини кросівка, а потім обери колір.</p>
      <div class="lab-row"><button type="button" class="btn" data-do="random">Здивуй мене</button><button type="button" class="dz-btn" data-do="reset">Почати з білого</button></div></div>
    <div class="dz-panel">
      ${Object.entries(OPTIONS).map(([k, [t, o]]) => `<fieldset><legend>${t}</legend><div class="dz-seg">${Object.entries(o).map(([v, n]) => `<button type="button" data-opt="${k}" data-v="${v}">${n}</button>`).join('')}</div></fieldset>`).join('')}
      <fieldset><legend>Частина</legend><div class="dz-seg">${Object.entries(PARTS).map(([k, n]) => `<button type="button" data-p="${k}">${n}</button>`).join('')}</div></fieldset>
      <fieldset><legend>Колір: <span id="dzPart"></span></legend><div class="dz-colors">${COLORS.map(([h, n]) => `<button type="button" data-c="${h}" style="background:${h}" aria-label="${n}" title="${n}"></button>`).join('')}<label title="Свій колір"><input type="color" id="dzCustom" aria-label="Свій колір"></label></div></fieldset>
      <label class="dz-name">Назва пари<input type="text" id="dzName" maxlength="24" placeholder="Наприклад, Нічний Київ" autocomplete="off"></label>
      <div class="lab-row"><button type="button" class="btn" data-do="save">Зберегти</button><button type="button" class="dz-btn" data-do="png">Завантажити PNG</button></div>
      <p class="dz-msg" role="status"></p>
    </div></div>
    <div class="dz-saved" hidden><h3>Мої пари</h3><p>Зберігаються в цьому браузері.</p><div id="dzList"></div></div>`;
  const say = t => { $('.dz-msg', dRoot).textContent = t; };

  function drawDesigner() {
    $('#dzShoe').innerHTML = shoe(state);
    if (state.mark === 'none' && active === 'mark') active = 'side';
    $$('[data-opt]', dRoot).forEach(b => b.setAttribute('aria-pressed', String(state[b.dataset.opt] === b.dataset.v)));
    $$('[data-p]', dRoot).forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.p === active)); if (b.dataset.p === 'mark') b.disabled = state.mark === 'none'; });
    $$('[data-c]', dRoot).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.c === state.colors[active])));
    $('#dzPart').textContent = PARTS[active].toLowerCase();
    $('#dzCustom').value = state.colors[active];
    if (document.activeElement !== $('#dzName')) $('#dzName').value = state.name;
    write('se-design-draft', state);
  }
  function drawSaved() {
    const list = read(SAVES, []);
    $('.dz-saved', dRoot).hidden = !list.length;
    $('#dzList').innerHTML = list.map((d, i) => `<article><button type="button" data-load="${i}" aria-label="Відкрити ${esc(clean(d).name || 'пару')}">${shoe(clean(d))}</button><div><b>${esc(clean(d).name || 'Без назви')}</b><button type="button" class="lab-link" data-del="${i}">Видалити</button></div></article>`).join('');
  }
  function randomize() {
    // Основа з готової палітри, щоб кольори пасували, плюс один-два несподівані акценти.
    const colors = { ...pick(PALETTES) };
    for (const p of [pick(['mark', 'heel', 'laces']), pick(['tongue', 'outsole', 'guard'])]) if (Math.random() < .6) colors[p] = pick(COLORS)[0];
    const next = { ...state, colors };
    for (const k in OPTIONS) next[k] = pick(Object.keys(OPTIONS[k][1]));
    state = next;
  }
  function download() {
    const svg = new Blob([shoe(state).replace('<svg ', '<svg width="1440" height="820" ')], { type: 'image/svg+xml' }), url = URL.createObjectURL(svg), img = new Image();
    const fail = () => { URL.revokeObjectURL(url); say('Не вдалося створити картинку в цьому браузері.'); };
    img.onerror = fail;
    img.onload = () => {
      const cv = document.createElement('canvas'); cv.width = 1600; cv.height = 1100;
      const x = cv.getContext('2d'); x.fillStyle = '#eceef2'; x.fillRect(0, 0, 1600, 1100); x.drawImage(img, 80, 90, 1440, 820);
      x.fillStyle = '#2d3142'; x.textAlign = 'center'; x.font = '800 60px Montserrat, sans-serif'; x.fillText(state.name || 'Моя пара', 800, 985);
      x.fillStyle = '#5f6371'; x.font = '500 28px Inter, sans-serif'; x.fillText('Sneakers Evolution', 800, 1040);
      URL.revokeObjectURL(url);
      cv.toBlob(b => {
        if (!b) return fail();
        const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'my-sneakers.png'; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000); say('Картинку збережено.');
      }, 'image/png');
    };
    img.src = url;
  }
  dRoot.addEventListener('click', e => {
    const hit = e.target.closest('#dzShoe [data-part]');
    if (hit) { active = hit.dataset.part; return drawDesigner(); }
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset; say('');
    if (d.opt) state[d.opt] = d.v;
    else if (d.p) active = d.p;
    else if (d.c) state.colors = { ...state.colors, [active]: d.c };
    else if (d.do === 'random') randomize();
    else if (d.do === 'reset') state = { ...clean(null), colors: Object.fromEntries(Object.keys(PARTS).map(p => [p, p === 'mark' ? '#b9bec7' : '#ffffff'])) };
    else if (d.do === 'png') return download();
    else if (d.do === 'save') {
      const list = read(SAVES, []);
      if (list.length >= LIMIT) return say(`Місця вистачає на ${LIMIT} пар. Видали одну, щоб зберегти нову.`);
      say(write(SAVES, [clean(state), ...list]) ? 'Пару збережено нижче.' : 'Браузер не дозволив зберегти пару.');
      return drawSaved();
    }
    else if (d.load) { state = clean(read(SAVES, [])[d.load]); $('#lab-design').scrollIntoView({ block: 'start' }); }
    else if (d.del) { const list = read(SAVES, []); list.splice(Number(d.del), 1); write(SAVES, list); return drawSaved(); }
    drawDesigner();
  });
  $('#dzCustom').addEventListener('input', e => { state.colors = { ...state.colors, [active]: e.target.value }; drawDesigner(); });
  $('#dzName').addEventListener('input', e => { state.name = e.target.value.slice(0, 24); write('se-design-draft', state); });

  renderQuestion(); drawDesigner(); drawSaved();
})();
