/* ============================================================
 * 幸福日记 · 单页应用
 * 内容在浏览器里用密码加密（PBKDF2 + AES-256-GCM）后，
 * 通过 GitHub 接口存进你自己的仓库；网页本身托管在 GitHub Pages。
 * ============================================================ */

/* ---------- 基础工具 ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const CONFIG = (() => {
  const c = window.HD_CONFIG || {};
  const h = location.hostname || '';
  let owner = c.owner || '';
  let repo = c.repo || '';
  if (!c.owner && h.endsWith('.github.io')) {
    owner = h.slice(0, -'.github.io'.length);
    const first = location.pathname.split('/').filter(Boolean)[0];
    repo = first || `${owner}.github.io`;
  }
  return { owner, repo, apiBase: (c.apiBase || 'https://api.github.com').replace(/\/$/, '') };
})();

const SITE_TITLE = '马小鲜的幸福日记';
const KDF_ITERATIONS = 310000;
const LS = { pw: 'hd_pw_v1', token: 'hd_token_v1' };

const MOODS = [
  { emoji: '🥰', label: '心动' }, { emoji: '😊', label: '开心' }, { emoji: '😌', label: '平静' }, { emoji: '🤤', label: '好馋' },
  { emoji: '😴', label: '困困' }, { emoji: '🥺', label: '委屈' }, { emoji: '😤', label: '气气' }, { emoji: '🤒', label: '不舒服' },
];

const STICKER_GROUPS = [
  { group: '爱意', items: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🩷', '💖', '💗', '💓', '💞', '💕', '💘', '💝', '😍', '🥰', '😘', '💋', '🫶', '👩‍❤️‍👨'] },
  { group: '心情', items: ['😊', '😄', '🤣', '😌', '🥺', '😭', '😤', '🤯', '😴', '🤤', '😋', '🫠', '🤗', '😎', '🥳', '😇'] },
  { group: '日常', items: ['☀️', '🌙', '⭐', '🌈', '☁️', '🌧️', '❄️', '🔥', '✨', '🎈', '🎂', '🎁', '💐', '🌷', '🌸', '🍀'] },
  { group: '吃喝', items: ['🍚', '🍜', '🍲', '🍰', '🧁', '🍦', '🍉', '🍓', '🥘', '🍢', '🧋', '☕', '🍺', '🥂', '🍫', '🍿'] },
  { group: '小动物', items: ['🐱', '🐶', '🐰', '🐻', '🐼', '🦊', '🐷', '🐥', '🐧', '🦔', '🐳', '🦢'] },
  { group: '一起做的事', items: ['🏠', '🚗', '✈️', '🎡', '🎬', '🎮', '📷', '🛋️', '🛍️', '🏕️', '🌊', '🎆', '🛏️', '🍳', '📚', '🎵'] },
];

const ICON = {
  heart: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
  pencil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
  lock: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
  comment: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>',
};

/* ---------- 小函数 ---------- */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad2 = (n) => String(n).padStart(2, '0');
const ymdLocal = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

function dateInfo(entryDate) {
  const [y, m, d] = String(entryDate || '').split('-').map(Number);
  const dt = new Date(y || 2000, (m || 1) - 1, d || 1);
  return { month: m, day: d, weekday: WEEKDAYS[dt.getDay()], isToday: entryDate === ymdLocal() };
}

function daysTogether(anniversary) {
  if (!anniversary) return null;
  const [y, m, d] = String(anniversary).split('-').map(Number);
  if (!y || !m || !d) return null;
  const now = new Date();
  const a = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const b = Date.UTC(y, m - 1, d);
  return Math.floor((a - b) / 86400000) + 1;
}

function uid(prefix = '') {
  const b = crypto.getRandomValues(new Uint8Array(5));
  return prefix + Date.now().toString(36) + Array.from(b, (x) => (x % 36).toString(36)).join('');
}

function bytesToB64(bytes) {
  let s = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) s += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  return btoa(s);
}
function b64ToBytes(b64) {
  const s = atob(String(b64 || '').replace(/\s+/g, ''));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

/* ---------- 状态 ---------- */
const state = {
  meta: null,
  key: null,
  data: null,
  token: localStorage.getItem(LS.token) || '',
  branch: 'main',
  blobUrls: new Map(),
  photoLoading: new Map(),
  initialized: false,
};

const root = () => document.getElementById('root');
const modalRoot = () => document.getElementById('modal-root');
const toastRoot = () => document.getElementById('toast-root');

/* ---------- 加密 ---------- */
const te = new TextEncoder();
const td = new TextDecoder();

async function deriveKey(password, saltBytes, iterations) {
  const baseKey = await crypto.subtle.importKey('raw', te.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: saltBytes, iterations, hash: 'SHA-256' },
    baseKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
  );
}

async function encryptBytes(key, plain) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));
  const out = new Uint8Array(12 + ct.length);
  out.set(iv, 0); out.set(ct, 12);
  return out;
}

async function decryptBytes(key, packed) {
  const iv = packed.slice(0, 12);
  const body = packed.slice(12);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, body);
  return new Uint8Array(pt);
}

const encryptJson = async (key, obj) => encryptBytes(key, te.encode(JSON.stringify(obj)));
const decryptJson = async (key, bytes) => JSON.parse(td.decode(await decryptBytes(key, bytes)));

/* ---------- GitHub 接口 ---------- */
class GhError extends Error {
  constructor(status, message) { super(message); this.name = 'GhError'; this.status = status; }
}

async function gh(method, path, body) {
  const headers = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  if (state.token) headers.Authorization = 'Bearer ' + state.token;
  let payload;
  if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  let res;
  try { res = await fetch(CONFIG.apiBase + path, { method, headers, body: payload }); }
  catch (e) { throw new GhError(0, '网络连不上 GitHub，检查一下网络'); }
  if (!res.ok) {
    let msg = '';
    try { const j = await res.json(); msg = j && j.message ? j.message : ''; } catch (e) {}
    throw new GhError(res.status, msg || `GitHub 接口出错（${res.status}）`);
  }
  if (res.status === 204) return null;
  return res.json();
}

const repoBase = () => `/repos/${CONFIG.owner}/${CONFIG.repo}`;

async function fetchRepoInfo() {
  const info = await gh('GET', repoBase());
  state.branch = info.default_branch || 'main';
  if (info.permissions && info.permissions.push === false) {
    throw new GhError(403, '这个令牌没有写入权限，请确认 Contents 权限为 Read and write');
  }
  return info;
}

async function apiReadFile(path) {
  const j = await gh('GET', `${repoBase()}/contents/${path}?ref=${encodeURIComponent(state.branch)}&t=${Date.now()}`);
  if (!j || typeof j.content !== 'string') throw new GhError(404, '文件读取失败');
  return b64ToBytes(j.content);
}

// 照片等静态加密文件：先试 Pages（快），拿不到再用接口
async function readAsset(path) {
  try {
    const res = await fetch(`./${path}`, { cache: 'no-store' });
    if (res.ok) return new Uint8Array(await res.arrayBuffer());
    if (res.status !== 404 || !state.token) throw Object.assign(new Error('HTTP ' + res.status), { status: res.status });
  } catch (e) {
    if (!state.token) throw e;
  }
  return apiReadFile(path);
}

// 写作者有令牌时，diary 直接走接口拿最新（Pages 重新发布有延迟）
async function readDiaryBytes() {
  if (state.token) {
    try { return await apiReadFile('data/diary.enc'); }
    catch (e) {
      if (!(e instanceof GhError) || (e.status !== 404 && e.status !== 401 && e.status !== 403)) throw e;
    }
  }
  const res = await fetch('./data/diary.enc', { cache: 'no-store' });
  if (!res.ok) throw Object.assign(new Error('读取日记失败（' + res.status + '）'), { status: res.status });
  return new Uint8Array(await res.arrayBuffer());
}

