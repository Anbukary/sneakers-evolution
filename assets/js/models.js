// Розширений каталог моделей Sneakers Evolution.
// Фото кладіть у public/images/models/<file>. Поки фото немає, показується заглушка в кольорах бренду.
(() => {
  'use strict';
  const BRAND_COLORS = {
    'New Balance': ['#8a8f99', '#3d4350'], 'Adidas': ['#1b1b1f', '#4a4d57'], 'Nike': ['#ff4d00', '#b3260a'],
    'Jordan': ['#c8102e', '#1b1b1f'], 'Converse': ['#2c2c2c', '#7a7a7a'], 'Puma': ['#d6001c', '#5a0010']
  };

  // Існуючі 6 моделей (вже є в HTML) — лише для бренду та фото в кабінеті.
  const BASE = [
    { name: 'Air Jordan 1', brand: 'Jordan', img: 'images/icons/jordan.jpg' },
    { name: 'Chuck Taylor All Star', brand: 'Converse', img: 'images/icons/Chuck Taylor All Star.jpg' },
    { name: 'Nike Air Max 1', brand: 'Nike', img: 'images/icons/Nike Air Max 1.jpg' },
    { name: 'Adidas Superstar', brand: 'Adidas', img: 'images/icons/Adidas Superstar.jpg' },
    { name: 'Puma Suede', brand: 'Puma', img: 'images/icons/Puma Suede.jpg' },
    { name: 'Nike Air Force 1', brand: 'Nike', img: 'images/icons/Nike Air Force 1.jpg' }
  ];

  const NEW = [
    // New Balance 99X
    { name: 'New Balance 991', brand: 'New Balance', year: '2001', file: 'nb-991.jpg',
      text: 'Перша модель із назвою формату 99X після 990. Пошита у Великій Британії, поєднала замшу, сітку та амортизацію ABZORB і стала улюбленою парою британської вуличної моди.' },
    { name: 'New Balance 992', brand: 'New Balance', year: '2006', file: 'nb-992.jpg',
      text: 'Випущена до 100-річчя New Balance. Здобула славу «кросівок Стіва Джобса» і повернулася у 2020 році як одна з найбажаніших ретро-моделей бренду.' },
    { name: 'New Balance 993', brand: 'New Balance', year: '2008', file: 'nb-993.jpg',
      text: 'Остання модель лінійки 99X. Сірий замш, ABZORB у п\'яті та виробництво в США зробили її еталоном комфорту для щоденного носіння.' },
    { name: 'New Balance 990v3', brand: 'New Balance', year: '2012', file: 'nb-990v3.jpg',
      text: 'Третє покоління 990 із характерними обрисами 2010-х. Повторний реліз «Made in USA» зробив v3 однією з найпопулярніших моделей серед колекціонерів «dad shoes».' },
    { name: 'New Balance 990v4', brand: 'New Balance', year: '2016', file: 'nb-990v4.jpg',
      text: 'Четверта версія — мабуть, найвпізнаваніший 990: класичний сірий колір, замша, сітка й технологія ENCAP. Тривалий час залишалася флагманом лінійки.' },
    { name: 'New Balance 990v5', brand: 'New Balance', year: '2019', file: 'nb-990v5.jpg',
      text: 'П\'яте покоління з оновленою підошвою та чіткішими лініями. Колаборації з дизайнерами перетворили v5 на модний статусний силует.' },
    { name: 'New Balance 990v7', brand: 'New Balance', year: '2026', file: 'nb-990v7.jpg',
      text: 'Сьоме покоління легендарної лінійки, яке вийшло у листопаді 2026 року — через чотири роки після v6. Продовжує традицію виробництва в США та фірмовий сірий колір.' },
    // Adidas
    { name: 'Adidas Italia', brand: 'Adidas', year: '1959', file: 'adidas-italia.jpg',
      text: 'Створена до Олімпійських ігор 1960 року в Римі. Мінімалістичний шкіряний силует з тонкою підошвою — один із найстаріших тренувальних кросівок у каталозі Adidas.' },
    { name: 'Adidas Japan', brand: 'Adidas', year: '1964', file: 'adidas-japan.jpg',
      text: 'Тренувальна модель, присвячена Олімпіаді 1964 року в Токіо. Повернулася у 2024 році до 75-річчя Adidas і швидко стала однією з найпомітніших низьких моделей бренду.' },
    { name: 'Adidas SL 72', brand: 'Adidas', year: '1972', file: 'adidas-sl72.jpg',
      text: 'Легкий біговий кросівок для Олімпіади 1972 року в Мюнхені, перша модель серії SL (Super Light). Нейлоновий верх і замшеві вставки — впізнаваний стиль 70-х.' },
    { name: 'Adidas Handball Spezial', brand: 'Adidas', year: '1979', file: 'adidas-spezial.jpg',
      text: 'Створена для гандболістів у 1979 році. Замшевий верх і гумова підошва зробили Spezial іконою британської футбольної «casual»-культури.' },
    { name: 'Adidas Samba', brand: 'Adidas', year: '1950', file: 'adidas-samba.jpg',
      text: 'Задумана як футбольне взуття для тренувань на мерзлих полях. За десятиліття Samba перетворилася з футбольної класики на одну з наймодніших моделей у світі.' },
    { name: 'Adidas Gazelle', brand: 'Adidas', year: '1966', file: 'adidas-gazelle.jpg',
      text: 'Універсальна тренувальна модель із замші. У 90-х стала символом британської музичної сцени, а сьогодні — один із найпопулярніших ретро-силуетів Adidas.' },
    { name: 'Adidas Stan Smith', brand: 'Adidas', year: '1971', file: 'adidas-stan-smith.jpg',
      text: 'Тенісна модель, що отримала ім\'я американського тенісиста Стена Сміта. Білий шкіряний верх і зелений задник — одна з найбільш продаваних кросівок в історії.' },
    // Nike
    { name: 'Nike Cortez', brand: 'Nike', year: '1972', file: 'nike-cortez.jpg',
      text: 'Одна з перших моделей Nike, бігові кросівки Білла Бауермана. Стала культовою завдяки фільму «Форрест Гамп» і вуличній культурі Лос-Анджелеса.' },
    { name: 'Nike Dunk', brand: 'Nike', year: '1985', file: 'nike-dunk.jpg',
      text: 'Створена для університетських баскетбольних команд у їхніх кольорах. Пізніше Dunk підкорив скейтбординг через лінійку Nike SB і став головним героєм ресейл-ринку.' },
    { name: 'Nike Air Max 90', brand: 'Nike', year: '1990', file: 'nike-air-max-90.jpg',
      text: 'Розвиток Air Max від Тінкера Гатфілда з більшим «віконцем» Air та яскравим кольором Infrared. Один із найпопулярніших бігових силуетів усіх часів.' }
  ];

  const esc = s => String(s).replace(/[<&>"]/g, c => ({ '<': '&lt;', '&': '&amp;', '>': '&gt;', '"': '&quot;' }[c]));
  function placeholder(m) {
    const [a, b] = BRAND_COLORS[m.brand] || ['#ff4d00', '#2d3142'];
    const model = m.name.replace(m.brand, '').trim() || m.name;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="600" height="400" fill="url(#g)"/><g fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" transform="translate(150 120) scale(.6)"><path d="M20 230c60-8 140-60 190-130 45 16 95 28 160 30 65 3 140 32 120 120v20H20z"/><path d="M10 270h500"/></g><text x="300" y="105" text-anchor="middle" font-family="Montserrat,Segoe UI,Arial" font-size="24" font-weight="800" fill="#fff" fill-opacity=".72" letter-spacing="4">${esc(m.brand.toUpperCase())}</text><text x="300" y="320" text-anchor="middle" font-family="Montserrat,Segoe UI,Arial" font-size="54" font-weight="900" fill="#fff">${esc(model)}</text></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  // Автори фото (вільні ліцензії Wikimedia Commons / Flickr). Повний список — images/models/CREDITS.txt
  const CREDITS = {
    'adidas-sl72.jpg': 'LeDroider, CC0',
    'adidas-spezial.jpg': 'LeDroider, CC0',
    'adidas-gazelle.jpg': 'LeDroider, CC0',
    'nike-cortez.jpg': 'LeDroider, CC0',
    'adidas-samba.jpg': 'Pangalau, CC BY-SA 4.0',
    'adidas-stan-smith.jpg': 'Jason V, CC BY 2.0',
    'nike-dunk.jpg': 'Quimacian, CC BY-SA 4.0',
    'nike-air-max-90.jpg': 'Mfagoaguna1, CC BY-SA 4.0',
    'nb-990v4.jpg': 'slgckgc (Flickr), CC BY 2.0',
    'adidas-italia.jpg': 'adifansnet (Flickr), CC BY-SA 2.0',
    'nb-991.jpg': 'Andy Pang @ shootx2 (Flickr), CC BY-NC-ND 2.0',
    'nb-992.jpg': 'Andy Pang @ shootx2 (Flickr), CC BY-NC-ND 2.0',
    'nb-993.jpg': 'Andy Pang @ shootx2 (Flickr), CC BY-NC-ND 2.0',
    'nb-990v3.jpg': 'Andy Pang @ shootx2 (Flickr), CC BY-NC-ND 2.0',
    'nb-990v5.jpg': 'SoQ (Flickr), CC BY-NC-ND 2.0'
  };
  NEW.forEach(m => { m.img = 'images/models/' + m.file; m.fallback = placeholder(m); m.credit = CREDITS[m.file] || ''; });

  window.SE_MODELS = [...BASE, ...NEW];

  // Render extra cards into the "Знакові моделі" section.
  const holder = document.querySelector('#icons .sneaker-cards');
  if (!holder) return;
  holder.querySelectorAll('.sneaker-card').forEach(card => {
    const n = card.querySelector('.sneaker-name')?.textContent.trim();
    const b = BASE.find(x => x.name === n); if (b) card.dataset.brand = b.brand;
  });
  NEW.forEach(m => {
    const card = document.createElement('div');
    card.className = 'sneaker-card'; card.dataset.brand = m.brand;
    card.innerHTML = `<img alt="${esc(m.name)}" class="sneaker-img" loading="lazy" decoding="async" src="${esc(m.img)}"${m.credit ? ` title="Фото: ${esc(m.credit)}"` : ""}/>
      <div class="sneaker-info"><h3 class="sneaker-name">${esc(m.name)}</h3><div class="sneaker-year">${esc(m.year)}</div><p>${esc(m.text)}</p></div>`;
    const img = card.querySelector('img');
    img.addEventListener('error', () => { img.src = m.fallback; img.classList.add('is-placeholder'); }, { once: true });
    card.addEventListener('click', () => {
      const modal = document.getElementById('sneakerModal'), content = document.getElementById('modalContent');
      if (!modal || !content) return;
      content.innerHTML = `<h2>${esc(m.name)}</h2><h3>${esc(m.brand)} · Рік: ${esc(m.year)}</h3>
        <img src="${esc(img.src)}" alt="${esc(m.name)}" style="width:100%;max-height:300px;object-fit:cover;border-radius:12px;margin:20px 0 6px;">${m.credit && !img.classList.contains("is-placeholder") ? `<p style="font-size:.78rem;opacity:.65;margin:0 0 14px">Фото: ${esc(m.credit)}</p>` : ""}<p>${esc(m.text)}</p>`;
      modal.style.display = 'flex'; document.body.style.overflow = 'hidden';
    });
    holder.appendChild(card);
  });

  // Brand filter (only on the dedicated models page, where cards are shown as a grid).
  if (document.body.dataset.page !== 'sneakers') return;
  const brands = ['Усі', ...new Set(window.SE_MODELS.map(m => m.brand))];
  const bar = document.createElement('div'); bar.className = 'se-filter'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Фільтр за брендом');
  brands.forEach((b, i) => {
    const btn = document.createElement('button'); btn.type = 'button'; btn.textContent = b;
    const count = b === 'Усі' ? holder.children.length : holder.querySelectorAll(`[data-brand="${b}"]`).length;
    const c = document.createElement('span'); c.textContent = count; btn.append(c);
    btn.setAttribute('aria-pressed', String(i === 0));
    btn.onclick = () => {
      bar.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === btn)));
      holder.querySelectorAll('.sneaker-card').forEach(card => { card.hidden = b !== 'Усі' && card.dataset.brand !== b; });
    };
    bar.append(btn);
  });
  holder.before(bar);
})();
