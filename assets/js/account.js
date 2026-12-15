// Особистий кабінет Sneakers Evolution
// Профіль зберігається локально (на пристрої) і, якщо у Firebase увімкнено Firestore,
// автоматично синхронізується в колекції users/{uid}.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  GoogleAuthProvider, signInWithPopup, signInWithRedirect, signOut, updateProfile, sendPasswordResetEmail
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import firebaseConfig from '../../firebase-config.js';

const $ = id => document.getElementById(id);
const FAV_KEY = 'se-favorites', FAV_TS = 'se-favorites-ts', SESSION_KEY = 'se-session', THEME_KEY = 'se-theme';

const MODELS = {
  'Air Jordan 1':          { img: 'images/icons/jordan.jpg', brand: 'Jordan' },
  'Chuck Taylor All Star': { img: 'images/icons/Chuck Taylor All Star.jpg', brand: 'Converse' },
  'Nike Air Max 1':        { img: 'images/icons/Nike Air Max 1.jpg', brand: 'Nike' },
  'Adidas Superstar':      { img: 'images/icons/Adidas Superstar.jpg', brand: 'Adidas' },
  'Puma Suede':            { img: 'images/icons/Puma Suede.jpg', brand: 'Puma' },
  'Nike Air Force 1':      { img: 'images/icons/Nike Air Force 1.jpg', brand: 'Nike' }
};
// Avatar presets: the six original photos (before the extended catalog is merged in).
const PRESETS = Object.entries(MODELS).map(([name, m]) => ({ name, src: m.img }));
(window.SE_MODELS || []).forEach(m => { MODELS[m.name] = { img: m.img, brand: m.brand, fallback: m.fallback }; });
const LEVELS = [
  { min: 0, name: 'Новачок' },
  { min: 2, name: 'Колекціонер' },
  { min: 4, name: 'Снікерхед' },
  { min: 6, name: 'Легенда' }
];

let auth, db = null, cloud = false, user = null, profile = {}, mode = 'login';

// ---------- helpers ----------
const show = (el, on = true) => el.classList.toggle('hidden', !on);
function toast(text) {
  const t = $('toast'); t.textContent = text; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600);
}
function authStatus(text, ok = false) {
  const s = $('auth-status'); s.textContent = text; s.classList.toggle('ok', ok); show(s, !!text);
}
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('timeout')), ms))]);
const readFavs = () => { try { return JSON.parse(localStorage.getItem(FAV_KEY) || '[]'); } catch { return []; } };
const writeFavs = (list, ts = Date.now()) => { localStorage.setItem(FAV_KEY, JSON.stringify(list)); localStorage.setItem(FAV_TS, String(ts)); };
const localKey = () => `se-profile-${user.uid}`;