async function commitFiles(files, message, onProgress) {
  const base = repoBase();
  const ref = await gh('GET', `${base}/git/ref/heads/${state.branch}`);
  const parentSha = ref.object.sha;
  const parent = await gh('GET', `${base}/git/commits/${parentSha}`);
  const treeEntries = [];
  for (let i = 0; i < files.length; i++) {
    const blob = await gh('POST', `${base}/git/blobs`, { content: bytesToB64(files[i].bytes), encoding: 'base64' });
    treeEntries.push({ path: files[i].path, mode: '100644', type: 'blob', sha: blob.sha });
    if (onProgress) onProgress(i + 1, files.length);
    if (i % 6 === 5) await new Promise((r) => setTimeout(r, 0));
  }
  const tree = await gh('POST', `${base}/git/trees`, { base_tree: parent.tree.sha, tree: treeEntries });
  const commit = await gh('POST', `${base}/git/commits`, { message, tree: tree.sha, parents: [parentSha] });
  await gh('PATCH', `${base}/git/refs/heads/${state.branch}`, { sha: commit.sha, force: false });
  return commit.sha;
}

// 修改 state.data 并提交；遇到另一台设备同时写入（422）时拉最新数据重放修改
async function saveDataChange(mutator, newFiles = [], message = '更新日记') {
  for (let attempt = 0; attempt < 3; attempt++) {
    mutator(state.data);
    const diaryBytes = await encryptJson(state.key, state.data);
    try {
      await commitFiles([{ path: 'data/diary.enc', bytes: diaryBytes }, ...newFiles], message);
      return;
    } catch (e) {
      if (e instanceof GhError && (e.status === 422 || e.status === 409) && attempt < 2) {
        state.data = normalizeData(await decryptJson(state.key, await apiReadFile('data/diary.enc')));
        continue;
      }
      throw e;
    }
  }
}

function friendlyError(e) {
  if (e instanceof GhError) {
    if (e.status === 401) return '令牌无效或已过期，请到设置里更换令牌';
    if (e.status === 403) return '令牌没有写入权限（Contents 需要 Read and write），或调用太频繁';
    if (e.status === 404) return '找不到仓库或文件，请检查仓库名和令牌权限';
    if (e.status === 409 || e.status === 422) return '另一台设备刚好也在写，请再试一次';
    if (e.status === 0) return e.message;
    return e.message || 'GitHub 出错了';
  }
  return (e && e.message) || String(e);
}

/* ---------- 数据模型 ---------- */
function normalizeSettings(s) {
  s = s || {};
  return {
    siteName: s.siteName || '我们',
    nameA: s.nameA || '我',
    nameB: s.nameB || 'TA',
    anniversary: typeof s.anniversary === 'string' ? s.anniversary.slice(0, 10) : '',
  };
}

function normalizeData(d) {
  d = d || {};
  const entries = (Array.isArray(d.entries) ? d.entries : []).map((e) => ({
    ...e,
    comments: Array.isArray(e.comments) ? e.comments : [],
  }));
  return { v: 1, settings: normalizeSettings(d.settings), entries };
}

function fmtDateTime(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const now = new Date();
  const md = `${d.getMonth() + 1}月${d.getDate()}日 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  return d.getFullYear() === now.getFullYear() ? md : `${d.getFullYear()}年${md}`;
}

function computeStats(data) {
  const total = data.entries.length;
  const dates = new Set(data.entries.map((e) => e.entryDate));
  const map = new Map();
  for (const e of data.entries) { const k = e.authorName || '?'; map.set(k, (map.get(k) || 0) + 1); }
  const byAuthor = Array.from(map, ([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  return { total, days: dates.size, byAuthor };
}

function groupEntries(entries) {
  const sorted = [...entries].sort((a, b) => {
    if (a.entryDate !== b.entryDate) return a.entryDate < b.entryDate ? 1 : -1;
    return String(a.createdAt) < String(b.createdAt) ? 1 : -1;
  });
  const groups = [];
  for (const e of sorted) {
    let g = groups[groups.length - 1];
    if (!g || g.date !== e.entryDate) { g = { date: e.entryDate, items: [] }; groups.push(g); }
    g.items.push(e);
  }
  return groups;
}

/* ---------- Toast & Modal ---------- */
function toast(msg, kind = '') {
  const el = document.createElement('div');
  el.className = 'toast' + (kind ? ' ' + kind : '');
  el.textContent = msg;
  toastRoot().appendChild(el);
  setTimeout(() => { el.style.transition = 'opacity .3s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 320); }, 2600);
}

const modalState = { overlay: null, onClose: null };

function showModal(cardHtml, opts = {}) {
  closeModal();
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `<div class="modal-card ${opts.size || ''}" role="dialog" aria-modal="true">${cardHtml}</div>`;
  modalRoot().appendChild(overlay);
  overlay.addEventListener('mousedown', (e) => {
    if (e.target === overlay && opts.dismissable !== false) { const cb = modalState.onClose; closeModal(); if (cb) cb(); }
  });
  overlay.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => { const cb = modalState.onClose; closeModal(); if (cb) cb(); }));
  modalState.overlay = overlay;
  modalState.onClose = opts.onClose || null;
  return overlay;
}

function closeModal() {
  if (modalState.overlay) modalState.overlay.remove();
  modalState.overlay = null; modalState.onClose = null;
}

/* ---------- 照片加载（解密） ---------- */
async function getPhotoUrl(id, mime = 'image/webp') {
  if (state.blobUrls.has(id)) return state.blobUrls.get(id);
  if (!state.photoLoading.has(id)) {
    state.photoLoading.set(id, (async () => {
      const enc = await readAsset(`data/photos/${id}.enc`);
      const plain = await decryptBytes(state.key, enc);
      const blob = new Blob([plain], { type: mime || 'image/webp' });
      const url = URL.createObjectURL(blob);
      state.blobUrls.set(id, url);
      return url;
    })());
  }
  try { return await state.photoLoading.get(id); }
  catch (e) { state.photoLoading.delete(id); throw e; }
}

let photoObserver = null;

function setupPhotoObserver() {
  if (photoObserver) photoObserver.disconnect();
  if (!('IntersectionObserver' in window)) { hydratePhotoImgs(document); return; }
  photoObserver = new IntersectionObserver((list) => {
    for (const en of list) {
      if (en.isIntersecting) { photoObserver.unobserve(en.target); loadPhotoInto(en.target); }
    }
  }, { rootMargin: '400px 0px' });
  $$('img[data-photo-src]', root()).forEach((img) => photoObserver.observe(img));
}

async function loadPhotoInto(img) {
  if (img.dataset.loading) return; img.dataset.loading = '1';
  try {
    const url = await getPhotoUrl(img.dataset.photoSrc, img.dataset.mime || 'image/webp');
    img.src = url;
  } catch (e) {
    const f = img.closest('.photo-frame') || img.closest('.edit-photo');
    if (f) f.classList.add('img-failed');
  }
}

function hydratePhotoImgs(container) {
  $$('img[data-photo-src]', container).forEach((img) => loadPhotoInto(img));
}

/* ---------- 灯箱 ---------- */
let lightboxEl = null;
async function openLightbox(photoId, mime) {
  try {
    const url = await getPhotoUrl(photoId, mime || 'image/webp');
    closeLightbox();
    const el = document.createElement('div');
    el.className = 'lightbox';
    el.innerHTML = `<img alt="照片大图" src="${url}"><button type="button" class="lightbox-close" aria-label="关闭">${ICON.x}</button>`;
    el.addEventListener('click', closeLightbox);
    document.body.appendChild(el);
    lightboxEl = el;
  } catch (e) { toast('图片没加载出来，再点一次试试', 'error'); }
}
function closeLightbox() { if (lightboxEl) { lightboxEl.remove(); lightboxEl = null; } }

/* ============================================================
 * 锁屏
 * ============================================================ */
function docTitle(settings) {
  const n = settings && settings.siteName;
  return n ? `${n}的幸福日记` : SITE_TITLE;
}

function renderLockScreen() {
  document.title = SITE_TITLE;
  root().innerHTML = `
    <div class="gate-wrap">
      <div class="gate-card">
        <div class="gate-heart">${ICON.heart}</div>
        <p class="eyebrow">our little days</p>
        <h1 class="gate-title font-display">${esc(SITE_TITLE)}</h1>
        <p class="gate-sub">输入你们的密码，打开小家</p>
        <form id="unlock-form" novalidate>
          <input class="field" id="pw" type="password" placeholder="密码" autocomplete="current-password" autofocus>
          <label class="check-row"><input type="checkbox" id="remember" checked> 记住密码（只保存在这台设备）</label>
          <button class="btn-fill" id="unlock-btn" type="submit">打开</button>
          <p class="err-text" id="lock-err"></p>
        </form>
      </div>
    </div>`;
  const form = $('#unlock-form');
  const pwInput = $('#pw');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pw = pwInput.value;
    const err = $('#lock-err');
    if (!pw) { err.textContent = '先输入密码'; return; }
    const btn = $('#unlock-btn');
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> 正在打开…';
    err.textContent = '';
    try {
      const ok = await unlockWithPassword(pw, $('#remember').checked);
      if (!ok) { err.textContent = '密码不对，再试试'; btn.disabled = false; btn.textContent = '打开'; }
    } catch (ex) {
      err.textContent = '打开失败：' + friendlyError(ex);
      btn.disabled = false; btn.textContent = '打开';
    }
  });
}

async function unlockWithPassword(pw, remember) {
  const key = await deriveKey(pw, b64ToBytes(state.meta.salt), state.meta.iter || KDF_ITERATIONS);
  const bytes = await readDiaryBytes();
  let json;
  try { json = await decryptJson(key, bytes); } catch (e) { return false; }
  state.key = key;
  state.data = normalizeData(json);
  if (remember) localStorage.setItem(LS.pw, pw); else localStorage.removeItem(LS.pw);
  renderApp();
  return true;
}

/* ============================================================
 * 主界面
 * ============================================================ */
function entryCardHtml(entry, idx) {
  const rot = idx % 2 === 0 ? -0.35 : 0.35;
  const photos = entry.photos || [];
  const stickers = (entry.stickers || []).filter((s) => s && s.value);
  const dt = new Date(entry.createdAt);
  const time = isNaN(dt.getTime()) ? '' : `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
  let photosHtml = '';
  if (photos.length) {
    const single = photos.length === 1;
    photosHtml = `<div class="photo-grid${single ? ' single' : ''}">` + photos.map((p, i) => {
      const rotP = i % 2 === 0 ? -1.2 : 1.2;
      const ar = single && p.w && p.h ? ` style="aspect-ratio:${Number(p.w)}/${Number(p.h)}"` : '';
      const washiRot = i % 2 === 1 ? 3 : -4;
      return `<button type="button" class="polaroid photo-cell" data-action="view-photo" data-photo="${esc(String(p.id))}" data-mime="${esc(p.mime || 'image/webp')}" style="transform:rotate(${rotP}deg)" aria-label="查看大图">
        <span class="washi${i % 2 === 1 ? ' gold' : ''}" style="top:-10px;left:50%;transform:translateX(-50%) rotate(${washiRot}deg)" aria-hidden="true"></span>
        <span class="photo-frame"${ar}><img data-photo-src="${esc(String(p.id))}" data-mime="${esc(p.mime || 'image/webp')}" alt="${esc(entry.title || '')} 的照片" loading="lazy" decoding="async"></span>
      </button>`;
    }).join('') + '</div>';
  }
  const stickersHtml = stickers.length
    ? `<div class="card-stickers">${stickers.map((s) => `<span class="sticker-pop" role="img">${esc(s.value)}</span>`).join('')}</div>`
    : '';
  return `<article class="diary-card" data-entry-id="${esc(String(entry.id))}" style="transform:rotate(${rot}deg)">
    <div class="card-head">
      <h3 class="card-title font-display">${entry.mood ? `<span class="mood">${esc(entry.mood)}</span>` : ''}${esc(entry.title || '')}</h3>
      <div class="card-ops">
        <button type="button" data-action="edit-entry" data-id="${esc(String(entry.id))}" aria-label="编辑这篇日记" title="编辑">${ICON.pencil}</button>
        <button type="button" class="del" data-action="delete-entry" data-id="${esc(String(entry.id))}" aria-label="删除这篇日记" title="删除">${ICON.trash}</button>
      </div>
    </div>
    ${entry.content ? `<p class="card-content">${esc(entry.content)}</p>` : ''}
    ${photosHtml}
    ${stickersHtml}
    <footer class="card-foot"><span>${esc(entry.authorName || '')}</span><span>·</span><span>${time}</span></footer>
    <section class="card-comments" data-comments-for="${esc(String(entry.id))}">${commentsInnerHtml(entry)}</section>
  </article>`;
}

