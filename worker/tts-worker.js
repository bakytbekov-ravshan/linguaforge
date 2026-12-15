// Cloudflare Worker: озвучка через Gemini. Ключ хранится в секрете GEMINI_API_KEY (в коде его нет).
// Переменные (необязательно): TTS_MODEL - своя модель, ALLOWED_ORIGINS - список адресов через запятую.
const MODELS = ['gemini-3.8-flash-tts', 'gemini-3.1-flash-tts-preview', 'gemini-2.5-flash-preview-tts'];
const VOICES = ['Zephyr', 'Puck', 'Charon', 'Kore', 'Fenrir', 'Leda', 'Orus', 'Aoede', 'Callirrhoe', 'Autonoe', 'Enceladus', 'Iapetus', 'Umbriel', 'Algieba', 'Despina', 'Erinome', 'Algenib', 'Rasalgethi', 'Laomedeia', 'Achernar', 'Alnilam', 'Schedar', 'Gacrux', 'Pulcherrima', 'Achird', 'Zubenelgenubi', 'Sadachbia', 'Sadaltager', 'Sulafat', 'Vindemiatrix'];
const DEFAULT_ORIGINS = ['https://bakytbekov-ravshan.github.io', 'http://localhost:8138'];
const MAX_CHARS = 500;

function cors(origin, extra = {}) {
  return { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', 'Vary': 'Origin', ...extra };
}
function json(obj, status, origin) {
  return new Response(JSON.stringify(obj), { status, headers: cors(origin, { 'Content-Type': 'application/json' }) });
}
function b64ToBytes(b64) {
  const bin = atob(b64), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
// Gemini может вернуть готовый WAV или "сырой" PCM 24 кГц, 16 бит, моно. Приводим к WAV.
function toWav(bytes) {
  if (bytes.length > 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) return bytes;
  const rate = 24000, ch = 1, bits = 16, h = new DataView(new ArrayBuffer(44));
  const s = (o, t) => { for (let i = 0; i < t.length; i++) h.setUint8(o + i, t.charCodeAt(i)); };
  s(0, 'RIFF'); h.setUint32(4, 36 + bytes.length, true); s(8, 'WAVE'); s(12, 'fmt ');
  h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, ch, true); h.setUint32(24, rate, true);
  h.setUint32(28, rate * ch * bits / 8, true); h.setUint16(32, ch * bits / 8, true); h.setUint16(34, bits, true);
  s(36, 'data'); h.setUint32(40, bytes.length, true);
  const out = new Uint8Array(44 + bytes.length); out.set(new Uint8Array(h.buffer), 0); out.set(bytes, 44);
  return out;
}
async function sha(text) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}
async function gemini(env, model, voice, text) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
    body: JSON.stringify({
      contents: [{ parts: [{ text }] }],
      generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } }
    })
  });
  if (!r.ok) return { status: r.status, detail: (await r.text()).slice(0, 300) };
  const data = await r.json();
  const part = (data.candidates?.[0]?.content?.parts || []).find(p => p.inlineData?.data);
  if (!part) return { status: 502, detail: 'нет аудио в ответе' };
  return { audio: toWav(b64ToBytes(part.inlineData.data)) };
}

export default {
  async fetch(request, env, ctx) {
    const allowed = (env.ALLOWED_ORIGINS ? env.ALLOWED_ORIGINS.split(',').map(s => s.trim()) : DEFAULT_ORIGINS);
    const origin = request.headers.get('Origin') || '';
    if (!allowed.includes(origin)) return new Response('forbidden', { status: 403 });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    if (request.method !== 'POST') return json({ error: 'POST only' }, 405, origin);
    if (!env.GEMINI_API_KEY) return json({ error: 'GEMINI_API_KEY не задан в секретах Worker' }, 500, origin);

    let body;
    try { body = await request.json(); } catch (e) { return json({ error: 'bad json' }, 400, origin); }
    const text = String(body.text || '').trim().slice(0, MAX_CHARS);
    const voice = VOICES.includes(body.voice) ? body.voice : 'Orus';
    if (!text) return json({ error: 'empty text' }, 400, origin);

    const cache = caches.default;
    const key = new Request('https://tts.cache/' + voice + '/' + await sha(text));
    const hit = await cache.match(key);
    if (hit) return new Response(hit.body, { status: 200, headers: cors(origin, { 'Content-Type': 'audio/wav', 'X-Cache': 'hit' }) });

    const models = env.TTS_MODEL ? [env.TTS_MODEL, ...MODELS] : MODELS;
    let last;
    for (const model of models) {
      last = await gemini(env, model, voice, text);
      if (last.audio) {
        const res = new Response(last.audio, { headers: { 'Content-Type': 'audio/wav', 'Cache-Control': 'public, max-age=2592000' } });
        ctx.waitUntil(cache.put(key, res.clone()));
        return new Response(last.audio, { status: 200, headers: cors(origin, { 'Content-Type': 'audio/wav', 'X-Model': model }) });
      }
      if (last.status === 429) break; // лимит бесплатного уровня, другие модели не помогут
    }
    return json({ error: 'gemini', status: last.status, detail: last.detail }, last.status === 429 ? 429 : 502, origin);
  }
};
