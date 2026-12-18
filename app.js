import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SB_URL = 'https://kdzpeztnujioedqlcxdm.supabase.co';
const SB_KEY = 'sb_publishable_KtmheOfafo8WGMUSyxWZbA_2Em9YMWo';
const sb = createClient(SB_URL, SB_KEY, {
  auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true },
  realtime: { params: { eventsPerSecond: 20 } },
});

const $app = document.getElementById('app');
let me = null, myProfile = null;
const profiles = new Map();
let cleanups = [];
const onCleanup = (fn) => cleanups.push(fn);
function runCleanup() { for (const f of cleanups.splice(0)) { try { f(); } catch (e) { console.error(e); } } }

/* ---------- helpers ---------- */
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'value') el.value = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}
const ICONS = {
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  micOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l18 18M9 9v2a3 3 0 0 0 5.1 2.1M15 9.3V6a3 3 0 0 0-5.7-1.3M5 11a7 7 0 0 0 11.5 5.4M19 11a7 7 0 0 1-.6 2.8M12 18v3"/></svg>',
  full: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  vol: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 8a5 5 0 0 1 0 8"/></svg>',
  volOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 20l18-8L3 4v6l12 2-12 2z" transform="scale(-1,1) translate(-24,0)"/></svg>',
  headphones: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1v-6h3zM3 19a2 2 0 0 0 2 2h1v-6H3z"/></svg>',
};
const icon = (n) => h('span', { style: 'display:contents', html: ICONS[n] });

function toast(msg, ms = 2600) {
  const t = h('div', { class: 'toast' }, msg);
  document.getElementById('toasts').append(t);
  setTimeout(() => t.remove(), ms);
}
const COLORS = ['#ff5c7a', '#8b5cff', '#3ddc97', '#ffb547', '#4cc9f0', '#f72585', '#7209b7', '#2ec4b6'];
function colorFor(s) { let x = 0; for (const c of String(s)) x = (x * 31 + c.charCodeAt(0)) >>> 0; return COLORS[x % COLORS.length]; }
function avatarUrlOf(p) {
  if (!p) return '';
  if (p.avatar_url) return p.avatar_url;
  if (p.avatar_path) return `${SB_URL}/storage/v1/object/public/avatars/${p.avatar_path.split('/').map(encodeURIComponent).join('/')}`;
  return p.avatar || '';
}
function avatarEl(p, size = 36) {
  const url = avatarUrlOf(p);
  const name = p?.display_name || p?.name || '؟';
  return h('div', { class: 'av', style: `width:${size}px;height:${size}px;font-size:${Math.round(size * 0.42)}px;background:${colorFor(p?.id || name)}` },
    h('span', {}, [...name.trim()][0] || '؟'),
    url ? h('img', { src: url, alt: '', referrerpolicy: 'no-referrer', loading: 'lazy', onerror: (e) => e.target.remove() }) : null);
}
async function loadProfiles(ids) {
  const need = [...new Set(ids)].filter((id) => id && !profiles.has(id));
  if (!need.length) return;
  const { data } = await sb.from('profiles').select('id,display_name,avatar_url,avatar_path').in('id', need);
  for (const p of data || []) profiles.set(p.id, p);
  for (const id of need) if (!profiles.has(id)) profiles.set(id, { id, display_name: 'ضيف' });
}
const nameOf = (id) => profiles.get(id)?.display_name || 'ضيف';
function fmt(t) {
  if (!isFinite(t) || t < 0) t = 0;
  t = Math.floor(t);
  const s = t % 60, m = Math.floor(t / 60) % 60, hh = Math.floor(t / 3600);
  return (hh ? hh + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0');
}
function ts(v) {
  if (typeof v === 'number') return v;
  let s = String(v || '').replace(' ', 'T');
  s = s.replace(/(\.\d{3})\d+/, '$1').replace(/([+-]\d{2})$/, '$1:00');
  const n = Date.parse(s);
  return isNaN(n) ? Date.now() : n;
}
function timeAgo(v) {
  const d = (Date.now() - ts(v)) / 1000;
  if (d < 60) return 'هسه';
  if (d < 3600) return `قبل ${Math.floor(d / 60)} د`;
  if (d < 86400) return `قبل ${Math.floor(d / 3600)} س`;
  return `قبل ${Math.floor(d / 86400)} يوم`;
}
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const roomLink = (code) => `${location.origin}${location.pathname}#/r/${code}`;
async function share(code, name) {
  const url = roomLink(code);
  if (navigator.share) { try { await navigator.share({ title: `لمّة: ${name}`, text: `تعال شوف ويانا بغرفة "${name}"`, url }); return; } catch { /* fall back */ } }
  try { await navigator.clipboard.writeText(url); toast('انسخ رابط الغرفة ✅'); } catch { prompt('انسخ الرابط:', url); }
}

/* ---------- server clock ---------- */
let clockOffset = 0;
async function syncClock() {
  let best = 1e9;
  for (let i = 0; i < 3; i++) {
    const t0 = Date.now();
    const { data, error } = await sb.rpc('server_now');
    const t1 = Date.now();
    if (!error && data && t1 - t0 < best) { best = t1 - t0; clockOffset = data - (t0 + t1) / 2; }
  }
}
const now = () => Date.now() + clockOffset;

/* ---------- video links ---------- */
function parseVideo(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  if (/^[\w-]{11}$/.test(s)) return yt(s);
  let u;
  try { u = new URL(s.startsWith('http') ? s : 'https://' + s); } catch { return null; }
  const host = u.hostname.replace(/^www\.|^m\.|^music\./, '');
  if (host === 'drive.google.com' || host === 'drive.usercontent.google.com' || host === 'docs.google.com') {
    const id = (u.pathname.match(/\/file\/d\/([\w-]{10,})/) || [])[1] || u.searchParams.get('id') || '';
    if (/^[\w-]{10,}$/.test(id)) return { kind: 'drive', id, thumb: `https://drive.google.com/thumbnail?id=${id}&sz=w640`, title: '' };
    return null;
  }
  if (host === 'youtu.be') { const id = u.pathname.slice(1, 12); if (/^[\w-]{11}$/.test(id)) return yt(id); }
  if (host.endsWith('youtube.com') || host === 'youtube-nocookie.com') {
    const v = u.searchParams.get('v');
    if (v && /^[\w-]{11}$/.test(v)) return yt(v);
    const m = u.pathname.match(/\/(?:embed|shorts|live|v)\/([\w-]{11})/);
    if (m) return yt(m[1]);
    return null;
  }
  if (/\.(mp4|webm|ogg|ogv|mov|m4v)$/i.test(u.pathname)) {
    return { kind: 'mp4', id: u.href, thumb: '', title: decodeURIComponent(u.pathname.split('/').pop() || 'فيديو') };
  }
  return null;
  function yt(id) { return { kind: 'youtube', id, thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, title: '' }; }
}
async function videoTitle(v) {
  if (v.kind === 'drive') return 'فيديو من Google Drive';
  if (v.kind !== 'youtube') return v.title || 'فيديو';
  try {
    const r = await fetch(`https://noembed.com/embed?url=${encodeURIComponent('https://www.youtube.com/watch?v=' + v.id)}`);
    const j = await r.json();
    if (j.title) return j.title;
  } catch { /* ignore */ }
  return 'فيديو يوتيوب';
}

/* ---------- auth ---------- */
async function loadMe() {
  const { data } = await sb.from('profiles').select('*').eq('id', me.id).maybeSingle();
  if (data) myProfile = data;
  else {
    const meta = me.user_metadata || {};
    const row = { id: me.id, display_name: (meta.full_name || meta.name || me.email?.split('@')[0] || 'ضيف').slice(0, 40), avatar_url: meta.avatar_url || meta.picture || null };
    await sb.from('profiles').upsert(row);
    myProfile = row;
  }
  profiles.set(me.id, myProfile);
}

function renderLogin() {
  let mode = 'in';
  const err = h('div', { class: 'err' });
  const note = h('div', { class: 'note' });
  const nameIn = h('input', { placeholder: 'اسمك', autocomplete: 'name', maxlength: 40 });
  const emailIn = h('input', { type: 'email', placeholder: 'البريد الإلكتروني', autocomplete: 'email', dir: 'ltr', required: true });
  const passIn = h('input', { type: 'password', placeholder: 'كلمة السر (6 أحرف أو أكثر)', autocomplete: 'current-password', dir: 'ltr', required: true, minlength: 6 });
  const nameRow = h('div', { style: 'display:none' }, nameIn);
  const submit = h('button', { class: 'btn primary wide', type: 'submit' }, 'دخول');
  const bIn = h('button', { type: 'button', class: 'on', onclick: () => setMode('in') }, 'تسجيل دخول');
  const bUp = h('button', { type: 'button', onclick: () => setMode('up') }, 'حساب جديد');
  function setMode(m) {
    mode = m; bIn.classList.toggle('on', m === 'in'); bUp.classList.toggle('on', m === 'up');
    nameRow.style.display = m === 'up' ? '' : 'none';
    submit.textContent = m === 'up' ? 'سوّي حساب' : 'دخول';
    passIn.autocomplete = m === 'up' ? 'new-password' : 'current-password';
    err.textContent = '';
  }
  const form = h('form', { class: 'stack', onsubmit: async (e) => {
    e.preventDefault(); err.textContent = ''; note.textContent = ''; submit.disabled = true;
    try {
      if (mode === 'in') {
        const { error } = await sb.auth.signInWithPassword({ email: emailIn.value.trim(), password: passIn.value });
        if (error) throw error;
      } else {
        const name = nameIn.value.trim();
        if (!name) throw new Error('اكتب اسمك');
        const { data, error } = await sb.auth.signUp({ email: emailIn.value.trim(), password: passIn.value, options: { data: { full_name: name }, emailRedirectTo: location.origin + location.pathname } });
        if (error) throw error;
        if (!data.session) note.textContent = 'دزّينالك رسالة تأكيد على بريدك، افتحها وبعدين سجّل دخول 📩';
      }
    } catch (e2) {
      const m = String(e2.message || e2);
      err.textContent = /Invalid login/i.test(m) ? 'البريد أو كلمة السر غلط' : /already registered/i.test(m) ? 'هذا البريد عنده حساب، سجّل دخول' : /Email not confirmed/i.test(m) ? 'لازم تأكد بريدك أول' : m;
    } finally { submit.disabled = false; }
  } }, nameRow, emailIn, passIn, err, submit, note);

  $app.replaceChildren(h('div', { class: 'auth' }, h('div', { class: 'auth-box' },
    h('div', { class: 'logo' }, h('span', { class: 'logo-mark' }, 'ل'), 'لمّة'),
    h('p', { class: 'sub' }, 'سجّل دخولك وشوف ويا جماعتك سوا'),
    h('button', { class: 'btn google wide', onclick: async () => {
      const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } } });
      if (error) toast(error.message);
    } }, h('span', { style: 'display:contents', html: '<svg width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>' }), 'الدخول بحساب Google'),
    h('div', { class: 'or' }, 'أو'),
    h('div', { class: 'seg', style: 'margin-bottom:14px' }, bIn, bUp),
    form)));
}

