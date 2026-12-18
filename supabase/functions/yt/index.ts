// لمّة: بحث يوتيوب + الرائج + المشابه، مع تخزين مؤقت حتى نوفّر من حصة المفتاح اليومية
import { createClient } from 'npm:@supabase/supabase-js@2';

// browser key of the site (locked to the site address + YouTube/Drive APIs); sent with the site as referrer
const KEY = Deno.env.get('YOUTUBE_API_KEY') || 'AIzaSyDij4WAAqsA7f72AtEtToxyRSlhQIaF-9I';
const SITE = 'https://justsoo111-dotcom.github.io/lamma/';
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });

function dur(iso = '') {
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return '';
  const [h, mi, s] = [+(m[1] || 0), +(m[2] || 0), +(m[3] || 0)];
  return (h ? `${h}:${String(mi).padStart(2, '0')}` : `${mi}`) + ':' + String(s).padStart(2, '0');
}
async function yt(path: string, params: Record<string, string>) {
  const u = new URL(`https://www.googleapis.com/youtube/v3/${path}`);
  for (const [k, v] of Object.entries({ ...params, key: KEY })) u.searchParams.set(k, v);
  const r = await fetch(u, { headers: { Referer: SITE } });
  const j = await r.json();
  if (!r.ok) throw new Error(j?.error?.errors?.[0]?.reason || j?.error?.message || 'youtube error');
  return j;
}
function mapVideos(items: any[]) {
  return items
    .filter((v) => v.status?.embeddable !== false && v.snippet?.liveBroadcastContent !== 'upcoming')
    .map((v) => ({
      kind: 'youtube', id: v.id, title: v.snippet.title, channel: v.snippet.channelTitle,
      thumb: v.snippet.thumbnails?.high?.url || v.snippet.thumbnails?.medium?.url || `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
      duration: v.snippet.liveBroadcastContent === 'live' ? 'مباشر' : dur(v.contentDetails?.duration),
    }));
}
async function details(ids: string[]) {
  if (!ids.length) return [];
  const j = await yt('videos', { part: 'snippet,contentDetails,status', id: ids.join(','), maxResults: '50' });
  const byId = new Map(j.items.map((v: any) => [v.id, v]));
  return mapVideos(ids.map((id) => byId.get(id)).filter(Boolean));
}
async function search(q: string) {
  const j = await yt('search', { part: 'id', q, type: 'video', videoEmbeddable: 'true', maxResults: '24', regionCode: 'IQ', relevanceLanguage: 'ar', safeSearch: 'moderate' });
  return details(j.items.map((i: any) => i.id.videoId).filter(Boolean));
}
async function trending(region: string) {
  const j = await yt('videos', { part: 'snippet,contentDetails,status', chart: 'mostPopular', regionCode: region, maxResults: '30' });
  return mapVideos(j.items);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (!KEY) return json({ error: 'no_key' }, 503);
  const u = new URL(req.url);
  const q = (u.searchParams.get('q') || '').trim().slice(0, 120);
  const mode = q ? 'search' : 'trending';
  const region = /^[A-Z]{2}$/.test(u.searchParams.get('region') || '') ? u.searchParams.get('region')! : 'IQ';
  const cacheKey = mode === 'search' ? `s:${q.toLowerCase()}` : `t:${region}`;
  const maxAge = mode === 'search' ? 12 * 3600e3 : 2 * 3600e3;

  const { data: hit } = await db.from('yt_cache').select('data,at').eq('key', cacheKey).maybeSingle();
  if (hit && Date.now() - Date.parse(hit.at) < maxAge) return json({ items: hit.data, cached: true });
  try {
    const items = mode === 'search' ? await search(q) : await trending(region);
    await db.from('yt_cache').upsert({ key: cacheKey, data: items, at: new Date().toISOString() });
    return json({ items });
  } catch (e) {
    if (hit) return json({ items: hit.data, cached: true, stale: true });
    const msg = String((e as Error).message);
    return json({ error: /quota/i.test(msg) ? 'quota' : msg }, 502);
  }
});