/* ---------- 评论 ---------- */
let commentDraft = null; // { entryId, authorName, targetName, content }

function commentItemHtml(entry, c) {
  return `<li class="comment-item" data-comment-id="${esc(String(c.id))}">
    <div class="comment-head">
      <span class="comment-who"><span class="comment-author">${esc(c.authorName || '')}</span><span class="comment-verb">评论</span><span class="comment-target">${esc(c.targetName || '')}</span></span>
      <time class="comment-time">${esc(fmtDateTime(c.createdAt))}</time>
      <button type="button" class="comment-del" data-action="delete-comment" data-id="${esc(String(entry.id))}" data-cid="${esc(String(c.id))}" aria-label="删除这条评论" title="删除评论">${ICON.x}</button>
    </div>
    <p class="comment-text">${esc(c.content || '')}</p>
  </li>`;
}

function commentFormHtml(entry) {
  const s = state.data.settings;
  const names = [s.nameA, s.nameB];
  const seg = (kind, cur) => names.map((n) => `<button type="button" class="${cur === n ? 'on' : ''}" data-comment-pick="${kind}" data-name="${esc(n)}">${esc(n)}</button>`).join('');
  return `<div class="comment-form" data-entry="${esc(String(entry.id))}">
    <div class="cf-row"><span class="cf-label">我是</span><div class="seg seg-sm">${seg('author', commentDraft.authorName)}</div></div>
    <div class="cf-row"><span class="cf-label">评论对象</span><div class="seg seg-sm">${seg('target', commentDraft.targetName)}</div></div>
    <textarea class="field comment-input" maxlength="500" placeholder="想对 ${esc(commentDraft.targetName)} 说点什么…">${esc(commentDraft.content || '')}</textarea>
    <div class="cf-actions">
      <button type="button" class="btn-stroke btn-sm" data-action="cancel-comment">取消</button>
      <button type="button" class="btn-fill btn-sm" data-action="submit-comment" data-id="${esc(String(entry.id))}">发出评论</button>
    </div>
  </div>`;
}

function commentsInnerHtml(entry) {
  const comments = entry.comments || [];
  const list = comments.length
    ? `<div class="comment-count">评论 · ${comments.length}</div><ul class="comment-list">${comments.map((c) => commentItemHtml(entry, c)).join('')}</ul>`
    : '';
  const form = commentDraft && String(commentDraft.entryId) === String(entry.id)
    ? commentFormHtml(entry)
    : `<button type="button" class="comment-add" data-action="open-comment" data-id="${esc(String(entry.id))}">${ICON.comment}<span>写评论</span></button>`;
  return list + form;
}

function refreshEntryComments(entryId) {
  const entry = state.data && state.data.entries.find((e) => String(e.id) === String(entryId));
  if (!entry) return;
  const id = String(entryId);
  const sel = (window.CSS && CSS.escape) ? `.card-comments[data-comments-for="${CSS.escape(id)}"]` : '.card-comments';
  const els = $$(sel);
  const sec = els.find((x) => x.dataset.commentsFor === id);
  if (sec) sec.innerHTML = commentsInnerHtml(entry);
}