function header() {
  return h('header', { class: 'top' },
    h('a', { href: '#/', class: 'logo' }, h('span', { class: 'logo-mark' }, 'ل'), 'لمّة'),
    h('div', { class: 'grow' }),
    h('a', { href: '#/me', class: 'me-btn', title: 'حسابي' }, avatarEl(myProfile, 38)));
}

/* ---------- modal ---------- */
function modal(title, body, actions) {
  const bg = h('div', { class: 'modal-bg', onclick: (e) => { if (e.target === bg) close(); } });
  const close = () => { bg.remove(); document.removeEventListener('keydown', esc); };
  const esc = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', esc);
  bg.append(h('div', { class: 'modal' },
    h('div', { class: 'modal-head' }, h('h3', {}, title), h('button', { class: 'icon-btn', onclick: close }, '✕')),
    body, actions ? h('div', { class: 'modal-actions' }, actions(close)) : null));
  document.body.append(bg);
  onCleanup(close);
  return close;
}
function seg(options, value, onChange) {
  const wrap = h('div', { class: 'seg' });
  const btns = options.map(([v, label]) => h('button', { type: 'button', class: v === value ? 'on' : '', onclick: () => { btns.forEach((b) => b.classList.remove('on')); btns[options.findIndex((o) => o[0] === v)].classList.add('on'); onChange(v); } }, label));
  wrap.append(...btns);
  return wrap;
}
function newCode() { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let s = ''; const r = crypto.getRandomValues(new Uint8Array(6)); for (const x of r) s += A[x % A.length]; return s; }

function openCreate() {
  let privacy = 'public', control = 'host';
  const nameIn = h('input', { placeholder: 'مثلاً: سهرة الخميس 🍿', maxlength: 60, value: `غرفة ${myProfile?.display_name || ''}`.trim() });
  const linkIn = h('input', { placeholder: 'رابط يوتيوب أو Google Drive (اختياري)', dir: 'ltr' });
  const err = h('div', { class: 'err' });
  const body = h('div', { class: 'stack' },
    h('label', { class: 'f' }, 'اسم الغرفة', nameIn),
    h('label', { class: 'f' }, 'منو يشوف الغرفة؟', seg([['public', '🌍 عامة'], ['private', '🔒 بالرابط بس']], privacy, (v) => (privacy = v))),
    h('label', { class: 'f' }, 'منو يتحكم بالفيديو؟', seg([['host', '👑 أنا بس'], ['all', '👥 الكل']], control, (v) => (control = v))),
    h('label', { class: 'f' }, 'أول فيديو', linkIn), err);
  modal('غرفة جديدة', body, (close) => [
    h('button', { class: 'btn ghost', onclick: close }, 'إلغاء'),
    h('button', { class: 'btn primary', onclick: async (e) => {
      const name = nameIn.value.trim();
      if (!name) { err.textContent = 'اكتب اسم للغرفة'; return; }
      let v = null;
      if (linkIn.value.trim()) { v = parseVideo(linkIn.value); if (!v) { err.textContent = 'الرابط مو مدعوم. حط رابط يوتيوب أو Google Drive أو فيديو مباشر'; return; } }
      e.target.disabled = true;
      const row = { name, privacy, control, owner_id: me.id };
      if (v) Object.assign(row, { video_kind: v.kind, video_id: v.id, video_thumb: v.thumb, video_title: await videoTitle(v), playing: false, position: 0 });
      for (let i = 0; i < 4; i++) {
        row.code = newCode();
        const { error } = await sb.from('rooms').insert(row);
        if (!error) { close(); location.hash = `#/r/${row.code}`; return; }
        if (error.code !== '23505') { err.textContent = 'صار خطأ: ' + error.message; break; }
      }
      e.target.disabled = false;
    } }, 'سوّي الغرفة'),
  ]);
  setTimeout(() => nameIn.select(), 50);
}

