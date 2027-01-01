import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SidecarApp, Response } from 'sidecar_sdk';
import { fetchAgyQuota, isValidConversationId, readConversationContext, readPluginUiLanguage } from './meter_core.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = resolve(__dirname, '..', '..');
const SPRITES_DIR = join(__dirname, 'sprites');
const SOUNDS_DIR = join(__dirname, 'sounds');
const MAX_SOUND_BYTES = 2 * 1024 * 1024;
const STATIC_FILES = {
  '/styles.css': ['styles.css', 'text/css; charset=utf-8'],
  '/app.js': ['app.js', 'application/javascript; charset=utf-8'],
};
const SPRITE_ALLOWLIST = [
  'happy_idle_tail',
  'happy_idle_sleep',
  'happy_curious_ear',
  'happy_stretching',
  'happy_grooming',
  'happy_playful_paw',
  'happy_loaf_chubby',
  'happy_eating_snack',
  'happy_heavy_panting',
  'happy_dizzy_overfull',
  'happy_mega_chonk_alarm',
  'happy_run_1',
  'happy_run_2',
  'happy_run_3',
  'happy_run_4',
  'happy_run_5',
  'happy_run_6',
  'happy_meow_1',
  'happy_meow_2',
  'happy_meow_3',
  'happy_pet',
  'happy_hop',
  'bowl_100',
  'bowl_80',
  'bowl_60',
  'bowl_40',
  'bowl_20',
  'bowl_0',
];
const SOUND_KEYS = ['meow', 'meow_alert', 'purr'];
const SOUND_EXTS = [
  ['.wav', 'audio/wav'],
  ['.mp3', 'audio/mpeg'],
  ['.ogg', 'audio/ogg'],
];
const NO_CACHE = { 'Cache-Control': 'no-store, no-cache, must-revalidate' };
const QUOTA_TTL_MS = 60_000;

function loadSpriteDataUris() {
  const sprites = {};
  for (const key of SPRITE_ALLOWLIST) {
    const filePath = join(SPRITES_DIR, `${key}.png`);
    if (existsSync(filePath)) {
      sprites[key] = `data:image/png;base64,${readFileSync(filePath).toString('base64')}`;
    }
  }
  return sprites;
}

function loadCustomSoundDataUris() {
  const sounds = {};
  if (!existsSync(SOUNDS_DIR)) return sounds;
  for (const key of SOUND_KEYS) {
    for (const [ext, mime] of SOUND_EXTS) {
      const filePath = join(SOUNDS_DIR, `${key}${ext}`);
      if (!existsSync(filePath)) continue;
      try {
        const st = statSync(filePath);
        if (!st.isFile() || st.size <= 0 || st.size > MAX_SOUND_BYTES) continue;
        sounds[key] = `data:${mime};base64,${readFileSync(filePath).toString('base64')}`;
        break;
      } catch {
        // Skip unreadable audio file
      }
    }
  }
  return sounds;
}

const SPRITE_MAP = loadSpriteDataUris();

let quotaState = { available: false, loading: true, reason: 'Loading quota...', fetchedAtMs: 0 };
let quotaInFlight = false;

function triggerQuotaRefresh(force = false) {
  const now = Date.now();
  if (quotaInFlight) return;
  if (!force && quotaState.fetchedAtMs > 0 && now - quotaState.fetchedAtMs < QUOTA_TTL_MS) return;
  quotaInFlight = true;
  fetchAgyQuota()
    .then((res) => { quotaState = { ...res, loading: false, fetchedAtMs: Date.now() }; })
    .catch(() => { quotaState = { available: false, loading: false, reason: 'Quota check failed', fetchedAtMs: Date.now() }; })
    .finally(() => { quotaInFlight = false; });
}

triggerQuotaRefresh(true);

const app = new SidecarApp();

app.page('/', () => readFileSync(join(__dirname, 'index.html'), 'utf-8'));

for (const [route, [file, contentType]] of Object.entries(STATIC_FILES)) {
  app.api(
    route,
    () => new Response(readFileSync(join(__dirname, file), 'utf-8'), { contentType, headers: NO_CACHE }),
    'GET',
  );
}

app.api('/api/sprites', () => ({ available: Object.keys(SPRITE_MAP).length > 0, sprites: SPRITE_MAP }), 'GET');

app.api('/api/sounds', () => {
  const sounds = loadCustomSoundDataUris();
  return { available: Object.keys(sounds).length > 0, sounds };
}, 'GET');

app.api('/api/context', (data) => {
  const conv = String(data.conversationId || app.config.conversationId || '').trim();
  const cap = data.capacity ? Number(data.capacity) : null;
  const uiLanguage = readPluginUiLanguage(PLUGIN_ROOT);
  if (!conv || !isValidConversationId(conv)) {
    return { conversationId: null, available: false, uiLanguage, reason: 'Open a conversation to monitor Context Memory Usage.', etag: `empty-${uiLanguage}` };
  }
  const snap = readConversationContext(conv, cap);
  const etag = createHash('sha256')
    .update(`v3|${uiLanguage}|${conv}|${cap || 'auto'}|${snap.mtimeMs || 0}|${snap.size || 0}|${snap.usedTokens || 0}|${snap.breakdown?.tools || 0}`)
    .digest('hex')
    .slice(0, 24);
  if (data.etag && data.etag === etag) return { conversationId: conv, unchanged: true, uiLanguage, etag };
  return { ...snap, uiLanguage, etag };
}, 'GET');

app.api('/api/quota', (data) => {
  const force = data.force === '1' || data.force === 'true';
  triggerQuotaRefresh(force);
  return { ...quotaState, refreshing: quotaInFlight };
}, 'GET');

app.run();