function openCommentForm(entryId) {
  if (!state.token) { openTokenPrompt(() => openCommentForm(entryId)); return; }
  const entry = state.data.entries.find((e) => String(e.id) === String(entryId));
  if (!entry) return;
  const s = state.data.settings;
  const names = [s.nameA, s.nameB];
  const target = names.includes(entry.authorName) ? entry.authorName : s.nameB;
  const author = target === s.nameA ? s.nameB : s.nameA;
  commentDraft = { entryId: String(entryId), authorName: author, targetName: target, content: '' };
  refreshEntryComments(entryId);
  const ta = $('.comment-form .comment-input');
  if (ta) ta.focus();
}

function cancelCommentForm() {
  const id = commentDraft && commentDraft.entryId;
  commentDraft = null;
  if (id) refreshEntryComments(id);
}

async function submitComment(entryId) {
  if (!commentDraft || String(commentDraft.entryId) !== String(entryId)) return;
  const content = (commentDraft.content || '').trim();
  if (!content) { toast('写点什么再发吧', 'error'); const ta = $('.comment-form .comment-input'); if (ta) ta.focus(); return; }
  const comment = {
    id: uid('c'),
    authorName: commentDraft.authorName,
    targetName: commentDraft.targetName,
    content,
    createdAt: new Date().toISOString(),
  };
  const btn = $('.comment-form [data-action="submit-comment"]');
  if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> 发送中…'; }
  try {
    await saveDataChange((data) => {
      const entry = data.entries.find((e) => String(e.id) === String(entryId));
      if (!entry) return;
      if (!Array.isArray(entry.comments)) entry.comments = [];
      if (!entry.comments.some((c) => String(c.id) === comment.id)) entry.comments.push(comment);
    }, [], '评论日记');
    commentDraft = null;
    renderApp();
    toast('评论发好啦');
  } catch (e) {
    toast('评论发送失败：' + friendlyError(e), 'error');
    const b = $('.comment-form [data-action="submit-comment"]');
    if (b) { b.disabled = false; b.textContent = '发出评论'; }
  }
}

function confirmDeleteComment(entryId, commentId) {
  const entry = state.data.entries.find((e) => String(e.id) === String(entryId));
  if (!entry) return;
  const c = (entry.comments || []).find((x) => String(x.id) === String(commentId));
  if (!c) return;
  if (!state.token) { openTokenPrompt(() => confirmDeleteComment(entryId, commentId)); return; }
  const excerpt = (c.content || '').length > 50 ? (c.content || '').slice(0, 50) + '…' : (c.content || '');
  const o = showModal(`<div class="modal-head"><h2 class="font-display">要删掉这条评论吗？</h2>
    <p>「${esc(excerpt)}」删掉后就找不回来哦。</p></div>
    <div class="modal-foot">
      <button type="button" class="btn-stroke" data-close>再想想</button>
      <button type="button" class="btn-fill btn-danger" id="cc-del-yes">删掉吧</button>
    </div>`, { size: 'narrow' });
  const yes = $('#cc-del-yes', o);
  yes.addEventListener('click', async () => {
    yes.disabled = true; yes.innerHTML = '<span class="spinner"></span> 删除中…';
    try {
      await saveDataChange((data) => {
        const e = data.entries.find((x) => String(x.id) === String(entryId));
        if (e && Array.isArray(e.comments)) e.comments = e.comments.filter((x) => String(x.id) !== String(commentId));
      }, [], '删除评论');
      closeModal(); renderApp(); toast('已删除');
    } catch (e) { toast('删除失败：' + friendlyError(e), 'error'); yes.disabled = false; yes.textContent = '删掉吧'; }
  });
}

function emptyStateHtml() {
  return `<div class="empty-box">
    <svg viewBox="0 0 120 80" aria-hidden="true"><rect x="18" y="14" width="84" height="56" rx="4" fill="hsl(46 100% 99%)" stroke="hsl(35 26% 84%)" transform="rotate(-3 60 42)"/><rect x="22" y="18" width="76" height="10" rx="2" fill="hsl(6 70% 92%)" transform="rotate(-3 60 42)"/><path d="M40 44h40M40 54h26" stroke="hsl(35 26% 80%)" stroke-width="3" stroke-linecap="round" transform="rotate(-3 60 42)"/></svg>
    <h3 class="font-display">日记本还是空的</h3>
    <p>从今天的一顿饭、一次散步、一句晚安开始，写下你们的第一篇吧。</p>
    <button type="button" class="btn-fill" data-action="new-entry">写第一篇</button>
  </div>`;
}

function renderApp() {
  const d = state.data;
  const s = d.settings;
  document.title = docTitle(s);
  const stats = computeStats(d);
  const days = daysTogether(s.anniversary);
  const groups = groupEntries(d.entries);

  const statsHtml = stats.total > 0
    ? `一起写了 <b>${stats.total}</b> 篇日记，填满 <b>${stats.days}</b> 个日子${stats.byAuthor.length ? ' —— ' + stats.byAuthor.map((a) => `${esc(a.name)} ${a.count} 篇`).join('，') + '。' : '。'}`
    : '';

  const timelineHtml = groups.map((g, gi) => {
    const di = dateInfo(g.date);
    const isLast = gi === groups.length - 1;
    return `<section class="tl-section">
      ${isLast ? '' : '<span class="tl-spine" aria-hidden="true"></span>'}
      <span class="tl-dot" aria-hidden="true">${ICON.heart}</span>
      <div class="tl-body">
        <header class="tl-head">
          <h2 class="font-display">${di.month} 月 ${di.day} 日</h2>
          <span class="tl-weekday">${di.weekday}${di.isToday ? '<span class="tl-today">今天</span>' : ''}</span>
          <span class="tl-count">${g.items.length} 篇</span>
        </header>
        <div class="tl-cards">${g.items.map((e, i) => entryCardHtml(e, i)).join('')}</div>
      </div>
    </section>`;
  }).join('');

  root().innerHTML = `
    <header class="app-header">
      <div class="app-header-inner">
        <div class="brand">
          <span class="brand-title font-display">${esc(docTitle(s))}</span>
          <span class="brand-sub">${esc(s.siteName)}</span>
        </div>
        <div class="header-right">
          <div class="couple"><span class="name">${esc(s.nameA)}</span>${ICON.heart.replace('<svg ', '<svg class="heart" ')}<span class="name">${esc(s.nameB)}</span></div>
          ${days ? `<span class="day-badge">在一起的第 ${days} 天</span>` : ''}
          <button type="button" class="icon-btn" data-action="open-settings" aria-label="设置">${ICON.settings}</button>
        </div>
      </div>
    </header>
    <main class="app-main">
      <div class="hero">
        <p class="hero-eyebrow">our little days</p>
        <h1 class="hero-title font-display">日子很小，<br>幸福很大。</h1>
        ${statsHtml ? `<p class="hero-stats">${statsHtml}</p>` : ''}
      </div>
      ${groups.length ? `<div class="timeline">${timelineHtml}</div>` : emptyStateHtml()}
    </main>
    <button type="button" class="fab" data-action="new-entry" aria-label="记一笔">${ICON.pencil}<span>记一笔</span></button>`;

  setupPhotoObserver();
}

/* ============================================================
 * 编辑器（记一笔 / 改一改）
 * ============================================================ */
let composer = null;

function openComposer(mode, entryId) {
  if (!state.token) { openTokenPrompt(() => openComposer(mode, entryId)); return; }
  const s = state.data.settings;
  let base = null;
  if (mode === 'edit') { base = state.data.entries.find((e) => String(e.id) === String(entryId)); if (!base) return; }

  composer = {
    mode,
    entryId: base ? String(base.id) : null,
    createdAt: base ? base.createdAt : null,
    authorName: base ? base.authorName : s.nameB,
    entryDate: base ? base.entryDate : ymdLocal(),
    mood: base ? (base.mood || null) : null,
    title: base ? (base.title || '') : '',
    content: base ? (base.content || '') : '',
    photos: base ? (base.photos || []).map((p) => ({ id: String(p.id), w: p.w, h: p.h, mime: p.mime || 'image/webp' })) : [],
    stickers: base ? (base.stickers || []).filter((x) => x && x.value).map((x) => x.value) : [],
    newFiles: [],
    panelOpen: false,
    saving: false,
  };
  // 作者称呼如果不在设置里（比如旧数据），保底
  if (![s.nameA, s.nameB].includes(composer.authorName)) composer.authorName = s.nameB;

  const overlay = showModal(composerHtml(), { size: 'wide', onClose: () => { composer = null; } });
  bindComposer(overlay);
}