/* ---------- home ---------- */
function roomCard(r) {
  const fresh = Date.now() - ts(r.last_active) < 3 * 60 * 1000;
  return h('a', { href: `#/r/${r.code}`, class: 'card' },
    h('div', { class: 'thumb', style: r.video_thumb ? `background-image:url("${encodeURI(r.video_thumb)}")` : '' },
      r.playing && fresh ? h('span', { class: 'badge live' }, 'مباشر') : h('span', { class: 'badge' }, r.privacy === 'private' ? '🔒 خاصة' : timeAgo(r.last_active)),
      fresh && r.viewers ? h('span', { class: 'badge viewers' }, `👥 ${r.viewers}`) : null),
    h('div', { class: 'card-body' },
      h('b', {}, r.name),
      h('small', {}, r.video_title || 'ماكو فيديو بعد'),
      h('div', { class: 'card-owner' }, avatarEl(profiles.get(r.owner_id) || { id: r.owner_id }, 22), nameOf(r.owner_id))));
}
async function renderHome() {
  const live = h('div', { class: 'grid' }, h('div', { class: 'sk' }), h('div', { class: 'sk' }), h('div', { class: 'sk' }));
  const mine = h('div', { class: 'grid' });
  const codeIn = h('input', { placeholder: 'الكود', maxlength: 6, dir: 'ltr' });
  $app.replaceChildren(h('div', { class: 'page' }, header(),
    h('section', { class: 'hero' },
      h('h1', {}, 'شوفوا سوا، ولو كل واحد بمكان'),
      h('p', {}, 'سوّي غرفة، دز الرابط لجماعتك، وشغّلوا نفس الفيديو بنفس اللحظة، ويا دردشة وصوت مباشر وتصويت على اللي يشتغل بعده.'),
      h('div', { class: 'hero-actions' },
        h('button', { class: 'btn primary', onclick: openCreate }, '+ سوّي غرفة'),
        h('form', { class: 'join', onsubmit: (e) => { e.preventDefault(); const c = codeIn.value.trim().toUpperCase(); if (c.length >= 4) location.hash = `#/r/${c}`; } }, codeIn, h('button', { class: 'btn ghost' }, 'ادخل')))),
    h('h2', { class: 'sec' }, h('span', { class: 'dot' }), 'غرف شغالة هسه'), live,
    h('h2', { class: 'sec' }, 'غرفي'), mine));

  async function load() {
    const since = new Date(Date.now() - 12 * 3600 * 1000).toISOString();
    const [a, b] = await Promise.all([
      sb.from('rooms').select('*').eq('privacy', 'public').gt('last_active', since).order('last_active', { ascending: false }).limit(40),
      sb.from('rooms').select('*').eq('owner_id', me.id).order('last_active', { ascending: false }).limit(24),
    ]);
    const all = [...(a.data || []), ...(b.data || [])];
    await loadProfiles(all.map((r) => r.owner_id));
    const pub = (a.data || []).sort((x, y) => (y.playing - x.playing) || ((y.viewers || 0) - (x.viewers || 0)));
    live.replaceChildren(...(pub.length ? pub.map(roomCard) : [h('div', { class: 'empty' }, 'ماكو غرف عامة شغالة هسه. سوّي وحدة وخلّي جماعتك يدخلون 🎬')]));
    mine.replaceChildren(...((b.data || []).length ? b.data.map(roomCard) : [h('div', { class: 'empty' }, 'بعدك ما سويت غرفة')]));
  }
  await load();
  const ch = sb.channel('home').on('postgres_changes', { event: '*', schema: 'public', table: 'rooms' }, debounce(load, 800)).subscribe();
  const iv = setInterval(load, 60000);
  onCleanup(() => { sb.removeChannel(ch); clearInterval(iv); });
}

/* ---------- profile ---------- */
function renderProfile() {
  const nameIn = h('input', { value: myProfile?.display_name || '', maxlength: 40 });
  const avWrap = h('div', {}, avatarEl(myProfile, 96));
  const file = h('input', { type: 'file', accept: 'image/*', style: 'display:none', onchange: async () => {
    const f = file.files[0]; if (!f) return;
    if (f.size > 5 * 1024 * 1024) return toast('الصورة كبيرة، اختار أقل من 5MB');
    const ext = (f.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'jpg';
    const path = `${me.id}/avatar-${Date.now()}.${ext}`;
    toast('دا أرفع الصورة...');
    const { error } = await sb.storage.from('avatars').upload(path, f, { upsert: true, contentType: f.type });
    if (error) return toast('ما گدرت أرفع الصورة: ' + error.message);
    const url = sb.storage.from('avatars').getPublicUrl(path).data.publicUrl;
    await sb.from('profiles').update({ avatar_path: path, avatar_url: url, updated_at: new Date().toISOString() }).eq('id', me.id);
    myProfile = { ...myProfile, avatar_path: path, avatar_url: url }; profiles.set(me.id, myProfile);
    avWrap.replaceChildren(avatarEl(myProfile, 96)); toast('تحدثت الصورة ✅');
  } });
  $app.replaceChildren(h('div', { class: 'page' }, header(), h('div', { class: 'profile' },
    h('div', { class: 'av-edit' }, avWrap, h('button', { class: 'btn sm', onclick: () => file.click() }, 'غيّر الصورة'), file),
    h('div', { class: 'stack' },
      h('label', { class: 'f' }, 'اسمك اللي يشوفه الناس', nameIn),
      h('label', { class: 'f' }, 'البريد', h('input', { value: me.email || '', disabled: true, dir: 'ltr' })),
      h('button', { class: 'btn primary wide', onclick: async () => {
        const n = nameIn.value.trim(); if (!n) return toast('اكتب اسم');
        const { error } = await sb.from('profiles').update({ display_name: n, profile_completed: true, updated_at: new Date().toISOString() }).eq('id', me.id);
        if (error) return toast('صار خطأ: ' + error.message);
        myProfile = { ...myProfile, display_name: n }; profiles.set(me.id, myProfile); toast('انحفظ ✅');
      } }, 'حفظ'),
      h('button', { class: 'btn ghost wide', onclick: () => sb.auth.signOut() }, 'تسجيل خروج')))));
}

/* ---------- player ---------- */
let ytPromise;
function ytApi() {
  return (ytPromise ||= new Promise((res) => {
    if (window.YT?.Player) return res();
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); res(); };
    document.head.append(h('script', { src: 'https://www.youtube.com/iframe_api' }));
  }));
}
function createPlayer(stage, { onEnded, onError, onState, onMode }) {
  let kind = null, vid = null, yt = null, video = null, ready = false, token = 0, unsynced = false;
  const empty = () => h('div', { class: 'stage-empty' }, h('div', {}, h('b', {}, 'ماكو فيديو شغال'), 'روح لتبويب الاقتراحات وحط رابط يوتيوب أو فيديو'));
  stage.append(empty());
  return {
    get kind() { return kind; }, get vid() { return vid; }, get ready() { return ready; }, get unsynced() { return unsynced; },
    async load(k, id) {
      if (k === kind && id === vid) return;
      const my = ++token;
      ready = false; kind = k; vid = id; unsynced = false; onMode?.(false);
      try { yt?.destroy(); } catch { /* */ }
      yt = null; video = null; stage.replaceChildren();
      if (!k || !id) { stage.append(empty()); return; }
      if (k === 'youtube') {
        await ytApi();
        if (my !== token) return;
        const holder = h('div');
        stage.append(holder);
        await new Promise((res) => {
          const p = new YT.Player(holder, {
            videoId: id, width: '100%', height: '100%',
            playerVars: { controls: 0, disablekb: 1, modestbranding: 1, rel: 0, playsinline: 1, iv_load_policy: 3, fs: 0, autoplay: 0, origin: location.origin },
            events: {
              onReady: () => { if (my === token) { yt = p; ready = true; } res(); },
              onStateChange: (e) => { if (my !== token) return; if (e.data === 0) onEnded?.(); onState?.(e.data); },
              onError: (e) => { if (my === token) onError?.(e.data); res(); },
            },
          });
          setTimeout(res, 12000);
        });
      } else {
        const src = k === 'drive' ? `https://drive.usercontent.google.com/download?id=${encodeURIComponent(id)}&export=download&confirm=t` : id;
        video = h('video', { playsinline: true, preload: 'auto', src });
        video.addEventListener('ended', () => onEnded?.());
        video.addEventListener('error', () => {
          if (my !== token) return;
          if (k === 'drive') {
            // Drive refused direct streaming: fall back to Drive's own player (no remote control, so no sync)
            video = null; ready = false; unsynced = true; onMode?.(true);
            stage.replaceChildren(h('iframe', { src: `https://drive.google.com/file/d/${encodeURIComponent(id)}/preview`, allow: 'autoplay; fullscreen; encrypted-media', allowfullscreen: true }));
            onError?.('drive');
          } else onError?.('file');
        });
        video.addEventListener('play', () => onState?.(1));
        video.addEventListener('pause', () => onState?.(2));
        stage.append(video);
        await new Promise((res) => { video.addEventListener('loadedmetadata', res, { once: true }); video.addEventListener('error', res, { once: true }); setTimeout(res, 10000); });
        if (my === token) ready = true;
      }
    },
    play() { if (yt) yt.playVideo(); else video?.play().catch(() => onState?.('blocked')); },
    pause() { if (yt) yt.pauseVideo(); else video?.pause(); },
    seek(t) { if (yt) yt.seekTo(Math.max(0, t), true); else if (video) video.currentTime = Math.max(0, t); },
    time() { return yt ? yt.getCurrentTime?.() || 0 : video?.currentTime || 0; },
    duration() { return yt ? yt.getDuration?.() || 0 : (isFinite(video?.duration) ? video.duration : 0); },
    isPlaying() { if (yt) { const s = yt.getPlayerState?.(); return s === 1 || s === 3; } return video ? !video.paused && !video.ended : false; },
    setVolume(v) { if (yt) yt.setVolume?.(Math.round(v * 100)); if (video) video.volume = v; },
    setMuted(m) { if (yt) { m ? yt.mute?.() : yt.unMute?.(); } if (video) video.muted = m; },
    destroy() { token++; try { yt?.destroy(); } catch { /* */ } stage.replaceChildren(); kind = vid = null; },
  };
}