function initialsAvatar(name, seed) {
  const letters = (name || '?').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?';
  let h = 0; for (const c of seed || name) h = (h * 31 + c.charCodeAt(0)) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h},75%,55%)"/><stop offset="1" stop-color="hsl(${(h + 40) % 360},80%,42%)"/></linearGradient></defs><rect width="120" height="120" fill="url(#g)"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-size="46" font-weight="700" fill="#fff">${letters.replace(/[<&>]/g, '')}</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
const displayName = () => profile.name || user?.displayName || (user?.email || '').split('@')[0] || 'Снікерхед';
const avatarSrc = () => profile.avatar || user?.photoURL || initialsAvatar(displayName(), user?.uid);

function translateError(e) {
  const c = e?.code || '';
  if (c.includes('email-already-in-use')) return 'Ця електронна адреса вже зареєстрована. Спробуй увійти.';
  if (c.includes('weak-password')) return 'Пароль має містити щонайменше 6 символів.';
  if (c.includes('invalid-email')) return 'Перевір правильність електронної адреси.';
  if (c.includes('missing-password')) return 'Введи пароль.';
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found')) return 'Неправильна пошта або пароль.';
  if (c.includes('too-many-requests')) return 'Забагато спроб. Спробуй трохи пізніше.';
  if (c.includes('unauthorized-domain')) return 'Вхід з цієї адреси ще не дозволено в налаштуваннях Firebase.';
  if (c.includes('network-request-failed')) return 'Перевір підключення до інтернету.';
  if (c.includes('popup-closed') || c.includes('cancelled-popup')) return 'Вікно входу через Google було закрито.';
  return 'Не вдалося виконати дію. Спробуй ще раз.';
}

// ---------- profile storage ----------
async function loadProfile() {
  profile = {};
  try { profile = JSON.parse(localStorage.getItem(localKey()) || '{}'); } catch {}
  cloud = false;
  if (db) {
    try {
      const snap = await withTimeout(getDoc(doc(db, 'users', user.uid)), 5000);
      cloud = true;
      if (snap.exists()) {
        const remote = snap.data();
        if ((remote.updatedAt || 0) > (profile.updatedAt || 0)) profile = { ...profile, ...remote };
        // favorites: the newer side wins
        const localTs = Number(localStorage.getItem(FAV_TS) || 0);
        if (Array.isArray(remote.favorites) && (remote.favoritesTs || 0) > localTs) writeFavs(remote.favorites, remote.favoritesTs);
      }
    } catch { cloud = false; }
  }
  localStorage.setItem(localKey(), JSON.stringify(profile));
  if (cloud) pushCloud();
}
async function saveProfile(patch) {
  profile = { ...profile, ...patch, updatedAt: Date.now() };
  localStorage.setItem(localKey(), JSON.stringify(profile));
  syncSession();
  if (cloud) await pushCloud();
}
async function pushCloud() {
  try {
    await withTimeout(setDoc(doc(db, 'users', user.uid), {
      ...profile, favorites: readFavs(), favoritesTs: Number(localStorage.getItem(FAV_TS) || 0)
    }, { merge: true }), 6000);
  } catch { cloud = false; renderSync(); }
}
function syncSession() {
  if (!user) localStorage.removeItem(SESSION_KEY);
  else localStorage.setItem(SESSION_KEY, JSON.stringify({ name: displayName(), avatar: avatarSrc() }));
  window.dispatchEvent(new Event('se-session'));
}

// ---------- rendering ----------
function render() {
  $('avatar').src = avatarSrc();
  $('profile-name').textContent = displayName();
  $('profile-email').textContent = user.email || '';
  const created = user.metadata?.creationTime ? new Date(user.metadata.creationTime) : new Date();
  $('since-badge').textContent = 'З нами з ' + created.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' });
  $('stat-days').textContent = Math.max(1, Math.ceil((Date.now() - created) / 864e5));

  const favs = readFavs();
  $('stat-favs').textContent = favs.length;
  const counts = {};
  favs.forEach(f => { const b = MODELS[f.name]?.brand; if (b) counts[b] = (counts[b] || 0) + 1; });
  const topBrand = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
  $('stat-brand').textContent = profile.brand || topBrand || '—';

  const lvlIndex = LEVELS.reduce((i, l, idx) => favs.length >= l.min ? idx : i, 0);
  const lvl = LEVELS[lvlIndex], next = LEVELS[lvlIndex + 1];
  $('level-badge').textContent = '🏆 ' + lvl.name;
  if (next) {
    const left = next.min - favs.length;
    $('level-next').textContent = `До рівня «${next.name}»: ще ${left} ${left === 1 ? 'модель' : left < 5 ? 'моделі' : 'моделей'}`;
    $('level-bar').style.width = Math.round(((favs.length - lvl.min) / (next.min - lvl.min)) * 100) + '%';
  } else {
    $('level-next').textContent = 'Максимальний рівень — ти справжня легенда!';
    $('level-bar').style.width = '100%';
  }

  $('p-name').value = profile.name || user.displayName || '';
  $('p-city').value = profile.city || '';
  $('p-brand').value = profile.brand || '';
  $('p-size').value = profile.size || '';
  $('p-bio').value = profile.bio || '';
  $('bio-count').textContent = $('p-bio').value.length;

  renderFavs(favs);
  renderSync();
  show($('s-reset-row'), user.providerData.some(p => p.providerId === 'password'));
}
function renderFavs(favs = readFavs()) {
  const grid = $('favs-grid'); grid.replaceChildren();
  show($('favs-empty'), favs.length === 0);
  favs.forEach(f => {
    const card = document.createElement('article'); card.className = 'acc-fav';
    const img = document.createElement('img');
    img.src = MODELS[f.name]?.img || 'images/bg.jpg'; img.alt = f.name; img.loading = 'lazy';
    img.addEventListener('error', () => { img.src = MODELS[f.name]?.fallback || 'images/bg.jpg'; }, { once: true });
    const body = document.createElement('div'); body.className = 'acc-fav-body';
    const h = document.createElement('h3'); h.textContent = f.name;
    const y = document.createElement('p'); y.className = 'acc-muted'; y.textContent = [MODELS[f.name]?.brand, f.year].filter(Boolean).join(' · ');
    const rm = document.createElement('button'); rm.type = 'button'; rm.className = 'acc-fav-remove'; rm.textContent = 'Прибрати';
    rm.setAttribute('aria-label', 'Прибрати ' + f.name + ' з обраного');
    rm.onclick = async () => {
      writeFavs(readFavs().filter(x => x.key !== f.key));
      render(); toast('Модель прибрано з обраного');
      if (cloud) pushCloud();
    };
    body.append(h, y, rm); card.append(img, body); grid.append(card);
  });
}
function renderSync() {
  $('s-sync').textContent = cloud
    ? '☁️ Профіль і обране синхронізуються між твоїми пристроями.'
    : '💾 Профіль зберігається на цьому пристрої. Ім\'я синхронізується з акаунтом.';
}
function setView(name) {
  show($('view-loading'), name === 'loading');
  show($('view-auth'), name === 'auth');
  show($('view-profile'), name === 'profile');
}

// ---------- avatar ----------
function buildPresets() {
  const wrap = $('avatar-presets');
  PRESETS.forEach(p => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'acc-preset';
    b.setAttribute('aria-label', 'Аватар ' + p.name);
    const img = document.createElement('img'); img.src = p.src; img.alt = '';
    b.append(img);
    b.onclick = async () => { await saveProfile({ avatar: p.src }); render(); $('avatar-dialog').close(); toast('Аватар оновлено'); };
    wrap.append(b);
  });
}
function fileToAvatar(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('Це не зображення'));
    if (file.size > 15 * 1024 * 1024) return reject(new Error('Файл завеликий (максимум 15 МБ)'));
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const size = 256, s = Math.min(img.width, img.height);
      const c = document.createElement('canvas'); c.width = c.height = size;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.86));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Не вдалося прочитати фото')); };
    img.src = url;
  });
}