function composerHtml() {
  const s = state.data.settings;
  const c = composer;
  return `<div class="modal-head">
      <h2 class="font-display">${c.mode === 'edit' ? '改一改这篇日记' : '记一笔'}</h2>
      <p>${c.mode === 'edit' ? '把这一天改得更好看一点' : '一句话、几张照片、几个贴纸，就是一天'}</p>
    </div>
    <div class="modal-body">
      <div class="form-row">
        <div class="form-group">
          <span class="form-label">谁写的？</span>
          <div class="seg" id="c-author"></div>
        </div>
        <div class="form-group">
          <label class="form-label" for="c-date">日记日期</label>
          <input class="field" id="c-date" type="date" value="${esc(c.entryDate)}">
        </div>
      </div>
      <div class="form-group">
        <span class="form-label">心情</span>
        <div class="chip-row" id="c-moods"></div>
      </div>
      <div class="form-group">
        <label class="form-label" for="c-title">标题</label>
        <input class="field" id="c-title" type="text" maxlength="80" placeholder="给今天起个名字" value="${esc(c.title)}">
      </div>
      <div class="form-group">
        <label class="form-label" for="c-content">今天发生了什么？</label>
        <textarea class="field" id="c-content" placeholder="多写一点也没关系，比如今天吃到的那碗面，或者 TA 说的一句傻话……">${esc(c.content)}</textarea>
      </div>
      <div class="form-group">
        <span class="form-label" id="c-photos-label"></span>
        <div class="edit-photos" id="c-photos"></div>
        <input id="c-file" type="file" accept="image/*" multiple hidden>
      </div>
      <div class="form-group">
        <span class="form-label">贴点贴纸</span>
        <div class="chip-row" id="c-stickers"></div>
        <div class="emoji-panel" id="c-emoji-panel" hidden></div>
      </div>
    </div>
    <div class="modal-foot">
      <button type="button" class="btn-stroke" data-close>取消</button>
      <button type="button" class="btn-fill" id="c-save">${c.mode === 'edit' ? '保存修改' : '写进日记'}</button>
    </div>`;
}

function bindComposer(overlay) {
  const c = composer;
  const titleEl = $('#c-title', overlay), contentEl = $('#c-content', overlay), dateEl = $('#c-date', overlay), fileEl = $('#c-file', overlay);
  titleEl.addEventListener('input', () => { c.title = titleEl.value; });
  contentEl.addEventListener('input', () => { c.content = contentEl.value; });
  dateEl.addEventListener('change', () => { c.entryDate = dateEl.value; });
  fileEl.addEventListener('change', () => { addNewFiles(fileEl.files); fileEl.value = ''; });
  $('#c-save', overlay).addEventListener('click', saveComposer);
  refreshComposer();
}

function addNewFiles(fileList) {
  const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
  for (const f of files) {
    composer.newFiles.push({ tmpId: uid('p'), file: f, url: URL.createObjectURL(f) });
  }
  refreshComposer();
}

function composerAuthorHtml() {
  const s = state.data.settings;
  return [s.nameA, s.nameB].map((n) =>
    `<button type="button" class="${composer.authorName === n ? 'on' : ''}" data-c-author="${esc(n)}">${esc(n)}</button>`).join('');
}

function composerMoodHtml() {
  return MOODS.map((m) =>
    `<button type="button" class="chip${composer.mood === m.emoji ? ' on' : ''}" data-c-mood="${m.emoji}">${m.emoji} ${m.label}</button>`).join('');
}

function composerPhotosHtml() {
  const kept = composer.photos.map((p) =>
    `<div class="edit-photo"><img data-photo-src="${esc(p.id)}" data-mime="${esc(p.mime)}" alt="日记照片"><button type="button" class="rm" data-c-rm-keep="${esc(p.id)}" aria-label="移除照片">×</button></div>`).join('');
  const fresh = composer.newFiles.map((f) =>
    `<div class="edit-photo"><img src="${f.url}" alt="待上传照片"><button type="button" class="rm" data-c-rm-new="${esc(f.tmpId)}" aria-label="移除照片">×</button><span class="pending-tag">待保存</span></div>`).join('');
  return kept + fresh +
    `<label class="add-photo-tile" for="c-file">${ICON.plus}<span>加照片</span></label>`;
}

function composerStickersHtml() {
  const chips = composer.stickers.map((v, i) =>
    `<span class="chip on"><span>${esc(v)}</span><button type="button" class="x" data-c-rm-sticker="${i}" aria-label="移除贴纸">×</button></span>`).join('');
  return chips + `<button type="button" class="chip" data-c-toggle-panel="1">＋ 贴纸</button>`;
}

function composerEmojiPanelHtml() {
  return STICKER_GROUPS.map((g) =>
    `<p class="group-label">${esc(g.group)}</p><div class="emoji-grid">` +
    g.items.map((e) => `<button type="button" class="emoji-btn${composer.stickers.includes(e) ? ' on' : ''}" data-c-emoji="${e}">${e}</button>`).join('') +
    '</div>').join('');
}

function refreshComposer() {
  const o = modalState.overlay;
  if (!o || !composer) return;
  $('#c-author', o).innerHTML = composerAuthorHtml();
  $('#c-moods', o).innerHTML = composerMoodHtml();
  $('#c-photos-label', o).textContent = `照片（${composer.photos.length + composer.newFiles.length}）`;
  $('#c-photos', o).innerHTML = composerPhotosHtml();
  $('#c-stickers', o).innerHTML = composerStickersHtml();
  const panel = $('#c-emoji-panel', o);
  panel.hidden = !composer.panelOpen;
  if (composer.panelOpen) panel.innerHTML = composerEmojiPanelHtml();
  hydratePhotoImgs($('#c-photos', o));
}

function toggleSticker(em) {
  const i = composer.stickers.indexOf(em);
  if (i >= 0) composer.stickers.splice(i, 1); else composer.stickers.push(em);
  refreshComposer();
}

async function compressImage(file, maxDim = 1600, quality = 0.82) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error('图片读取失败：' + (file.name || '')));
      i.src = url;
    });
    const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
    const scale = Math.min(1, maxDim / Math.max(w0, h0));
    const w = Math.max(1, Math.round(w0 * scale)), h = Math.max(1, Math.round(h0 * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    let blob = await new Promise((r) => canvas.toBlob(r, 'image/webp', quality));
    let type = 'image/webp';
    if (!blob || blob.type !== 'image/webp') {
      blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', quality));
      type = 'image/jpeg';
    }
    if (!blob) throw new Error('照片压缩失败');
    return { blob, w, h, type };
  } finally { URL.revokeObjectURL(url); }
}

function setSaveButtonBusy(busy, label) {
  const o = modalState.overlay; if (!o) return;
  const btn = $('#c-save', o); if (!btn) return;
  btn.disabled = busy;
  if (busy) btn.innerHTML = `<span class="spinner"></span> ${esc(label || '保存中…')}`;
  else btn.textContent = composer && composer.mode === 'edit' ? '保存修改' : '写进日记';
}