/* ---------- room ---------- */
async function renderRoom(code) {
  $app.replaceChildren(h('div', { class: 'boot' }, h('div', { class: 'spinner' })));
  const { data: found } = await sb.from('rooms').select('*').eq('code', code).maybeSingle();
  if (!found) {
    $app.replaceChildren(h('div', { class: 'page' }, header(), h('div', { class: 'empty', style: 'margin-top:40px' }, h('b', { style: 'display:block;font-size:18px;margin-bottom:8px' }, 'الغرفة مو موجودة 😕'), 'يمكن انحذفت أو الكود غلط. ', h('a', { href: '#/', style: 'color:var(--accent)' }, 'ارجع للرئيسية'))));
    return;
  }
  let room = found;
  let alive = true;
  onCleanup(() => { alive = false; });
  await loadProfiles([room.owner_id]);
  const sid = crypto.randomUUID();
  const isOwner = () => room.owner_id === me.id;
  const canControl = () => isOwner() || room.control === 'all';

  /* --- DOM --- */
  const titleEl = h('b', {}, room.name);
  const subEl = h('small', {});
  const stage = h('div', { class: 'stage' });
  const floaters = h('div', { class: 'floaters' });
  const speakers = h('div', { class: 'speakers' });
  const shield = h('div', { class: 'shield', ondblclick: () => fullscreen() });
  const wrap = h('div', { class: 'stage-wrap' }, stage, shield, floaters, speakers);
  const playBtn = h('button', { class: 'icon-btn ctl', title: 'تشغيل/إيقاف', onclick: () => togglePlay() }, icon('play'));
  const curEl = h('span', { class: 'time' }, '0:00');
  const durEl = h('span', { class: 'time' }, '0:00');
  const seekEl = h('input', { type: 'range', class: 'seek ctl', min: 0, max: 100, step: 0.1, value: 0 });
  let seeking = false;
  seekEl.addEventListener('input', () => { seeking = true; curEl.textContent = fmt(+seekEl.value); paintRange(seekEl); });
  seekEl.addEventListener('change', () => { seeking = false; if (!canControl()) { toast('بس صاحب الغرفة يگدر يقدّم ويرجّع'); return; } sendPlayback(room.playing, +seekEl.value); });
  let volume = +(localStorage.getItem('lamma_vol') ?? 1), muted = false, duckOn = false;
  const volBtn = h('button', { class: 'icon-btn', title: 'الصوت', onclick: () => { muted = !muted; player.setMuted(muted); volBtn.replaceChildren(icon(muted ? 'volOff' : 'vol')); } }, icon('vol'));
  const volEl = h('input', { type: 'range', class: 'vol', min: 0, max: 1, step: 0.05, value: volume, oninput: () => { volume = +volEl.value; localStorage.setItem('lamma_vol', volume); applyVolume(); paintRange(volEl); } });
  const controls = h('div', { class: 'controls' }, playBtn, curEl, seekEl, durEl, volBtn, volEl, h('button', { class: 'icon-btn', title: 'شاشة كاملة', onclick: () => fullscreen() }, icon('full')));
  const nowTitle = h('b', {});
  const nowMeta = h('div', { class: 'meta' });
  const micBtn = h('button', { class: 'mic', onclick: () => toggleMic() });
  const deafBtn = h('button', { class: 'icon-btn', title: 'اسكت صوت الناس', onclick: () => toggleDeaf() }, icon('headphones'));
  const reacts = h('div', { class: 'reacts' }, ...['❤️', '😂', '😮', '🔥', '👏', '😢'].map((e) => h('button', { onclick: () => react(e) }, e)));

  const tabBtns = {}, panes = {};
  const chatBadge = h('span', { class: 'cnt', style: 'display:none' });
  const peopleCnt = h('span', { class: 'cnt', style: 'background:var(--card2)' }, '1');
  const queueCnt = h('span', { class: 'cnt', style: 'display:none;background:var(--card2)' });
  let activeTab = 'chat', unread = 0;
  function setTab(t) {
    activeTab = t;
    for (const k in tabBtns) { tabBtns[k].classList.toggle('on', k === t); panes[k].classList.toggle('on', k === t); }
    if (t === 'chat') { unread = 0; chatBadge.style.display = 'none'; chatList.scrollTop = chatList.scrollHeight; }
  }
  tabBtns.chat = h('button', { onclick: () => setTab('chat') }, 'الدردشة', chatBadge);
  tabBtns.queue = h('button', { onclick: () => setTab('queue') }, 'الاقتراحات', queueCnt);
  tabBtns.people = h('button', { onclick: () => setTab('people') }, 'الموجودين', peopleCnt);

  const chatList = h('div', { class: 'scroll' });
  const chatIn = h('input', { placeholder: 'اكتب رسالة...', maxlength: 500 });
  panes.chat = h('div', { class: 'pane' }, chatList, h('form', { class: 'composer', onsubmit: (e) => { e.preventDefault(); sendChat(); } }, chatIn, h('button', { class: 'icon-btn', title: 'إرسال' }, icon('send'))));

  const linkIn = h('input', { placeholder: 'رابط يوتيوب أو Google Drive أو فيديو مباشر', dir: 'ltr' });
  const playNowBtn = h('button', { class: 'btn sm primary', onclick: () => addFromInput(true) }, '▶ شغّله هسه');
  const queueList = h('div', { class: 'scroll' });
  panes.queue = h('div', { class: 'pane' }, h('div', { class: 'addbox' }, linkIn, h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: () => addFromInput(false) }, '+ اقترح'), playNowBtn), h('div', { class: 'subtle' }, 'صوّتوا 👍 على الاقتراحات، والأكثر أصوات يشتغل بعد ما يخلص الفيديو. ملفات Google Drive لازم تكون مشاركة "أي شخص لديه الرابط".')), queueList);

  const peopleList = h('div', { class: 'scroll' });
  panes.people = h('div', { class: 'pane' }, peopleList);

  const settingsBtn = h('button', { class: 'icon-btn', title: 'إعدادات الغرفة', onclick: () => openSettings() }, icon('gear'));
  const gate = h('div', { class: 'gate' }, h('div', {},
    h('h2', {}, room.name),
    h('p', {}, 'اضغط حتى تدخل وتشتغل المزامنة والصوت'),
    h('button', { class: 'btn primary', onclick: () => enter() }, 'ادخل الغرفة 🎬')));
  wrap.append(gate);

  $app.replaceChildren(h('div', { class: 'room' },
    h('div', { class: 'room-top' },
      h('a', { href: '#/', class: 'icon-btn', title: 'رجوع' }, icon('back')),
      h('div', { class: 'room-title' }, titleEl, subEl),
      h('span', { class: 'code-chip', title: 'انسخ الكود', onclick: () => navigator.clipboard?.writeText(room.code).then(() => toast('انسخ الكود ✅')) }, room.code),
      h('button', { class: 'icon-btn', title: 'شارك', onclick: () => share(room.code, room.name) }, icon('share')),
      settingsBtn),
    h('div', { class: 'room-body' },
      h('div', { class: 'room-main' }, wrap, controls,
        h('div', { class: 'now' }, h('div', { style: 'flex:1;min-width:0' }, nowTitle, nowMeta)),
        h('div', { class: 'dock' }, micBtn, deafBtn, reacts)),
      h('aside', { class: 'side' }, h('div', { class: 'tabs' }, tabBtns.chat, tabBtns.queue, tabBtns.people), panes.chat, panes.queue, panes.people))));
  setTab('chat');

  function paintRange(r) { const p = ((+r.value - +r.min) / ((+r.max - +r.min) || 1)) * 100; r.style.setProperty('--p', p + '%'); }
  paintRange(volEl);
  function fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else (wrap.requestFullscreen || wrap.webkitRequestFullscreen)?.call(wrap).catch?.(() => {});
  }

  function renderHeader() {
    titleEl.textContent = room.name;
    subEl.textContent = `${room.privacy === 'private' ? '🔒 خاصة' : '🌍 عامة'} · صاحبها ${nameOf(room.owner_id)}`;
    settingsBtn.style.display = isOwner() ? '' : 'none';
    controls.classList.toggle('locked', !canControl());
    playNowBtn.style.display = canControl() ? '' : 'none';
    nowTitle.textContent = room.video_title || (room.video_id ? 'فيديو' : 'ماكو فيديو بعد');
    nowMeta.replaceChildren(
      h('span', { class: 'pill' }, room.control === 'all' ? '👥 الكل يتحكم' : `👑 ${nameOf(room.owner_id)} يتحكم`),
      room.video_kind === 'youtube' ? h('a', { class: 'pill', href: `https://youtu.be/${room.video_id}`, target: '_blank', rel: 'noopener' }, 'يوتيوب ↗') : null,
      room.video_kind === 'drive' ? h('span', { class: 'pill' }, '📁 Google Drive') : null);
  }
  renderHeader();

  /* --- player + sync --- */
  let lastEndedFor = null;
  const player = createPlayer(stage, {
    onEnded: () => onVideoEnded(),
    onError: (code) => {
      if (code === 'drive') { toast('Google Drive ما سمح بالتشغيل المتزامن لهذا الملف، فكل واحد يشغّله بنفسه. تأكد إن الملف مشارك "أي شخص لديه الرابط"', 6500); return; }
      toast(code === 101 || code === 150 ? 'صاحب هذا الفيديو ما يسمح يشتغل برّه يوتيوب، جرّب غيره' : code === 'file' ? 'ما گدرت أشغّل رابط الفيديو' : 'صار خطأ بتشغيل الفيديو', 4000);
    },
    onMode: (free) => { shield.style.display = free ? 'none' : ''; },
    onState: (s) => { if (s === 'blocked') toast('اضغط على زر التشغيل حتى يشتغل الصوت'); },
  });
  onCleanup(() => player.destroy());

  function expected() { return room.playing ? room.position + (now() - ts(room.state_at)) / 1000 : room.position; }
  let applying = false, pendingApply = false;
  async function apply(force = false) {
    if (!entered) return;
    if (applying) { pendingApply = true; return; }
    applying = true;
    try {
      if (player.kind !== (room.video_kind || null) || player.vid !== (room.video_id || null)) {
        await player.load(room.video_kind, room.video_id);
        applyVolume(); force = true; lastEndedFor = null;
      }
      if (!player.ready || !room.video_id) return;
      let exp = expected();
      const dur = player.duration();
      if (dur && exp > dur) exp = dur;
      if (room.playing) {
        if (!player.isPlaying() && !(dur && exp >= dur - 0.5)) player.play();
        if (force || Math.abs(player.time() - exp) > 1.6) player.seek(exp);
      } else {
        if (player.isPlaying()) player.pause();
        if (force || Math.abs(player.time() - exp) > 0.6) player.seek(exp);
      }
    } finally {
      applying = false;
      if (pendingApply) { pendingApply = false; apply(true); }
    }
  }
  function applyVolume() { player.setVolume(duckOn ? volume * 0.35 : volume); }

  async function sendPlayback(playing, position) {
    if (!canControl()) { toast('بس صاحب الغرفة يتحكم بالفيديو'); return; }
    if (!room.video_id) return;
    room.playing = playing; room.position = Math.max(0, position); room.state_at = now();
    apply(true); paintPlay();
    channel.send({ type: 'broadcast', event: 'pb', payload: { playing, position: room.position, at: room.state_at, by: me.id } });
    const { error } = await sb.rpc('set_playback', { p_room: room.id, p_playing: playing, p_position: room.position });
    if (error) toast('ما گدرت أحدّث التشغيل');
  }
  function togglePlay() {
    if (!room.video_id) { setTab('queue'); linkIn.focus(); return; }
    sendPlayback(!room.playing, player.ready ? player.time() : expected());
  }
  function paintPlay() { playBtn.replaceChildren(icon(room.playing ? 'pause' : 'play')); }
  paintPlay();

  function presentList() {
    const st = channel ? channel.presenceState() : {};
    const out = [];
    for (const [key, metas] of Object.entries(st)) { const m = metas[0]; if (m) out.push({ ...m, sid: key }); }
    return out;
  }
  function amDriver() {
    const list = presentList();
    const owners = list.filter((p) => p.uid === room.owner_id).map((p) => p.sid).sort();
    if (owners.length) return owners[0] === sid;
    if (room.control !== 'all') return false;
    return list.map((p) => p.sid).sort()[0] === sid;
  }
  async function onVideoEnded() {
    if (lastEndedFor === room.video_id) return;
    lastEndedFor = room.video_id;
    if (!amDriver() && !(canControl() && presentList().length <= 1)) return;
    const { data } = await sb.rpc('play_queue', { p_room: room.id, p_queue: null });
    if (!data) await sendPlayback(false, player.duration());
  }

  const uiTick = setInterval(() => {
    if (!entered) return;
    const dur = player.duration() || 0;
    const t = player.ready ? player.time() : expected();
    if (!seeking) { seekEl.max = dur || 100; seekEl.value = Math.min(t, dur || 100); curEl.textContent = fmt(t); paintRange(seekEl); }
    durEl.textContent = fmt(dur);
  }, 250);
  const driftTick = setInterval(() => apply(false), 2000);
  onCleanup(() => { clearInterval(uiTick); clearInterval(driftTick); });
  const onVis = () => { if (!document.hidden) apply(true); };
  document.addEventListener('visibilitychange', onVis);
  onCleanup(() => document.removeEventListener('visibilitychange', onVis));

  /* --- realtime channel --- */
  let entered = false, presenceReady = false;
  const channel = sb.channel(`room:${room.id}`, { config: { presence: { key: sid }, broadcast: { self: false } } });
  channel
    .on('broadcast', { event: 'pb' }, ({ payload: p }) => {
      if (p.at < ts(room.state_at) - 300) return;
      room.playing = p.playing; room.position = p.position; room.state_at = p.at;
      paintPlay(); apply(true);
      sysMsg(`${nameOf(p.by)} ${p.playing ? 'شغّل' : 'وگّف'} الفيديو`);
    })
    .on('broadcast', { event: 'react' }, ({ payload }) => floatEmoji(payload.e))
    .on('broadcast', { event: 'rtc' }, ({ payload }) => onSignal(payload).catch((e) => console.warn('rtc', e)))
    .on('broadcast', { event: 'q' }, () => loadQueueSoon())
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `id=eq.${room.id}` }, ({ new: row }) => {
      const videoChanged = row.video_id !== room.video_id;
      const fresh = ts(row.state_at) >= ts(room.state_at) - 800;
      const keep = { playing: room.playing, position: room.position, state_at: room.state_at };
      room = { ...room, ...row };
      if (!videoChanged && !fresh) Object.assign(room, keep);
      if (videoChanged) sysMsg(`يشتغل هسه: ${row.video_title || 'فيديو جديد'}`);
      renderHeader(); paintPlay(); apply(videoChanged);
    })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'rooms', filter: `id=eq.${room.id}` }, () => {
      toast('صاحب الغرفة حذفها'); location.hash = '#/';
    })
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `room_id=eq.${room.id}` }, async ({ new: m }) => {
      await loadProfiles([m.user_id]); addMsg(m, true);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'queue', filter: `room_id=eq.${room.id}` }, () => loadQueueSoon())
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'votes', filter: `room_id=eq.${room.id}` }, () => loadQueueSoon())
    .on('presence', { event: 'sync' }, () => { presenceReady = true; renderPeople(); reconcilePeers(); })
    .on('presence', { event: 'join' }, ({ key, newPresences }) => { if (key !== sid && presenceReady && !newPresences.some((p) => p.uid === me.id)) sysMsg(`${newPresences[0]?.name || 'واحد'} دخل الغرفة 👋`); })
    .on('presence', { event: 'leave' }, ({ key, leftPresences }) => { dropPeer(key); if (presenceReady) sysMsg(`${leftPresences[0]?.name || 'واحد'} طلع`); })
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') { trackMe(); refetchRoom(); }
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') toast('الاتصال ضعيف، دا أحاول أرجع أتصل...');
    });
  onCleanup(() => sb.removeChannel(channel));

  async function refetchRoom() {
    const { data } = await sb.from('rooms').select('*').eq('id', room.id).maybeSingle();
    if (data && alive) { room = data; renderHeader(); paintPlay(); apply(true); }
  }
  function trackMe() {
    channel.track({ uid: me.id, name: myProfile?.display_name || 'ضيف', avatar: avatarUrlOf(myProfile), mic: micOn, entered, at: Date.now() }).catch(() => {});
  }

  const heartbeat = setInterval(() => {
    if (!entered || !amDriver()) return;
    const uids = new Set(presentList().map((p) => p.uid));
    sb.rpc('touch_room', { p_room: room.id, p_viewers: uids.size });
  }, 30000);
  onCleanup(() => clearInterval(heartbeat));

  /* --- enter (user gesture) --- */
  let audioCtx = null;
  async function enter() {
    gate.remove();
    entered = true;
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch { /* */ }
    trackMe();
    await apply(true);
    paintPlay();
    if (amDriver() || presentList().length <= 1) sb.rpc('touch_room', { p_room: room.id, p_viewers: new Set(presentList().map((p) => p.uid)).size || 1 });
  }
  onCleanup(() => { try { audioCtx?.close(); } catch { /* */ } });

  /* --- chat --- */
  const shownMsgs = new Set();
  function addMsg(m, live) {
    if (shownMsgs.has(m.id)) return;
    shownMsgs.add(m.id);
    const p = profiles.get(m.user_id) || { id: m.user_id };
    const atBottom = chatList.scrollHeight - chatList.scrollTop - chatList.clientHeight < 80;
    chatList.append(h('div', { class: 'msg' }, avatarEl(p, 32), h('div', { class: 'body' },
      h('div', { class: 'who' }, h('b', {}, p.display_name || 'ضيف'), m.user_id === room.owner_id ? '👑' : '', h('span', {}, new Date(ts(m.created_at)).toLocaleTimeString('ar-IQ', { hour: 'numeric', minute: '2-digit' }))),
      h('div', { class: 'txt' }, m.body))));
    if (atBottom || m.user_id === me.id) chatList.scrollTop = chatList.scrollHeight;
    if (live && activeTab !== 'chat' && m.user_id !== me.id) { unread++; chatBadge.textContent = unread; chatBadge.style.display = ''; }
  }
  function sysMsg(text) {
    const atBottom = chatList.scrollHeight - chatList.scrollTop - chatList.clientHeight < 80;
    chatList.append(h('div', { class: 'msg sys' }, text));
    if (atBottom) chatList.scrollTop = chatList.scrollHeight;
  }
  async function loadChat() {
    const { data } = await sb.from('messages').select('*').eq('room_id', room.id).order('id', { ascending: false }).limit(60);
    const rows = (data || []).reverse();
    await loadProfiles(rows.map((m) => m.user_id));
    if (!rows.length) sysMsg('أهلاً بيك بالغرفة! ابدي السالفة 💬');
    rows.forEach((m) => addMsg(m, false));
    chatList.scrollTop = chatList.scrollHeight;
  }
  async function sendChat() {
    const body = chatIn.value.trim();
    if (!body) return;
    chatIn.value = '';
    const { data, error } = await sb.from('messages').insert({ room_id: room.id, user_id: me.id, body }).select().single();
    if (error) { toast('ما وصلت الرسالة'); chatIn.value = body; return; }
    addMsg(data, false);
  }
  loadChat();

  /* --- reactions --- */
  function floatEmoji(e) {
    const el = h('span', { class: 'floater', style: `right:${8 + Math.random() * 80}%` }, e);
    floaters.append(el);
    setTimeout(() => el.remove(), 2700);
  }
  let lastReact = 0;
  function react(e) {
    if (Date.now() - lastReact < 250) return;
    lastReact = Date.now();
    floatEmoji(e);
    channel.send({ type: 'broadcast', event: 'react', payload: { e } });
  }

  /* --- queue + votes --- */
  async function loadQueue() {
    const [{ data: q }, { data: v }] = await Promise.all([
      sb.from('queue').select('*').eq('room_id', room.id).eq('played', false).order('created_at'),
      sb.from('votes').select('queue_id,user_id').eq('room_id', room.id),
    ]);
    if (!alive) return;
    const items = q || [];
    await loadProfiles(items.map((i) => i.added_by));
    const counts = {}, mine = new Set();
    for (const x of v || []) { counts[x.queue_id] = (counts[x.queue_id] || 0) + 1; if (x.user_id === me.id) mine.add(x.queue_id); }
    items.sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0) || ts(a.created_at) - ts(b.created_at));
    queueCnt.textContent = items.length; queueCnt.style.display = items.length ? '' : 'none';
    if (!items.length) { queueList.replaceChildren(h('div', { class: 'empty' }, 'ماكو اقتراحات. حط رابط فوگ واقترح شي تشوفوه 🍿')); return; }
    queueList.replaceChildren(...items.map((it, i) => h('div', { class: 'qitem' + (i === 0 ? ' top' : '') },
      h('div', { class: 'qthumb', style: it.thumb ? `background-image:url("${encodeURI(it.thumb)}")` : '' }),
      h('div', { class: 'qinfo' }, h('b', {}, it.title || 'فيديو'), h('small', {}, `${i === 0 ? '⏭ الجاي · ' : ''}اقترحه ${nameOf(it.added_by)}`),
        h('div', {},
          canControl() ? h('button', { class: 'mini', onclick: () => playItem(it.id) }, '▶ شغّل') : null,
          (it.added_by === me.id || isOwner()) ? h('button', { class: 'mini', onclick: () => removeItem(it.id) }, '🗑 شيل') : null)),
      h('div', { class: 'qacts' }, h('button', { class: 'vote' + (mine.has(it.id) ? ' on' : ''), onclick: () => vote(it.id, mine.has(it.id)) }, '👍', counts[it.id] || 0)))));
  }
  const loadQueueSoon = debounce(loadQueue, 250);
  const pokeQueue = () => { channel.send({ type: 'broadcast', event: 'q', payload: {} }); loadQueue(); };
  async function addFromInput(playNow) {
    const v = parseVideo(linkIn.value);
    if (!v) { toast('حط رابط يوتيوب أو Google Drive أو فيديو مباشر صحيح'); return; }
    linkIn.value = '';
    const title = await videoTitle(v);
    if (playNow) {
      if (!canControl()) return toast('بس صاحب الغرفة يگدر يشغّل مباشرة. اقترحه وصوّتوا عليه');
      const { error } = await sb.rpc('set_video', { p_room: room.id, p_kind: v.kind, p_video: v.id, p_title: title, p_thumb: v.thumb });
      if (error) toast('ما گدرت أشغّله: ' + error.message);
      return;
    }
    const { error } = await sb.from('queue').insert({ room_id: room.id, added_by: me.id, kind: v.kind, video_id: v.id, title, thumb: v.thumb });
    if (error) return toast('ما گدرت أضيفه');
    toast('انضاف للاقتراحات ✅');
    pokeQueue();
  }
  async function vote(qid, had) {
    const r = had ? await sb.from('votes').delete().eq('queue_id', qid).eq('user_id', me.id)
      : await sb.from('votes').insert({ queue_id: qid, user_id: me.id, room_id: room.id });
    if (r.error) toast('ما گدرت أصوّت');
    pokeQueue();
  }
  async function playItem(qid) {
    const { error } = await sb.rpc('play_queue', { p_room: room.id, p_queue: qid });
    if (error) toast('ما گدرت أشغّله');
    pokeQueue();
  }
  async function removeItem(qid) { await sb.from('queue').delete().eq('id', qid); pokeQueue(); }
  loadQueue();

  /* --- people --- */
  const speaking = new Set();
  function renderPeople() {
    const list = presentList();
    const byUid = new Map();
    for (const p of list) { const prev = byUid.get(p.uid); byUid.set(p.uid, { ...p, sids: [...(prev?.sids || []), p.sid], mic: p.mic || prev?.mic }); }
    const people = [...byUid.values()].sort((a, b) => (b.uid === room.owner_id) - (a.uid === room.owner_id) || (b.mic - a.mic));
    peopleCnt.textContent = people.length;
    peopleList.replaceChildren(...people.map((p) => {
      const talk = p.sids.some((s) => speaking.has(s)) || (p.uid === me.id && speaking.has('me'));
      return h('div', { class: 'person' + (talk ? ' speaking' : '') },
        avatarEl({ id: p.uid, display_name: p.name, avatar: p.avatar }, 40),
        h('div', { class: 'nm' }, h('b', {}, p.name, p.uid === me.id ? ' (أنت)' : ''), h('small', {}, p.uid === room.owner_id ? '👑 صاحب الغرفة' : p.entered ? 'يشوف ويانا' : 'دا يدخل...')),
        h('span', { class: 'ic', title: p.mic ? 'المايك شغّال' : 'المايك مسكّت' }, p.mic ? '🎙️' : '🔇'));
    }));
    speakers.replaceChildren(...people.filter((p) => p.sids.some((s) => speaking.has(s)) || (p.uid === me.id && speaking.has('me'))).slice(0, 5)
      .map((p) => avatarEl({ id: p.uid, display_name: p.name, avatar: p.avatar }, 34)));
  }

  /* --- voice (WebRTC mesh, signalling over realtime) --- */
  const pcs = new Map();
  let micStream = null, micOn = false, deaf = false;
  const RTC = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };
  function signal(to, type, data) { channel.send({ type: 'broadcast', event: 'rtc', payload: { from: sid, fromUid: me.id, to, type, data } }); }
  function ensurePeer(peerSid, initiator) {
    let P = pcs.get(peerSid);
    if (P) return P;
    const pc = new RTCPeerConnection(RTC);
    P = { pc, pending: [], sender: null, audio: null, stopMeter: null, timer: null };
    pcs.set(peerSid, P);
    pc.onicecandidate = (e) => { if (e.candidate) signal(peerSid, 'ice', e.candidate.toJSON()); };
    pc.ontrack = (e) => attachRemote(peerSid, e.streams[0] || new MediaStream([e.track]));
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') clearTimeout(P.timer);
      if (pc.connectionState === 'failed') { dropPeer(peerSid); setTimeout(reconcilePeers, 1500); }
    };
    if (initiator) {
      const tr = pc.addTransceiver('audio', { direction: 'sendrecv' });
      P.sender = tr.sender;
      if (micStream) tr.sender.replaceTrack(micStream.getAudioTracks()[0]);
      (async () => { await pc.setLocalDescription(await pc.createOffer()); signal(peerSid, 'offer', pc.localDescription.toJSON()); })().catch(console.warn);
      P.timer = setTimeout(() => { if (pc.connectionState !== 'connected' && pcs.get(peerSid) === P) { dropPeer(peerSid); reconcilePeers(); } }, 15000);
    }
    return P;
  }
  async function onSignal({ from, to, type, data }) {
    if (to !== sid || !alive) return;
    if (type === 'offer') {
      dropPeer(from);
      const P = ensurePeer(from, false);
      const pc = P.pc;
      await pc.setRemoteDescription(data);
      const tr = pc.getTransceivers()[0];
      if (tr) { tr.direction = 'sendrecv'; P.sender = tr.sender; if (micStream) await tr.sender.replaceTrack(micStream.getAudioTracks()[0]); }
      for (const c of P.pending.splice(0)) await pc.addIceCandidate(c).catch(() => {});
      await pc.setLocalDescription(await pc.createAnswer());
      signal(from, 'answer', pc.localDescription.toJSON());
    } else if (type === 'answer') {
      const P = pcs.get(from);
      if (!P || P.pc.signalingState !== 'have-local-offer') return;
      await P.pc.setRemoteDescription(data);
      for (const c of P.pending.splice(0)) await P.pc.addIceCandidate(c).catch(() => {});
    } else if (type === 'ice') {
      const P = pcs.get(from);
      if (!P) return;
      if (P.pc.remoteDescription) await P.pc.addIceCandidate(data).catch(() => {});
      else P.pending.push(data);
    }
  }
  function reconcilePeers() {
    if (!alive || !('RTCPeerConnection' in window)) return;
    const others = presentList().filter((p) => p.sid !== sid);
    const present = new Set(others.map((p) => p.sid));
    for (const s of [...pcs.keys()]) if (!present.has(s)) dropPeer(s);
    for (const p of others) if (!pcs.has(p.sid) && sid < p.sid) ensurePeer(p.sid, true);
  }
  function dropPeer(s) {
    const P = pcs.get(s);
    if (!P) return;
    pcs.delete(s);
    clearTimeout(P.timer);
    try { P.pc.close(); } catch { /* */ }
    P.audio?.remove(); P.stopMeter?.();
    speaking.delete(s);
  }
  function attachRemote(peerSid, stream) {
    const P = pcs.get(peerSid);
    if (!P) return;
    P.audio?.remove(); P.stopMeter?.();
    const a = h('audio', { autoplay: true, playsinline: true });
    a.srcObject = stream; a.muted = deaf;
    document.getElementById('audios').append(a);
    a.play().catch(() => {});
    P.audio = a;
    P.stopMeter = meter(stream, peerSid);
  }
  function meter(stream, key) {
    if (!audioCtx) return () => {};
    let src, an;
    try { src = audioCtx.createMediaStreamSource(stream); an = audioCtx.createAnalyser(); an.fftSize = 512; src.connect(an); } catch { return () => {}; }
    const buf = new Uint8Array(an.fftSize);
    let hold = 0;
    const iv = setInterval(() => {
      an.getByteTimeDomainData(buf);
      let sum = 0; for (const x of buf) { const d = (x - 128) / 128; sum += d * d; }
      const rms = Math.sqrt(sum / buf.length);
      const on = rms > 0.035;
      if (on) hold = 4; else if (hold > 0) hold--;
      const talking = hold > 0;
      if (talking !== speaking.has(key)) { talking ? speaking.add(key) : speaking.delete(key); renderPeople(); updateDuck(); }
    }, 120);
    return () => { clearInterval(iv); try { src.disconnect(); } catch { /* */ } speaking.delete(key); };
  }
  function updateDuck() {
    const others = [...speaking].some((k) => k !== 'me');
    if (others !== duckOn) { duckOn = others; applyVolume(); }
  }
  let stopMyMeter = null;
  function paintMic() { micBtn.className = 'mic' + (micOn ? ' on' : ''); micBtn.replaceChildren(icon(micOn ? 'mic' : 'micOff'), micOn ? 'المايك شغّال' : 'شغّل المايك'); }
  paintMic();
  async function toggleMic() {
    if (!entered) return;
    if (!micOn) {
      try { micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
      catch { toast('ما گدرت أوصل للمايك. اسمح للموقع يستخدم المايكروفون', 3500); return; }
      const t = micStream.getAudioTracks()[0];
      for (const P of pcs.values()) P.sender?.replaceTrack(t).catch(() => {});
      micOn = true;
      stopMyMeter = meter(micStream, 'me');
    } else {
      for (const P of pcs.values()) P.sender?.replaceTrack(null).catch(() => {});
      micStream?.getTracks().forEach((t) => t.stop());
      micStream = null; micOn = false; stopMyMeter?.(); stopMyMeter = null;
    }
    paintMic(); trackMe(); renderPeople();
  }
  function toggleDeaf() {
    deaf = !deaf;
    for (const P of pcs.values()) if (P.audio) P.audio.muted = deaf;
    deafBtn.classList.toggle('on', deaf);
    toast(deaf ? 'سكّتت صوت الناس 🔇' : 'رجع صوت الناس 🔊');
  }
  onCleanup(() => {
    for (const s of [...pcs.keys()]) dropPeer(s);
    micStream?.getTracks().forEach((t) => t.stop());
    stopMyMeter?.();
  });

  /* --- owner settings --- */
  function openSettings() {
    let privacy = room.privacy, control = room.control;
    const nameIn = h('input', { value: room.name, maxlength: 60 });
    const body = h('div', { class: 'stack' },
      h('label', { class: 'f' }, 'اسم الغرفة', nameIn),
      h('label', { class: 'f' }, 'منو يشوف الغرفة؟', seg([['public', '🌍 عامة'], ['private', '🔒 بالرابط بس']], privacy, (v) => (privacy = v))),
      h('label', { class: 'f' }, 'منو يتحكم بالفيديو؟', seg([['host', '👑 أنا بس'], ['all', '👥 الكل']], control, (v) => (control = v))),
      h('button', { class: 'btn danger wide', onclick: async (e) => {
        if (e.target.dataset.sure !== '1') { e.target.dataset.sure = '1'; e.target.textContent = 'متأكد؟ اضغط مرة ثانية للحذف'; return; }
        const { error } = await sb.from('rooms').delete().eq('id', room.id);
        if (error) return toast('ما گدرت أحذفها');
        toast('انحذفت الغرفة'); location.hash = '#/';
      } }, 'احذف الغرفة'));
    modal('إعدادات الغرفة', body, (close) => [
      h('button', { class: 'btn ghost', onclick: close }, 'إلغاء'),
      h('button', { class: 'btn primary', onclick: async () => {
        const name = nameIn.value.trim() || room.name;
        const { error } = await sb.from('rooms').update({ name, privacy, control }).eq('id', room.id);
        if (error) return toast('ما انحفظ: ' + error.message);
        room = { ...room, name, privacy, control }; renderHeader(); loadQueue(); close(); toast('انحفظ ✅');
      } }, 'حفظ'),
    ]);
  }
}