// ---------- auth UI ----------
function setMode(m) {
  mode = m;
  $('tab-login').setAttribute('aria-selected', String(m === 'login'));
  $('tab-signup').setAttribute('aria-selected', String(m === 'signup'));
  show($('field-name'), m === 'signup');
  show($('forgot'), m === 'login');
  $('auth-submit').textContent = m === 'login' ? 'Увійти' : 'Створити акаунт';
  $('password').autocomplete = m === 'login' ? 'current-password' : 'new-password';
  authStatus('');
}
function busy(btn, on) { btn.disabled = on; btn.classList.toggle('is-busy', on); }

function wireUi() {
  // mobile menu
  const nav = document.querySelector('.acc-header nav'), mt = document.querySelector('.acc-header .mobile-toggle');
  mt.onclick = () => { const open = nav.classList.toggle('open'); mt.setAttribute('aria-expanded', String(open)); };

  $('tab-login').onclick = () => setMode('login');
  $('tab-signup').onclick = () => setMode('signup');
  $('toggle-password').onclick = () => {
    const p = $('password'); p.type = p.type === 'password' ? 'text' : 'password';
    $('toggle-password').setAttribute('aria-label', p.type === 'password' ? 'Показати пароль' : 'Сховати пароль');
  };
  $('auth-form').onsubmit = async e => {
    e.preventDefault();
    const email = $('email').value.trim(), pass = $('password').value, btn = $('auth-submit');
    if (!email || !pass) return authStatus('Заповни пошту та пароль.');
    busy(btn, true); authStatus('');
    try {
      if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email, pass);
        const name = $('name').value.trim();
        if (name) { await updateProfile(cred.user, { displayName: name }); }
      } else {
        await signInWithEmailAndPassword(auth, email, pass);
      }
    } catch (err) { authStatus(translateError(err)); }
    finally { busy(btn, false); }
  };
  $('forgot').onclick = async () => {
    const email = $('email').value.trim();
    if (!email) return authStatus('Введи пошту вище, і ми надішлемо лист для відновлення пароля.');
    try { await sendPasswordResetEmail(auth, email); authStatus('Лист для відновлення пароля надіслано на ' + email, true); }
    catch (err) { authStatus(translateError(err)); }
  };
  $('google').onclick = async () => {
    authStatus('');
    try { await signInWithPopup(auth, new GoogleAuthProvider()); }
    catch (err) {
      if ((err?.code || '').includes('popup-blocked')) return signInWithRedirect(auth, new GoogleAuthProvider());
      authStatus(translateError(err));
    }
  };

  // profile tabs
  document.querySelectorAll('.acc-tabs-wide [role=tab]').forEach(t => t.onclick = () => {
    document.querySelectorAll('.acc-tabs-wide [role=tab]').forEach(x => {
      x.setAttribute('aria-selected', String(x === t)); show($(x.dataset.panel), x === t);
    });
  });
  $('p-bio').oninput = () => { $('bio-count').textContent = $('p-bio').value.length; };
  $('profile-form').onsubmit = async e => {
    e.preventDefault();
    const name = $('p-name').value.trim();
    await saveProfile({
      name, city: $('p-city').value.trim(), brand: $('p-brand').value,
      size: $('p-size').value, bio: $('p-bio').value.trim()
    });
    if (name && name !== user.displayName) { try { await updateProfile(user, { displayName: name }); } catch {} }
    render();
    const st = $('profile-status'); st.textContent = '✓ Збережено'; setTimeout(() => st.textContent = '', 2500);
  };

  // avatar
  buildPresets();
  $('avatar-btn').onclick = () => $('avatar-dialog').showModal();
  $('avatar').onclick = () => $('avatar-dialog').showModal();
  $('avatar-file').onchange = async e => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    try { const data = await fileToAvatar(file); await saveProfile({ avatar: data }); render(); $('avatar-dialog').close(); toast('Фото профілю оновлено'); }
    catch (err) { toast(err.message); }
  };
  $('avatar-reset').onclick = async () => { await saveProfile({ avatar: '' }); render(); $('avatar-dialog').close(); toast('Фото прибрано'); };
  $('avatar-dialog').addEventListener('click', e => { if (e.target === $('avatar-dialog')) $('avatar-dialog').close(); });

  // settings
  $('s-theme').onclick = () => document.getElementById('se-theme-toggle')?.click();
  $('s-reset').onclick = async () => {
    try { await sendPasswordResetEmail(auth, user.email); toast('Лист для зміни пароля надіслано на ' + user.email); }
    catch (err) { toast(translateError(err)); }
  };
  $('s-logout').onclick = async () => { await signOut(auth); toast('Ти вийшов з акаунта'); };

  // favorites changed in another tab
  window.addEventListener('storage', e => { if (user && (e.key === FAV_KEY)) render(); });
}

// ---------- start ----------
wireUi();
try {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  try { db = getFirestore(app); } catch { db = null; }
  onAuthStateChanged(auth, async u => {
    user = u;
    if (!u) { profile = {}; syncSession(); setView('auth'); return; }
    setView('loading');
    await loadProfile();
    syncSession(); render(); setView('profile');
    if (location.hash === '#favorites') $('ptab-favs').click();
    if (db) getDoc(doc(db, 'admins', u.uid)).then(s => show($('s-admin-row'), s.exists())).catch(() => {});
  });
} catch (e) {
  setView('auth');
  authStatus('Не вдалося підключити авторизацію. Перевір інтернет і перезавантаж сторінку.');
}
