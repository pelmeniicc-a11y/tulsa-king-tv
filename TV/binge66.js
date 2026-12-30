'use strict';
// BingeAPI (bingeapi.st) adapter + shared 6.6 helpers. Self-contained: no dependency on other TV/*.js globals.
// Origin per docs: https://bingeapi.st (NOT bingeapi.com).

const BINGE_ORIGIN = 'https://bingeapi.st';
const BINGE_SOURCE_TAG = 'bingeapi_player';
const BINGE_COMMAND_TAG = 'bingeapi_player_command';

// Server table from bingeapi.com/docs (numbers are the `servers=` values).
// 4K-capable set per docs: Sirius, Yildun, Regulus, Wezen, Nashira, Tarazed.
const BINGE_SERVERS = [
  { id: 95, name: 'Regulus', quality: '4k', hevc: true,  hls: true,  subs: true,  multiAudio: true, notes: 'HLS, H.265 — may not work in some browsers' },
  { id: 87, name: 'Yildun',  quality: '4k', hevc: false, hls: false, subs: true,  multiAudio: false, notes: 'popular titles in 4K, slow updates' },
  { id: 84, name: 'Wezen',   quality: '4k', hevc: false, hls: true,  subs: true,  multiAudio: false, notes: 'might have mismatched titles' },
  { id: 80, name: 'Sirius',  quality: '4k', hevc: false, hls: false, subs: true,  multiAudio: false, notes: 'might show mismatched titles' },
  { id: 88, name: 'Nashira', quality: '4k', hevc: false, hls: false, subs: false, multiAudio: false, notes: 'popular titles in 4K, external subs needed' },
  { id: 94, name: 'Tarazed', quality: '4k', hevc: false, hls: false, subs: false, multiAudio: false, notes: 'external subs needed' },
  { id: 86, name: 'Vega',    quality: 'hd',  hevc: false, hls: false, subs: 'sometimes', multiAudio: false, notes: 'huge library, fast updates' },
  { id: 96, name: 'Canopus', quality: 'hd',  hevc: false, hls: true,  subs: true,  multiAudio: true,  notes: 'HLS, multi audio (EN+Indian)' },
  { id: 81, name: 'Aldebaran', quality: 'hd', hevc: false, hls: false, subs: false, multiAudio: true, notes: 'EN+Indian audio, very fast' },
  { id: 93, name: 'Mira',    quality: 'hd',  hevc: false, hls: false, subs: true,  multiAudio: false, notes: 'huge library' },
  { id: 85, name: 'Markab',  quality: 'hd',  hevc: false, hls: false, subs: 'sometimes', multiAudio: false, notes: 'big library' },
  { id: 92, name: 'Botein',  quality: 'hd',  hevc: false, hls: false, subs: 'sometimes', multiAudio: false, notes: 'big library' },
  { id: 82, name: 'Fomalhaut', quality: 'hd', hevc: false, hls: false, subs: false, multiAudio: false, notes: 'single quality, fast' },
  { id: 91, name: 'Ogma',    quality: 'hd',  hevc: false, hls: false, subs: true,  multiAudio: false, notes: 'old/obscure movies only' },
];

const BINGE_4K_SERVERS = BINGE_SERVERS.filter(s => s.quality === '4k').map(s => s.id);
// Preferred 4K order per task: Regulus, Yildun first.
const BINGE_4K_PREFERRED = [95, 87];

function bingeServerById(id){ return BINGE_SERVERS.find(s => s.id === id) || null; }

function bingeCapabilityLabel(s){
  const q = s.quality === '4k' ? '4K capable' : 'HD';
  const bits = [q];
  if (s.hevc) bits.push('HEVC');
  if (s.hls) bits.push('HLS');
  if (s.subs === true) bits.push('subs');
  if (s.subs === 'sometimes') bits.push('subs sometimes');
  if (s.multiAudio) bits.push('multi audio');
  if (s.id===95) bits.push('Startup varies');
  return s.name + ' — ' + bits.join(' · ');
}