async function saveComposer() {
  if (!composer || composer.saving) return;
  const c = composer;
  const title = (c.title || '').trim();
  if (!title) { toast('写个标题吧', 'error'); const el = $('#c-title', modalState.overlay); if (el) el.focus(); return; }
  if (!c.entryDate) { toast('选一下日记日期', 'error'); return; }
  c.saving = true;
  setSaveButtonBusy(true, '保存中…');
  try {
    const filesToCommit = [];
    const photosOut = c.photos.map((p) => ({ id: String(p.id), w: p.w, h: p.h, mime: p.mime || 'image/webp' }));
    const total = c.newFiles.length;
    let done = 0;
    for (const nf of c.newFiles) {
      done++;
      setSaveButtonBusy(true, `处理照片 ${done}/${total}…`);
      const { blob, w, h, type } = await compressImage(nf.file);
      const bytes = new Uint8Array(await blob.arrayBuffer());
      const enc = await encryptBytes(state.key, bytes);
      filesToCommit.push({ path: `data/photos/${nf.tmpId}.enc`, bytes: enc });
      photosOut.push({ id: nf.tmpId, w, h, mime: type });
      await new Promise((r) => setTimeout(r, 0));
    }
    setSaveButtonBusy(true, '上传中…');
    const isEdit = c.mode === 'edit';
    const entry = {
      id: isEdit ? c.entryId : uid('e'),
      entryDate: c.entryDate,
      title,
      content: (c.content || '').trim() || null,
      mood: c.mood || null,
      authorName: c.authorName,
      createdAt: isEdit ? (c.createdAt || new Date().toISOString()) : new Date().toISOString(),
      stickers: c.stickers.map((v) => ({ kind: 'emoji', value: v })),
      photos: photosOut,
    };
    await saveDataChange((data) => {
      const i = data.entries.findIndex((x) => String(x.id) === String(entry.id));
      if (i >= 0) data.entries[i] = { ...entry, comments: Array.isArray(data.entries[i].comments) ? data.entries[i].comments : [] };
      else data.entries.unshift({ ...entry, comments: [] });
    }, filesToCommit, isEdit ? '修改日记' : '写日记');
    c.newFiles.forEach((nf) => URL.revokeObjectURL(nf.url));
    composer = null;
    closeModal();
    renderApp();
    toast(isEdit ? '改好啦' : '记下来啦，以后慢慢翻');
  } catch (e) {
    toast('保存失败：' + friendlyError(e), 'error');
    if (composer) { composer.saving = false; setSaveButtonBusy(false); }
  }
}

/* ---------- 删除确认 ---------- */
function confirmDelete(entryId) {
  const entry = state.data.entries.find((e) => String(e.id) === String(entryId));
  if (!entry) return;
  if (!state.token) { openTokenPrompt(() => confirmDelete(entryId)); return; }
  const o = showModal(`
    <div class="modal-head"><h2 class="font-display">要删掉这篇日记吗？</h2>
    <p>「${esc(entry.title || '')}」和里面的照片会一起消失，找不回来哦。</p></div>
    <div class="modal-foot">
      <button type="button" class="btn-stroke" data-close>再想想</button>
      <button type="button" class="btn-fill btn-danger" id="del-yes">删掉吧</button>
    </div>`, { size: 'narrow' });
  const yes = $('#del-yes', o);
  yes.addEventListener('click', async () => {
    yes.disabled = true; yes.innerHTML = '<span class="spinner"></span> 删除中…';
    try {
      await saveDataChange((data) => { data.entries = data.entries.filter((x) => String(x.id) !== String(entryId)); }, [], '删除日记');
      closeModal(); renderApp(); toast('已删除');
    } catch (e) { toast('删除失败：' + friendlyError(e), 'error'); yes.disabled = false; yes.textContent = '删掉吧'; }
  });
}

/* ---------- 写入令牌提示 ---------- */
function openTokenPrompt(onDone) {
  const o = showModal(`
    <div class="modal-head"><h2 class="font-display">先填一下写入令牌</h2>
    <p>写日记要把内容提交到仓库 <b>${esc(CONFIG.owner)}/${esc(CONFIG.repo)}</b>，需要你 GitHub 账号生成的令牌（只授权这一个仓库）。令牌只保存在这台设备上。</p></div>
    <div class="modal-body">
      <div class="form-group"><input class="field" id="tp-token" type="password" placeholder="粘贴 github_pat_ 开头的令牌" autocomplete="off"></div>
      <p class="err-text" id="tp-err"></p>
    </div>
    <div class="modal-foot">
      <button type="button" class="btn-stroke" data-close>取消</button>
      <button type="button" class="btn-fill" id="tp-save">保存</button>
    </div>`, { size: 'narrow' });
  const btn = $('#tp-save', o), input = $('#tp-token', o), err = $('#tp-err', o);
  btn.addEventListener('click', async () => {
    const v = input.value.trim();
    if (!v) { err.textContent = '把令牌粘贴进来'; return; }
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> 验证中…';
    const old = state.token; state.token = v;
    try {
      await fetchRepoInfo();
      localStorage.setItem(LS.token, v);
      closeModal(); toast('令牌已保存');
      if (onDone) onDone();
    } catch (e) {
      state.token = old;
      err.textContent = friendlyError(e);
      btn.disabled = false; btn.textContent = '保存';
    }
  });
}

/* ---------- 设置 ---------- */
function openSettings() {
  const s = state.data.settings;
  const o = showModal(`
    <div class="modal-head"><h2 class="font-display">小家信息</h2><p>家名、你们俩的称呼、在一起的日子</p></div>
    <div class="modal-body">
      <div class="form-group"><label class="form-label" for="s-site">小家的名字</label><input class="field" id="s-site" value="${esc(s.siteName)}" maxlength="20"></div>
      <div class="form-row">
        <div class="form-group"><label class="form-label" for="s-a">你的称呼</label><input class="field" id="s-a" value="${esc(s.nameA)}" maxlength="12"></div>
        <div class="form-group"><label class="form-label" for="s-b">TA 的称呼</label><input class="field" id="s-b" value="${esc(s.nameB)}" maxlength="12"></div>
      </div>
      <div class="form-group"><label class="form-label" for="s-date">在一起的日子</label><input class="field" id="s-date" type="date" value="${esc(s.anniversary)}"></div>
      <hr class="divider">
      <div class="section-title">同步与安全</div>
      <div class="info-row"><span class="k">数据仓库</span><span class="v">${esc(CONFIG.owner)}/${esc(CONFIG.repo)}</span></div>
      <div class="info-row"><span class="k">写入令牌</span><span class="v">${state.token ? '已保存（仅本机）' : '未设置'}</span></div>
      <div class="form-group"><label class="form-label" for="s-token">${state.token ? '更换写入令牌' : '填写写入令牌'}</label><input class="field" id="s-token" type="password" placeholder="粘贴新令牌；不改就留空" autocomplete="off"></div>
      <p class="hint-text">密码只存在这台设备里（勾了“记住密码”时）。日记和照片都是先加密再上传，仓库里只有密文。</p>
    </div>
    <div class="modal-foot">
      <button type="button" class="btn-stroke btn-sm" id="s-lock" style="margin-right:auto">${ICON.lock} 锁定</button>
      <button type="button" class="btn-stroke" data-close>取消</button>
      <button type="button" class="btn-fill" id="s-save">保存</button>
    </div>`, { size: 'wide' });

  $('#s-lock', o).addEventListener('click', () => {
    closeModal();
    lockApp();
  });

  $('#s-save', o).addEventListener('click', async () => {
    const btn = $('#s-save', o);
    const next = {
      siteName: ($('#s-site', o).value || '').trim() || '我们',
      nameA: ($('#s-a', o).value || '').trim() || '我',
      nameB: ($('#s-b', o).value || '').trim() || 'TA',
      anniversary: $('#s-date', o).value || '',
    };
    const newToken = ($('#s-token', o).value || '').trim();
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> 保存中…';
    try {
      if (newToken) {
        const old = state.token; state.token = newToken;
        try { await fetchRepoInfo(); localStorage.setItem(LS.token, newToken); }
        catch (e) { state.token = old; throw e; }
      }
      state.data.settings = next;
      await saveDataChange((data) => { data.settings = next; }, [], '更新小家信息');
      closeModal(); renderApp(); toast('改好啦');
    } catch (e) {
      btn.disabled = false; btn.textContent = '保存';
      toast('保存失败：' + friendlyError(e), 'error');
    }
  });
}

