// لمّة: يزامن مشغّل Netflix / Shahid ويا غرفة لمّة. صاحب الغرفة هو المتحكم الوحيد.
import { createClient } from '@supabase/supabase-js';

const SB_URL = 'https://kdzpeztnujioedqlcxdm.supabase.co';
const SB_KEY = 'sb_publishable_KtmheOfafo8WGMUSyxWZbA_2Em9YMWo';
const SITE = location.hostname.includes('netflix') ? 'netflix' : 'shahid';

let token = '', uid = '';
let sb = null, channel = null, room = null, clockOffset = 0;
let applyingUntil = 0, lastSent = 0;
const now = () => Date.now() + clockOffset;
const ts = (v) => (typeof v === 'number' ? v : Date.parse(String(v).replace(' ', 'T').replace(/(\.\d{3})\d+/, '$1').replace(/([+-]\d{2})$/, '$1:00')) || Date.now());

/* ---------- which episode is open in this tab ---------- */
function currentId() {
  if (SITE === 'netflix') return (location.pathname.match(/\/watch\/(\d+)/) || [])[1] || '';
  return (location.pathname.match(/id-(\d+)/) || [])[1] || '';
}
function roomVideoId(r) {
  if (!r) return '';
  if (r.video_kind === 'netflix') return String(r.video_id);
  if (r.video_kind === 'shahid') return (String(r.video_id).match(/id-(\d+)/) || [])[1] || '';
  return '';
}
const video = () => [...document.querySelectorAll('video')].sort((a, b) => (b.duration || 0) - (a.duration || 0))[0] || null;

/* ---------- small status badge on the page ---------- */
const badge = document.createElement('div');
badge.style.cssText = 'position:fixed;top:14px;left:14px;z-index:2147483647;font:600 13px system-ui,sans-serif;direction:rtl;padding:8px 14px;border-radius:999px;background:rgba(13,11,20,.85);color:#fff;box-shadow:0 6px 20px rgba(0,0,0,.4);pointer-events:none;transition:opacity .3s';
function setBadge(text, ok) {
  badge.textContent = (ok ? '🟢 ' : '⚪ ') + 'لمّة · ' + text;
  if (!badge.isConnected) document.documentElement.append(badge);
  badge.style.opacity = '1';
  clearTimeout(setBadge.t);
  if (ok) setBadge.t = setTimeout(() => { badge.style.opacity = '.35'; }, 6000);
}

/* ---------- control ---------- */
const isController = () => room && (room.owner_id === uid || room.control === 'all');
function expected() { return room.playing ? room.position + (now() - ts(room.state_at)) / 1000 : room.position; }
function seekTo(t) {
  applyingUntil = Date.now() + 1500;
  if (SITE === 'netflix') window.postMessage({ lamma: 'seek', t }, location.origin);
  else { const v = video(); if (v) v.currentTime = t; }
}
function apply(force) {
  const v = video();
  if (!room || !v || !v.duration) return;
  if (currentId() !== roomVideoId(room)) { setBadge('هاي مو حلقة الغرفة', false); return; }
  let exp = Math.min(expected(), v.duration - 0.5);
  if (!isFinite(exp)) return;
  if (room.playing && v.paused) { applyingUntil = Date.now() + 1500; v.play().catch(() => setBadge('اضغط تشغيل مرة وحدة حتى تلحگهم', false)); }
  if (!room.playing && !v.paused) { applyingUntil = Date.now() + 1500; v.pause(); }
  if (force || Math.abs(v.currentTime - exp) > (room.playing ? 1.6 : 0.6)) seekTo(exp);
  setBadge(isController() ? '👑 أنت المتحكم' : 'متزامن ويا الغرفة', true);
}
async function send(playing, position) {
  if (!isController()) return;
  lastSent = Date.now();
  room.playing = playing; room.position = position; room.state_at = now();
  channel?.send({ type: 'broadcast', event: 'pb', payload: { playing, position, at: room.state_at, by: uid } });
  await sb.rpc('set_playback', { p_room: room.id, p_playing: playing, p_position: position });
}
// the controller using Netflix's own buttons drives the room; anyone else gets put back in sync
function onLocal() {
  const v = video();
  if (!room || !v || Date.now() < applyingUntil || currentId() !== roomVideoId(room)) return;
  if (isController()) {
    const moved = Math.abs(v.currentTime - expected()) > 1.5;
    if (v.paused !== !room.playing || moved) send(!v.paused, v.currentTime);
  } else setTimeout(() => apply(true), 300);
}
let hooked = null;
function hookVideo() {
  const v = video();
  if (!v || v === hooked) return;
  hooked = v;
  for (const ev of ['play', 'pause', 'seeked']) v.addEventListener(ev, onLocal);
  v.addEventListener('loadedmetadata', () => apply(true));
}

/* ---------- connection ---------- */
async function refetch() {
  if (!sb || !room) return;
  const { data } = await sb.from('rooms').select('*').eq('id', room.id).maybeSingle();
  if (!data) { room = null; setBadge('خلصت اللمّة', false); return; }
  // first load (no state yet) always takes the room's real position
  const fresh = room.state_at == null || ts(data.state_at) >= ts(room.state_at) - 800;
  room = fresh ? data : { ...data, playing: room.playing, position: room.position, state_at: room.state_at };
  apply(false);
}
async function connect(r) {
  if (channel) { sb.removeChannel(channel); channel = null; }
  room = r;
  sb ||= createClient(SB_URL, SB_KEY, { accessToken: async () => token, realtime: { params: { eventsPerSecond: 20 } } });
  try { const t0 = Date.now(); const { data } = await sb.rpc('server_now'); const t1 = Date.now(); if (data) clockOffset = data - (t0 + t1) / 2; } catch { /* */ }
  await refetch();
  if (!room) return;
  channel = sb.channel(`room:${room.id}`, { config: { broadcast: { self: false } } })
    .on('broadcast', { event: 'pb' }, ({ payload: p }) => {
      if (p.at < ts(room.state_at) - 300) return;
      Object.assign(room, { playing: p.playing, position: p.position, state_at: p.at });
      apply(true);
    })
    .on('broadcast', { event: 'room' }, () => refetch())
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `id=eq.${room.id}` }, () => refetch())
    .subscribe((s) => { if (s === 'SUBSCRIBED') { setBadge(isController() ? '👑 أنت المتحكم' : 'اتصلت بالغرفة', true); apply(true); } });
}

async function start() {
  const st = await chrome.storage.local.get(['token', 'uid', 'room']);
  token = st.token || ''; uid = st.uid || '';
  const r = st.room;
  if (!token || !r) { setBadge('افتح الغرفة بلمّة أول', false); return; }
  if (roomVideoId(r) !== currentId()) { if (currentId()) setBadge('هاي مو حلقة الغرفة', false); return; }
  if (!room || room.id !== r.id) connect(r);
}
chrome.storage.onChanged.addListener((c) => {
  if (c.token) token = c.token.newValue || '';
  if (c.uid) uid = c.uid.newValue || '';
  if (c.room) start();
});
// Netflix and Shahid change episodes without reloading the page
let lastPath = location.pathname;
setInterval(() => {
  if (location.pathname !== lastPath) { lastPath = location.pathname; room = null; start(); }
  hookVideo();
  if (room) apply(false);
}, 1500);
setInterval(refetch, 8000);
// while someone is watching here, the room stays alive (the lamma tab may be asleep in the background)
setInterval(() => { if (sb && room && token) sb.rpc('touch_room', { p_room: room.id, p_viewers: -1 }).then(() => {}); }, 30000);
start();