// URL builder. params: { s, e, pos, servers, color, ... } ; pos is resume position (seconds) but resume=0 means start at 0,
// so we never pass t in URL; Home Cinema seeks after 'duration' event.
function buildBingeURL(id, season, episode, opts){
  opts = opts || {};
  const isTV = season != null && episode != null;
  const path = isTV ? '/embed/tv/' + id + '/' + season + '/' + episode : '/embed/movie/' + id;
  const u = new URL(path, BINGE_ORIGIN);
  // mandatory 6.6 params
  u.searchParams.set('sub_lang', 'en');
  u.searchParams.set('sub_os', '1');
  u.searchParams.set('resume', '0');
  u.searchParams.set('autonext', '0');
  u.searchParams.set('next', '0');
  u.searchParams.set('episodes', '0');
  u.searchParams.set('download', '0');
  if (opts.servers && opts.servers.length) u.searchParams.set('servers', opts.servers.join(','));
  if (opts.color) u.searchParams.set('color', opts.color);
  if (opts.autoplay === false) u.searchParams.set('autoplay', '0');
  if (opts.title === false) u.searchParams.set('title', '0');
  return u.href;
}

// Event parsing: BingeAPI events have { source: 'bingeapi_player', event, info }.
function parseBingeEvent(msg){
  if (!msg || msg.source !== BINGE_SOURCE_TAG) return null;
  const ev = msg.event;
  const info = msg.info;
  // Never coerce structured provider payloads or log their contents.
  if (['time','duration','seek','volume'].includes(ev) &&
      !((typeof info==='number'||typeof info==='string'&&info.trim())&&Number.isFinite(Number(info)))) return null;
  if ((ev==='serverchange'||ev==='error') && typeof info!=='string') return null;
  switch (ev){
    case 'play': case 'pause': case 'ended':
    case 'mute': case 'unmute':
    case 'fullscreen': case 'exitfullscreen':
      return { type: 'binge:' + ev };
    case 'time':
      return { type: 'binge:timeupdate', currentTime: Number(info) };
    case 'duration':
      return { type: 'binge:duration', duration: Number(info) };
    case 'seek':
      return { type: 'binge:seeked', time: Number(info) };
    case 'volume':
      return { type: 'binge:volume', volume: Number(info) };
    case 'buffering':
      return { type: 'binge:buffering', buffering: !!info };
    case 'serverchange':
      return { type: 'binge:serverchange', server: String(info || '') };
    case 'error':
      return { type: 'binge:error', message: String(info || '') };
    default:
      console.debug('BingeAPI unknown event',Date.now(),typeof ev==='string'&&/^[a-z]{1,32}$/i.test(ev)?ev:'unknown');
      return null;
  }
}

// Command mapping: Home Cinema command -> BingeAPI command(s).
function bingeCommand(cmd, ...args){
  switch (cmd){
    case 'play': return { command: 'play' };
    case 'pause': return { command: 'pause' };
    case 'toggle': return { command: 'toggle' };
    case 'seek': return { command: 'seek', value: Math.round(args[0] || 0) };
    case 'setMuted': return { command: args[0] ? 'mute' : 'unmute' };
    case 'setVolume': {
      const v = args[0];
      // accept 0-1 float or 1-100 percent
      const pct = v <= 1 ? Math.round(v * 100) : Math.round(v);
      return { command: 'volume', value: pct };
    }
    case 'fullscreen': return { command: 'fullscreen' };
    case 'exitfullscreen': return { command: 'exitfullscreen' };
    default: return null;
  }
}

function sendBingeCommand(frame, cmd, ...args){
  const payload = bingeCommand(cmd, ...args);
  if (!frame || !payload) return false;
  try { frame.contentWindow.postMessage(Object.assign({ source: BINGE_COMMAND_TAG }, payload), BINGE_ORIGIN); return true; }
  catch (e){ return false; }
}

// Quality state enum + honest label rules.
const QUALITY_STATE = { VERIFIED_UHD: 'verified-uhd', CAPABLE_UHD: 'capable-uhd', UNKNOWN: 'unknown' };
// BingeAPI: never "verified-uhd" from API (no resolution exposed). 4K server => capable-uhd; otherwise unknown.
function bingeQualityState(server){
  const s = bingeServerById(server);
  if (!s) return QUALITY_STATE.UNKNOWN;
  return s.quality === '4k' ? QUALITY_STATE.CAPABLE_UHD : QUALITY_STATE.UNKNOWN;
}
function bingeQualityLabel(state){
  switch (state){
    case QUALITY_STATE.VERIFIED_UHD: return '4K verified';
    case QUALITY_STATE.CAPABLE_UHD: return '4K capable';
    default: return 'Quality unknown';
  }
}