function lockApp() {
  if (photoObserver) { photoObserver.disconnect(); photoObserver = null; }
  for (const url of state.blobUrls.values()) URL.revokeObjectURL(url);
  state.blobUrls.clear(); state.photoLoading.clear();
  state.key = null; state.data = null;
  localStorage.removeItem(LS.pw);
  renderLockScreen();
}

/* ============================================================
 * 初始化向导（第一次使用）
 * ============================================================ */
const wiz = { step: 1, pw: '', token: '', settings: null, entries: [], fileMap: null, photoStats: null, err: '', busy: false };

function renderWizard() {
  document.title = SITE_TITLE;
  root().innerHTML = `<div class="gate-wrap"><div class="gate-card">
    <div class="gate-heart">${ICON.heart}</div>
    <p class="eyebrow">our little days</p>
    <h1 class="gate-title font-display">${esc(SITE_TITLE)}</h1>
    <p class="gate-sub">第一次使用，先把小家搭起来（4 步）</p>
    <div class="wiz-steps">${[1, 2, 3, 4].map((i) => `<span class="wiz-dot${i <= wiz.step ? ' on' : ''}"></span>`).join('')}</div>
    <div id="wiz-body"></div>
  </div></div>`;
  renderWizardStep();
}

function setWizErr(msg) { const el = $('#wiz-err'); if (el) el.textContent = msg || ''; }

function renderWizardStep() {
  const body = $('#wiz-body');
  if (!body) return;
  if (wiz.step === 1) {
    body.innerHTML = `<div class="wiz-section">
      <h3>第 1 步 · 设置打开密码</h3>
      <p>这个密码用来加密日记和照片，只有知道它的人才能看到内容。它不会上传到任何地方，忘了就真的打不开了——请设一个长一点的（16 位以上，或 4 个不相关的词）。</p>
      <input class="field" id="wiz-pw1" type="password" placeholder="设置密码（至少 8 位）" autocomplete="new-password" value="${esc(wiz.pw)}">
      <input class="field" id="wiz-pw2" type="password" placeholder="再输一次" autocomplete="new-password">
      <p class="err-text" id="wiz-err"></p>
      <div class="wiz-actions"><button type="button" class="btn-fill" id="wiz-next">下一步</button></div>
    </div>`;
    $('#wiz-next').addEventListener('click', () => {
      const p1 = $('#wiz-pw1').value, p2 = $('#wiz-pw2').value;
      if (p1.length < 8) return setWizErr('密码至少 8 位，建议更长一些');
      if (p1 !== p2) return setWizErr('两次输入的不一样');
      wiz.pw = p1; wiz.step = 2; renderWizard();
    });
    $('#wiz-pw2').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#wiz-next').click(); });
  } else if (wiz.step === 2) {
    body.innerHTML = `<div class="wiz-section">
      <h3>第 2 步 · 粘贴 GitHub 写入令牌</h3>
      <p>令牌用来把加密后的日记提交到你的仓库 <b>${esc(CONFIG.owner)}/${esc(CONFIG.repo)}</b>。它只保存在这台设备上。另一台设备只输密码就能看；要写日记时再填一次令牌。</p>
      <input class="field" id="wiz-token" type="password" placeholder="github_pat_ 开头的令牌" autocomplete="off" value="${esc(wiz.token)}">
      <p class="err-text" id="wiz-err"></p>
      <div class="wiz-actions">
        <button type="button" class="btn-stroke" id="wiz-back">上一步</button>
        <button type="button" class="btn-fill" id="wiz-next">验证并继续</button>
      </div>
    </div>`;
    $('#wiz-back').addEventListener('click', () => { wiz.step = 1; renderWizard(); });
    $('#wiz-next').addEventListener('click', async () => {
      const t = ($('#wiz-token').value || '').trim();
      if (!t) return setWizErr('把令牌粘贴进来');
      const btn = $('#wiz-next'); btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> 验证中…';
      const old = state.token; state.token = t;
      try {
        const info = await fetchRepoInfo();
        if (info.permissions && info.permissions.push === false) throw new GhError(403, '令牌没有写入权限（Contents 需要 Read and write）');
        wiz.token = t; wiz.step = 3; renderWizard();
      } catch (e) {
        state.token = old;
        btn.disabled = false; btn.textContent = '验证并继续';
        setWizErr(friendlyError(e));
      }
    });
  } else if (wiz.step === 3) {
    body.innerHTML = `<div class="wiz-section">
      <h3>第 3 步 · 导入旧日记（可选）</h3>
      <p>把之前的「幸福日记备份」文件夹整个选上，会自动读取里面的 diary.json 和 photos 照片；也可以先跳过，从空白开始。</p>
      <label class="btn-stroke" for="wiz-dir" style="width:100%">选择备份文件夹</label>
      <input id="wiz-dir" type="file" webkitdirectory directory multiple hidden>
      <p class="picked-file" id="wiz-picked"></p>
      <p class="err-text" id="wiz-err"></p>
      <div class="wiz-actions">
        <button type="button" class="btn-stroke" id="wiz-back">上一步</button>
        <button type="button" class="btn-fill" id="wiz-next">开始加密上传</button>
      </div>
    </div>`;
    if (wiz.photoStats) $('#wiz-picked').textContent = wiz.photoStats;
    $('#wiz-back').addEventListener('click', () => { wiz.step = 2; renderWizard(); });
    $('#wiz-dir').addEventListener('change', async (e) => {
      setWizErr('');
      const files = e.target.files;
      if (!files || !files.length) return;
      try {
        const r = await parseBackupFiles(files);
        wiz.settings = r.settings; wiz.entries = r.entries; wiz.fileMap = r.fileMap;
        wiz.photoStats = `已读取：${r.entries.length} 篇日记、${r.foundPhotos} 张照片` + (r.missingPhotos ? `（有 ${r.missingPhotos} 张照片在文件夹里没找到，会跳过）` : '');
        $('#wiz-picked').textContent = wiz.photoStats;
      } catch (err) {
        wiz.settings = null; wiz.entries = []; wiz.fileMap = null; wiz.photoStats = null;
        $('#wiz-picked').textContent = '';
        setWizErr(err.message || '读取失败');
      }
    });
    $('#wiz-next').addEventListener('click', () => { wiz.step = 4; renderWizard(); runWizardUpload(); });
  } else if (wiz.step === 4) {
    body.innerHTML = `<div class="wiz-section">
      <h3>第 4 步 · 正在加密并上传</h3>
      <p id="wiz-progress-label">准备中…</p>
      <div class="progress-track"><div class="progress-bar" id="wiz-bar"></div></div>
      <p class="progress-text" id="wiz-progress-text">0%</p>
      <p class="err-text" id="wiz-err"></p>
      <div class="wiz-actions" id="wiz-final-actions" hidden>
        <button type="button" class="btn-fill" id="wiz-retry">重试</button>
      </div>
    </div>`;
  }
}

function setWizProgress(done, total, label) {
  const bar = $('#wiz-bar'), text = $('#wiz-progress-text'), lab = $('#wiz-progress-label');
  if (!bar) return;
  const pct = total ? Math.round((done / total) * 100) : 0;
  bar.style.width = pct + '%';
  text.textContent = `${pct}%（${done}/${total}）`;
  if (lab && label) lab.textContent = label;
}