/* ---------- router ---------- */
let routeSeq = 0;
async function route() {
  const seq = ++routeSeq;
  runCleanup();
  const hash = location.hash.replace(/^#\/?/, '');
  const [page, arg] = hash.split('/');
  if (!me) {
    if (hash && page !== 'login') localStorage.setItem('lamma_next', location.hash);
    return renderLogin();
  }
  if (seq !== routeSeq) return;
  if (page === 'r' && arg) return renderRoom(decodeURIComponent(arg).toUpperCase().replace(/[^A-Z0-9]/g, ''));
  if (page === 'me') return renderProfile();
  if (page && page !== 'login') { location.hash = '#/'; return; }
  return renderHome();
}

(async function init() {
  syncClock();
  const { data: { session } } = await sb.auth.getSession();
  if (location.search.includes('code=') || location.search.includes('error')) history.replaceState(null, '', location.pathname + location.hash);
  me = session?.user || null;
  if (me) await loadMe();
  sb.auth.onAuthStateChange((_ev, s) => {
    const was = me?.id;
    me = s?.user || null;
    if (me?.id === was) return;
    setTimeout(async () => {
      if (me) {
        await loadMe();
        const next = localStorage.getItem('lamma_next');
        localStorage.removeItem('lamma_next');
        if (next && next !== location.hash) { location.hash = next; return; }
      } else { myProfile = null; profiles.clear(); }
      route();
    }, 0);
  });
  window.addEventListener('hashchange', route);
  if (me) { const next = localStorage.getItem('lamma_next'); if (next) { localStorage.removeItem('lamma_next'); if (next !== location.hash) { location.hash = next; return; } } }
  route();
})();
