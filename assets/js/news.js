// Стрічка «Новини та релізи»: читають усі, додає/редагує/видаляє лише адмін.
// Дані — Firestore, колекція news/{id}. Адміни — колекція admins/{uid} (керується з консолі Firebase).
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
  getFirestore, collection, query, orderBy, limit, getDocs, doc, getDoc,
  addDoc, updateDoc, deleteDoc, serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import firebaseConfig from '../../firebase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const TYPES = { news: 'Новина', release: 'Реліз' };
let items = [], loaded = false, filter = 'all', isAdmin = false, editingId = null;

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => /^(https?:\/\/|data:image\/|images\/)/i.test(u || '') ? u : '';
const fmtDate = iso => {
  if (!iso) return '';
  const d = new Date(iso + 'T12:00:00');
  return isNaN(d) ? '' : d.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' });
};
function daysUntil(iso) {
  const d = new Date(iso + 'T00:00:00'), now = new Date(); now.setHours(0, 0, 0, 0);
  return Math.round((d - now) / 864e5);
}
function plural(n, one, few, many) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  if (b >= 2 && b <= 4) return few;
  return many;
}

// ---------- UI skeleton ----------
const section = document.getElementById('releases');
if (section) build();

function build() {
  const title = section.querySelector('.section-title');
  const wrap = document.createElement('div');
  wrap.className = 'nf';
  wrap.innerHTML = `
    <div class="nf-bar">
      <div class="se-filter nf-filter" role="toolbar" aria-label="Фільтр стрічки">
        <button type="button" data-f="all" aria-pressed="true">Усе <span id="nf-c-all">0</span></button>
        <button type="button" data-f="news" aria-pressed="false">Новини <span id="nf-c-news">0</span></button>
        <button type="button" data-f="release" aria-pressed="false">Релізи <span id="nf-c-release">0</span></button>
        <button type="button" data-f="upcoming" aria-pressed="false">Скоро в продажу <span id="nf-c-upcoming">0</span></button>
      </div>
      <button type="button" class="btn nf-add hidden" id="nf-add">＋ Додати запис</button>
    </div>
    <p class="nf-admin-note hidden" id="nf-admin-note">🛠 Ви увійшли як адміністратор — можете додавати, редагувати й видаляти записи.</p>
    <div class="nf-feed" id="nf-feed" aria-live="polite"><p class="nf-empty">Завантажуємо стрічку…</p></div>
    <h3 class="nf-sub">Корисно знати</h3>`;
  title.after(wrap);

  document.body.insertAdjacentHTML('beforeend', `
  <dialog class="nf-dialog" id="nf-dialog">
    <form id="nf-form" method="dialog" novalidate>
      <h3 id="nf-form-title">Новий запис</h3>
      <div class="nf-type" role="radiogroup" aria-label="Тип запису">
        <label><input type="radio" name="type" value="news" checked> 📰 Новина</label>
        <label><input type="radio" name="type" value="release"> 👟 Реліз / дроп</label>
      </div>
      <label>Заголовок*<input name="title" maxlength="200" required placeholder="Напр.: New Balance 990v7 у новому кольорі"></label>
      <div class="nf-row">
        <label><span id="nf-date-label">Дата</span><input name="date" type="date" required></label>
        <label>Бренд<input name="brand" maxlength="40" placeholder="Nike, Adidas, New Balance…" list="nf-brands"></label>
      </div>
      <datalist id="nf-brands"><option>Nike</option><option>Adidas</option><option>New Balance</option><option>Jordan</option><option>Puma</option><option>Converse</option><option>Asics</option><option>Reebok</option></datalist>
      <div class="nf-row nf-release-only">
        <label>Ціна<input name="price" maxlength="30" placeholder="напр. 7 999 ₴ або $200"></label>
        <label>Де купити<input name="where" maxlength="80" placeholder="Сайт бренду, магазини…"></label>
      </div>
      <label>Текст<textarea name="text" rows="5" maxlength="4000" placeholder="Що сталося, деталі, кольори…"></textarea></label>
      <label>Фото<span class="nf-hint">вставте посилання або завантажте файл</span>
        <div class="nf-img">
          <input name="image" placeholder="https://…" maxlength="1200000">
          <label class="nf-file">📁 Файл<input type="file" accept="image/*" id="nf-file" hidden></label>
        </div>
      </label>
      <img id="nf-preview" class="nf-preview hidden" alt="">
      <label>Посилання «Детальніше»<input name="link" type="url" maxlength="500" placeholder="https://…"></label>
      <p class="nf-error" id="nf-error"></p>
      <div class="nf-actions">
        <button type="button" class="nf-btn-ghost" id="nf-cancel">Скасувати</button>
        <button type="submit" class="btn" id="nf-save">Зберегти</button>
      </div>
    </form>
  </dialog>`);

  wrap.querySelector('.nf-filter').addEventListener('click', e => {
    const b = e.target.closest('button[data-f]'); if (!b) return;
    filter = b.dataset.f;
    wrap.querySelectorAll('.nf-filter button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    render();
  });
  document.getElementById('nf-add').addEventListener('click', () => openForm());
  document.getElementById('nf-cancel').addEventListener('click', () => document.getElementById('nf-dialog').close());
  document.getElementById('nf-form').addEventListener('submit', save);
  document.getElementById('nf-form').addEventListener('change', e => { if (e.target.name === 'type') syncTypeUI(); });
  document.getElementById('nf-file').addEventListener('change', onFile);
  document.querySelector('#nf-form [name=image]').addEventListener('input', e => preview(e.target.value));
  document.getElementById('nf-feed').addEventListener('click', onFeedClick);
}

// ---------- data ----------
async function load() {
  try {
    const snap = await getDocs(query(collection(db, 'news'), orderBy('date', 'desc'), limit(100)));
    items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    loaded = true;
  } catch (e) {
    console.warn('news load failed', e);
    items = [];
    document.getElementById('nf-feed').innerHTML = '<p class="nf-empty">Не вдалося завантажити стрічку. Спробуйте оновити сторінку.</p>';
    return;
  }
  render();
}

function isUpcoming(it) { return it.type === 'release' && it.date && daysUntil(it.date) >= 0; }

function render() {
  if (!loaded) return;
  const feed = document.getElementById('nf-feed');
  const counts = { all: items.length, news: 0, release: 0, upcoming: 0 };
  items.forEach(it => { counts[it.type] = (counts[it.type] || 0) + 1; if (isUpcoming(it)) counts.upcoming++; });
  Object.entries(counts).forEach(([k, v]) => { const el = document.getElementById('nf-c-' + k); if (el) el.textContent = v; });

  let list = items;
  if (filter === 'news' || filter === 'release') list = items.filter(it => it.type === filter);
  if (filter === 'upcoming') list = items.filter(isUpcoming).sort((a, b) => a.date.localeCompare(b.date));

  if (!list.length) {
    feed.innerHTML = `<p class="nf-empty">${items.length ? 'У цій категорії поки порожньо.' : 'Поки що записів немає.'}${isAdmin ? ' Натисніть «＋ Додати запис», щоб створити перший.' : ''}</p>`;
    return;
  }
  feed.innerHTML = list.map(card).join('');
}

function card(it) {
  const img = safeUrl(it.image);
  const link = /^https?:\/\//i.test(it.link || '') ? it.link : '';
  let badge = '';
  if (it.type === 'release' && it.date) {
    const n = daysUntil(it.date);
    badge = n > 0 ? `<span class="nf-badge nf-soon">⏳ через ${n} ${plural(n, 'день', 'дні', 'днів')}</span>`
      : n === 0 ? '<span class="nf-badge nf-today">🔥 сьогодні</span>'
      : '<span class="nf-badge nf-out">вийшов</span>';
  }
  const text = esc(it.text || '');
  const long = text.length > 260;
  return `
  <article class="nf-card nf-${esc(it.type)}" data-id="${esc(it.id)}">
    ${img ? `<div class="nf-media"><img src="${esc(img)}" alt="${esc(it.title)}" loading="lazy" onerror="this.parentNode.remove()"></div>` : ''}
    <div class="nf-body">
      <div class="nf-meta">
        <span class="tag">${TYPES[it.type] || 'Запис'}</span>
        ${it.brand ? `<span class="nf-brand">${esc(it.brand)}</span>` : ''}
        ${badge}
      </div>
      <h3>${esc(it.title)}</h3>
      <time class="nf-date">${it.type === 'release' ? 'Дата релізу: ' : ''}${fmtDate(it.date)}</time>
      ${text ? `<p class="nf-text${long ? ' nf-clamp' : ''}">${text.replace(/\n/g, '<br>')}</p>` : ''}
      ${long ? '<button type="button" class="nf-more" data-act="more">Читати далі</button>' : ''}
      ${it.type === 'release' && (it.price || it.where) ? `<p class="nf-shop">${it.price ? `💰 ${esc(it.price)}` : ''}${it.price && it.where ? ' · ' : ''}${it.where ? `🛒 ${esc(it.where)}` : ''}</p>` : ''}
      <div class="nf-foot">
        ${link ? `<a class="nf-link" href="${esc(link)}" target="_blank" rel="noopener">Детальніше →</a>` : '<span></span>'}
        ${isAdmin ? `<span class="nf-admin"><button type="button" data-act="edit" title="Редагувати">✏️</button><button type="button" data-act="del" title="Видалити">🗑️</button></span>` : ''}
      </div>
    </div>
  </article>`;
}

async function onFeedClick(e) {
  const b = e.target.closest('button[data-act]'); if (!b) return;
  const cardEl = b.closest('.nf-card'), id = cardEl.dataset.id;
  if (b.dataset.act === 'more') {
    const p = cardEl.querySelector('.nf-text'); const open = p.classList.toggle('nf-clamp');
    b.textContent = open ? 'Читати далі' : 'Згорнути';
    return;
  }
  if (!isAdmin) return;
  const it = items.find(x => x.id === id);
  if (b.dataset.act === 'edit') openForm(it);
  if (b.dataset.act === 'del') {
    if (b.dataset.confirm !== '1') {           // друге натискання підтверджує видалення
      b.dataset.confirm = '1'; b.textContent = 'Точно?'; b.classList.add('nf-danger');
      setTimeout(() => { b.dataset.confirm = ''; b.textContent = '🗑️'; b.classList.remove('nf-danger'); }, 3000);
      return;
    }
    try { await deleteDoc(doc(db, 'news', id)); items = items.filter(x => x.id !== id); render(); }
    catch (err) { alertErr(err); }
  }
}

// ---------- admin form ----------
function openForm(it) {
  const f = document.getElementById('nf-form');
  editingId = it ? it.id : null;
  f.reset();
  document.getElementById('nf-form-title').textContent = it ? 'Редагування запису' : 'Новий запис';
  document.getElementById('nf-error').textContent = '';
  f.type.value = it?.type || 'news';
  f.title.value = it?.title || '';
  f.date.value = it?.date || new Date().toISOString().slice(0, 10);
  ['brand', 'price', 'where', 'text', 'image', 'link'].forEach(k => { f[k].value = it?.[k] || ''; });
  preview(f.image.value);
  syncTypeUI();
  document.getElementById('nf-dialog').showModal();
  f.title.focus();
}
function syncTypeUI() {
  const rel = document.getElementById('nf-form').type.value === 'release';
  document.querySelectorAll('.nf-release-only').forEach(el => el.classList.toggle('hidden', !rel));
  document.getElementById('nf-date-label').textContent = rel ? 'Дата релізу' : 'Дата';
}
function preview(src) {
  const p = document.getElementById('nf-preview'), ok = safeUrl(src);
  p.classList.toggle('hidden', !ok); if (ok) p.src = ok;
}
function onFile(e) {
  const file = e.target.files[0]; if (!file) return;
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => {
    const max = 1000, k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const data = c.toDataURL('image/jpeg', 0.8);
    URL.revokeObjectURL(url);
    const f = document.getElementById('nf-form'); f.image.value = data; preview(data);
  };
  img.onerror = () => { document.getElementById('nf-error').textContent = 'Не вдалося прочитати зображення.'; };
  img.src = url;
}
async function save(e) {
  e.preventDefault();
  const f = e.target, err = document.getElementById('nf-error');
  const data = {
    type: f.type.value, title: f.title.value.trim(), date: f.date.value,
    brand: f.brand.value.trim(), text: f.text.value.trim(), image: f.image.value.trim(), link: f.link.value.trim(),
    price: f.type.value === 'release' ? f.price.value.trim() : '',
    where: f.type.value === 'release' ? f.where.value.trim() : '',
    updatedAt: serverTimestamp()
  };
  if (!data.title) { err.textContent = 'Вкажіть заголовок.'; return; }
  if (!data.date) { err.textContent = 'Вкажіть дату.'; return; }
  if (data.link && !/^https?:\/\//i.test(data.link)) { err.textContent = 'Посилання має починатися з https://'; return; }
  if (data.image && !safeUrl(data.image)) { err.textContent = 'Фото: потрібне посилання https://… або файл.'; return; }
  const btn = document.getElementById('nf-save'); btn.disabled = true; btn.textContent = 'Зберігаємо…';
  try {
    if (editingId) await updateDoc(doc(db, 'news', editingId), data);
    else { data.createdAt = serverTimestamp(); data.author = auth.currentUser.uid; await addDoc(collection(db, 'news'), data); }
    document.getElementById('nf-dialog').close();
    await load();
  } catch (ex) { err.textContent = errText(ex); }
  finally { btn.disabled = false; btn.textContent = 'Зберегти'; }
}
function errText(ex) {
  if (ex?.code === 'permission-denied') return 'Немає прав адміністратора для цієї дії.';
  if (String(ex?.message || '').includes('longer than')) return 'Фото завелике — оберіть менше.';
  return 'Помилка збереження: ' + (ex?.message || ex);
}
function alertErr(ex) { console.warn(ex); window.alert(errText(ex)); }

// ---------- auth / admin ----------
onAuthStateChanged(auth, async u => {
  isAdmin = false;
  if (u) {
    try { isAdmin = (await getDoc(doc(db, 'admins', u.uid))).exists(); } catch { isAdmin = false; }
  }
  document.getElementById('nf-add')?.classList.toggle('hidden', !isAdmin);
  document.getElementById('nf-admin-note')?.classList.toggle('hidden', !isAdmin);
  render();
});

load();