async function parseBackupFiles(fileList) {
  const files = Array.from(fileList);
  const diaryFile = files.find((f) => f.name.toLowerCase() === 'diary.json');
  if (!diaryFile) throw new Error('没找到 diary.json，请选择整个「幸福日记备份」文件夹');
  let raw;
  try { raw = JSON.parse(await diaryFile.text()); } catch (e) { throw new Error('diary.json 读不出来，可能文件损坏了'); }
  const rawEntries = Array.isArray(raw.entries) ? raw.entries : [];
  const fileMap = new Map();
  for (const f of files) if (f !== diaryFile) fileMap.set(f.name, f);
  let foundPhotos = 0, missingPhotos = 0;
  const entries = rawEntries.map((e) => ({
    id: String(e.id),
    entryDate: e.entryDate,
    title: e.title || '',
    content: e.content || null,
    mood: e.mood || null,
    authorName: e.authorName || '',
    createdAt: e.createdAt || new Date().toISOString(),
    stickers: Array.isArray(e.stickers) ? e.stickers.filter((s) => s && s.kind === 'emoji' && s.value) : [],
    comments: Array.isArray(e.comments) ? e.comments.filter((c) => c && c.id && (c.content || '').trim()) : [],
    photos: (Array.isArray(e.photos) ? e.photos : []).map((p) => {
      const base = String(p.file || '').split('/').pop();
      if (fileMap.has(base)) { foundPhotos++; return { id: String(p.id), file: fileMap.get(base) }; }
      missingPhotos++; return null;
    }).filter(Boolean),
  }));
  return { settings: normalizeSettings(raw.settings), entries, fileMap, foundPhotos, missingPhotos };
}

async function runWizardUpload() {
  const errEl = () => $('#wiz-err');
  try {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const key = await deriveKey(wiz.pw, salt, KDF_ITERATIONS);
    const meta = { v: 1, alg: 'AES-256-GCM', kdf: 'PBKDF2-SHA256', iter: KDF_ITERATIONS, salt: bytesToB64(salt), created: new Date().toISOString() };

    // 收集待处理照片
    const jobs = [];
    for (const e of wiz.entries) for (const p of e.photos) jobs.push({ e, p });
    const totalUnits = jobs.length + 3; // 照片 + meta + diary + 收尾
    let done = 0;

    const photoFiles = [];
    const photoMeta = new Map();
    for (let i = 0; i < jobs.length; i++) {
      const { e, p } = jobs[i];
      setWizProgress(done, totalUnits, `正在压缩并加密照片 ${i + 1}/${jobs.length}…`);
      const { blob, w, h, type } = await compressImage(p.file);
      const enc = await encryptBytes(key, new Uint8Array(await blob.arrayBuffer()));
      photoFiles.push({ path: `data/photos/${p.id}.enc`, bytes: enc });
      photoMeta.set(p.id, { id: p.id, w, h, mime: type });
      done++;
      if (i % 3 === 2) await new Promise((r) => setTimeout(r, 0));
    }

    // 组装数据
    const entries = wiz.entries.map((e) => ({
      id: e.id, entryDate: e.entryDate, title: e.title, content: e.content, mood: e.mood,
      authorName: e.authorName, createdAt: e.createdAt, stickers: e.stickers, comments: e.comments || [],
      photos: e.photos.map((p) => photoMeta.get(p.id)).filter(Boolean),
    }));
    const settings = wiz.settings || normalizeSettings({});
    const data = normalizeData({ settings, entries });

    setWizProgress(done, totalUnits, '正在加密日记文字…');
    const diaryBytes = await encryptJson(key, data);
    const metaBytes = te.encode(JSON.stringify(meta));
    done += 2;

    const allFiles = [{ path: 'data/meta.json', bytes: metaBytes }, { path: 'data/diary.enc', bytes: diaryBytes }, ...photoFiles];
    const preUpload = done; // 上传前已完成的单位数；全部上传完 = preUpload + 1 = totalUnits
    setWizProgress(preUpload, totalUnits, '正在上传到 GitHub…');
    await commitFiles(allFiles, '初始化：导入幸福日记', (cur, tot) => {
      setWizProgress(preUpload + cur / tot, totalUnits, `正在上传 ${cur}/${tot} 个文件…`);
    });
    setWizProgress(totalUnits, totalUnits, '完成！');

    // 成功
    state.meta = meta; state.key = key; state.data = data;
    localStorage.setItem(LS.token, wiz.token);
    localStorage.setItem(LS.pw, wiz.pw);
    renderApp();
    toast('初始化完成！欢迎回家');
  } catch (e) {
    const err = errEl();
    if (err) err.textContent = '出错了：' + friendlyError(e);
    const actions = $('#wiz-final-actions');
    if (actions) {
      actions.hidden = false;
      const r = $('#wiz-retry');
      if (r) r.onclick = () => { actions.hidden = true; if (err) err.textContent = ''; runWizardUpload(); };
    }
  }
}

/* ============================================================
 * 全局事件
 * ============================================================ */
function handleAction(action, el) {
  switch (action) {
    case 'open-settings': openSettings(); break;
    case 'new-entry': openComposer('new'); break;
    case 'edit-entry': openComposer('edit', el.dataset.id); break;
    case 'delete-entry': confirmDelete(el.dataset.id); break;
    case 'view-photo': openLightbox(el.dataset.photo, el.dataset.mime); break;
    case 'open-comment': openCommentForm(el.dataset.id); break;
    case 'cancel-comment': cancelCommentForm(); break;
    case 'submit-comment': submitComment(el.dataset.id); break;
    case 'delete-comment': confirmDeleteComment(el.dataset.id, el.dataset.cid); break;
  }
}

document.addEventListener('click', (e) => {
  const el = e.target.closest && e.target.closest('[data-action],[data-c-author],[data-c-mood],[data-c-emoji],[data-c-rm-keep],[data-c-rm-new],[data-c-rm-sticker],[data-c-toggle-panel],[data-comment-pick]');
  if (!el) return;
  if (el.dataset.action) { handleAction(el.dataset.action, el); return; }
  if (el.dataset.commentPick && commentDraft) {
    if (el.dataset.commentPick === 'author') commentDraft.authorName = el.dataset.name; else commentDraft.targetName = el.dataset.name;
    refreshEntryComments(commentDraft.entryId);
    const ta = $('.comment-form .comment-input');
    if (ta) { ta.focus(); const v = ta.value; ta.value = ''; ta.value = v; }
    return;
  }
  if (!composer) return;
  if (el.dataset.cAuthor !== undefined) { composer.authorName = el.dataset.cAuthor; refreshComposer(); }
  else if (el.dataset.cMood !== undefined) { composer.mood = composer.mood === el.dataset.cMood ? null : el.dataset.cMood; refreshComposer(); }
  else if (el.dataset.cEmoji !== undefined) { toggleSticker(el.dataset.cEmoji); }
  else if (el.dataset.cRmKeep !== undefined) { composer.photos = composer.photos.filter((p) => p.id !== el.dataset.cRmKeep); refreshComposer(); }
  else if (el.dataset.cRmNew !== undefined) {
    const i = composer.newFiles.findIndex((f) => f.tmpId === el.dataset.cRmNew);
    if (i >= 0) { URL.revokeObjectURL(composer.newFiles[i].url); composer.newFiles.splice(i, 1); }
    refreshComposer();
  }
  else if (el.dataset.cRmSticker !== undefined) { composer.stickers.splice(Number(el.dataset.cRmSticker), 1); refreshComposer(); }
  else if (el.dataset.cTogglePanel !== undefined) { composer.panelOpen = !composer.panelOpen; refreshComposer(); }
});

document.addEventListener('input', (e) => {
  if (e.target && e.target.classList && e.target.classList.contains('comment-input') && commentDraft) {
    commentDraft.content = e.target.value;
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (lightboxEl) { closeLightbox(); return; }
  if (modalState.overlay) { const cb = modalState.onClose; closeModal(); if (cb) cb(); }
});

/* ============================================================
 * 启动
 * ============================================================ */
async function boot() {
  registerSW();
  let meta = null;
  try {
    const res = await fetch('./data/meta.json', { cache: 'no-store' });
    if (res.ok) meta = await res.json();
  } catch (e) { /* ignore */ }
  if (!meta || !meta.salt) { renderWizard(); return; }
  state.meta = meta;
  const saved = localStorage.getItem(LS.pw);
  if (saved) {
    try {
      const ok = await unlockWithPassword(saved, true);
      if (ok) return;
      localStorage.removeItem(LS.pw);
    } catch (e) { /* 网络等原因打不开：退回锁屏，不删已存密码 */ }
  }
  renderLockScreen();
}

function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

boot();