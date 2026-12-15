// Вікторина «Вгадай модель»: запитання складаються з каталогу SE_MODELS (models.js).
(() => {
  'use strict';
  const root = document.getElementById('quizRoot');
  if (!root || !window.SE_MODELS) return;
  const TOTAL = 8, KEY = 'se-quiz-best';
  const YEARS = { 'Air Jordan 1': '1985', 'Chuck Taylor All Star': '1917', 'Nike Air Max 1': '1987', 'Adidas Superstar': '1969', 'Puma Suede': '1968', 'Nike Air Force 1': '1982' };
  const FACTS = {
    'Air Jordan 1': 'Перша іменна модель Майкла Джордана. З неї почався окремий бренд Jordan.',
    'Chuck Taylor All Star': 'Починалися як баскетбольні, а стали взуттям музикантів, художників і школярів.',
    'Nike Air Max 1': 'Перші кросівки з видимою капсулою Air. Дизайнер Тінкер Гатфілд надихався Центром Помпіду.',
    'Adidas Superstar': 'Гумовий носок-«мушля» захищав пальці баскетболістів, а потім модель прославили Run-DMC.',
    'Puma Suede': 'Замшева модель, яку любили баскетболісти й брейкдансери.',
    'Nike Air Force 1': 'Перші баскетбольні кросівки Nike з амортизацією Air.'
  };
  // Моделі без фото у грі участі не беруть.
  const NO_PHOTO = ['New Balance 990v7', 'Adidas Japan'];
  const pool = window.SE_MODELS.filter(m => !NO_PHOTO.includes(m.name))
    .map(m => ({ ...m, year: m.year || YEARS[m.name], text: m.text || FACTS[m.name] }));

  window.SE_POOL = pool;

  const esc = s => String(s).replace(/[<&>"]/g, c => ({ '<': '&lt;', '&': '&amp;', '>': '&gt;', '"': '&quot;' }[c]));
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const best = () => { try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; } };
  const saveBest = n => { try { localStorage.setItem(KEY, String(n)); } catch {} };

  // Спершу варіанти того самого бренду: так цікавіше, ніж вгадувати за логотипом.
  const nameOptions = m => {
    const same = shuffle(pool.filter(x => x.brand === m.brand && x !== m)), rest = shuffle(pool.filter(x => x.brand !== m.brand));
    return shuffle([m, ...[...same, ...rest].slice(0, 3)]).map(x => x.name);
  };
  const yearOptions = m => {
    const years = [...new Set(pool.map(x => x.year))].filter(y => Math.abs(y - m.year) >= 3);
    return [m.year, ...shuffle(years).slice(0, 3)].sort();
  };

  let questions, index, score, missed;
  const start = () => {
    questions = shuffle(pool).slice(0, TOTAL).map((m, i) => i % 4 === 3
      ? { m, type: 'year', right: m.year, options: yearOptions(m), title: `Якого року з’явилися ${m.name}?` }
      : { m, type: 'name', right: m.name, options: nameOptions(m), title: 'Що це за модель?' });
    index = 0; score = 0; missed = [];
    ask();
  };

  function ask() {
    const q = questions[index];
    root.innerHTML = `
      <div class="qz-top"><span>Запитання ${index + 1} з ${TOTAL}</span><span>Правильно: ${score}</span></div>
      <div class="qz-bar" aria-hidden="true"><i style="width:${index / TOTAL * 100}%"></i></div>
      <div class="qz-body">
        <figure><img src="${esc(q.m.img)}" alt="Фото кросівок до запитання"></figure>
        <div class="qz-side">
          <h2 tabindex="-1">${esc(q.title)}</h2>
          <div class="qz-options">${q.options.map(o => `<button type="button">${esc(o)}</button>`).join('')}</div>
          <div class="qz-result" aria-live="polite"></div>
        </div>
      </div>`;
    const buttons = [...root.querySelectorAll('.qz-options button')];
    buttons.forEach((b, i) => b.addEventListener('click', () => answer(q, q.options[i], buttons)));
    const next = questions[index + 1];
    if (next) new Image().src = next.m.img;
  }

  function answer(q, choice, buttons) {
    const ok = choice === q.right;
    if (ok) score++; else missed.push(q.m);
    buttons.forEach((b, i) => {
      b.disabled = true;
      if (q.options[i] === q.right) b.classList.add('is-right');
      else if (q.options[i] === choice) b.classList.add('is-wrong');
    });
    root.querySelector('.qz-top span:last-child').textContent = `Правильно: ${score}`;
    const last = index === TOTAL - 1, box = root.querySelector('.qz-result');
    box.innerHTML = `<p><b>${ok ? 'Так!' : 'Ні.'} ${esc(q.m.name)}, ${esc(q.m.year)}.</b> ${esc(q.m.text)}</p>
      ${q.m.credit ? `<small>Фото: ${esc(q.m.credit)}</small>` : ''}
      <button type="button" class="btn">${last ? 'Результат' : 'Далі'}</button>`;
    const go = box.querySelector('button');
    go.addEventListener('click', () => {
      index++;
      if (last) finish(); else ask();
      root.querySelector('h2').focus({ preventScroll: true });
      if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start' });
    });
    go.focus({ preventScroll: true });
    if (go.getBoundingClientRect().bottom > innerHeight - 70) go.scrollIntoView({ block: 'center' });
  }

  function finish() {
    const before = best(), record = score > before;
    if (record) saveBest(score);
    const word = score === TOTAL ? 'Бездоганно. Справжній снікерхед!' : score >= 6 ? 'Дуже добре, око натреноване.' : score >= 3 ? 'Непогано. Ще одна спроба, і буде краще.' : 'Є що подивитися в «Моделях».';
    root.innerHTML = `<div class="qz-end">
      <p class="qz-score">${score}<span>/${TOTAL}</span></p>
      <h2 tabindex="-1">${word}</h2>
      <p>${record ? 'Це твій новий рекорд.' : `Твій рекорд: ${before} з ${TOTAL}.`}</p>
      ${missed.length ? `<h3>Варто запам’ятати</h3><ul>${missed.map(m => `<li><img src="${esc(m.img)}" alt=""><span><b>${esc(m.name)}</b>${esc(m.year)}</span></li>`).join('')}</ul>` : ''}
      <div class="qz-actions"><button type="button" class="btn">Ще раз</button><a href="sneakers.html">Усі моделі</a></div></div>`;
    root.querySelector('.qz-actions button').addEventListener('click', () => { start(); root.scrollIntoView({ block: 'start' }); });
  }
  start();
})();