// Smart UHD routing chain (server ids).
const SMART_UHD_CHAIN = {
  binge4kPreferred: [95, 87],          // Regulus, Yildun
  binge4kOther: [84, 80, 88, 94],     // Wezen, Sirius, Nashira, Tarazed
  hdBinge: [86, 96, 81, 93, 85, 92, 82, 91], // HD servers
  // CineSrc fallbacks expressed as provider markers, not Binge ids:
  cinesrcLight: 'cinesrc:light',
  cinesrcComet: 'cinesrc:comet',
};

// Quality modes.
const QUALITY_MODES = ['smart-uhd','smart-hd','auto','4k','1080p','720p','data-saver'];
const PROVIDER_MODES = ['auto','bingeapi','cinesrc','personal'];

// Gates: identity (duration within tolerance), english audio, english subs, no ad problems.
function durationOk(saved, actual, toleranceSec){
  toleranceSec = toleranceSec == null ? 90 : toleranceSec;
  if (!saved || !actual) return true; // no info -> don't block
  return Math.abs(saved - actual) <= Math.min(toleranceSec, saved * 0.05);
}

// Cross-provider recovery debounce.
const RECOVERY_DEBOUNCE_MS = 8000;
const MAX_SWITCHES_PER_SESSION = 4;
function canSwitch(now, lastSwitchAt, switchCount){
  if (switchCount >= MAX_SWITCHES_PER_SESSION) return false;
  if (lastSwitchAt && (now - lastSwitchAt) < RECOVERY_DEBOUNCE_MS) return false;
  return true;
}

// Build ordered candidate list for smart routing given prefs + device.
function buildSmartChain(qualityMode, providerMode, device){
  const samsung = device === 'samsung';
  const maxQ = samsung ? '4k' : '1080p'; // Mac starts 1080p
  const out = [];
  const addBinge = (providerMode === 'auto' || providerMode === 'bingeapi');
  const addCine = (providerMode === 'auto' || providerMode === 'cinesrc');
  if (qualityMode === 'smart-uhd' || qualityMode === '4k'){
    if (addBinge && maxQ === '4k'){
      for (const id of SMART_UHD_CHAIN.binge4kPreferred) out.push({ provider: 'bingeapi', server: id });
      for (const id of SMART_UHD_CHAIN.binge4kOther) out.push({ provider: 'bingeapi', server: id });
    }
  }
  if (addBinge){
    for (const id of SMART_UHD_CHAIN.hdBinge) out.push({ provider: 'bingeapi', server: id });
  }
  if (addCine){
    out.push({ provider: 'cinesrc', server: 'light' });
    out.push({ provider: 'cinesrc', server: 'comet' });
  }
  // dedup preserving order
  const seen = new Set();
  return out.filter(c => { const k = c.provider + ':' + c.server; if (seen.has(k)) return false; seen.add(k); return true; });
}

// Expose lexical consts to the global object (vm context / window) for testability and external consumers.
globalThis.BINGE_ORIGIN = BINGE_ORIGIN;
globalThis.BINGE_SOURCE_TAG = BINGE_SOURCE_TAG;
globalThis.BINGE_COMMAND_TAG = BINGE_COMMAND_TAG;
globalThis.BINGE_SERVERS = BINGE_SERVERS;
globalThis.BINGE_4K_SERVERS = BINGE_4K_SERVERS;
globalThis.BINGE_4K_PREFERRED = BINGE_4K_PREFERRED;
globalThis.QUALITY_STATE = QUALITY_STATE;
globalThis.RECOVERY_DEBOUNCE_MS = RECOVERY_DEBOUNCE_MS;
globalThis.MAX_SWITCHES_PER_SESSION = MAX_SWITCHES_PER_SESSION;
globalThis.SMART_UHD_CHAIN = SMART_UHD_CHAIN;
globalThis.QUALITY_MODES = QUALITY_MODES;
globalThis.PROVIDER_MODES = PROVIDER_MODES;

// Server capability label for settings UI.
function serverCapabilityLabel(provider, serverId){
  if (provider === 'cinesrc'){
    if (serverId === 'light') return 'CineSrc Light — HD · Previously reliable';
    if (serverId === 'comet') return 'CineSrc Comet — HD';
    return 'CineSrc ' + serverId + ' — HD';
  }
  const s = bingeServerById(serverId);
  if (!s) return 'BingeAPI ' + serverId + ' — unknown';
  return bingeCapabilityLabel(s);
}
