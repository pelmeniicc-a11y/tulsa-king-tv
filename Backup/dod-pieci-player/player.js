'use strict';

const screenElement = document.getElementById('screen');
const hint = document.getElementById('hint');
const playerOrigin = 'https://telpa.lsm.lv';
let frame = null;
let loading = false;
let closing = false;
let hintTimer;

function showHint(message) {
  hint.textContent = message;
  hint.hidden = false;
}

function stopPlayer() {
  clearTimeout(hintTimer);
  if (frame) frame.remove();
  frame = null;
  delete screenElement.dataset.playing;
}

function exitPlayer() {
  if (closing) return;
  closing = true;
  stopPlayer();
  tizen.application.getCurrentApplication().exit();
}

function play() {
  if (!frame) {
    loadStudio();
    return;
  }
  frame.contentWindow.postMessage({source:'lsm-player', kind:'externalEvent', name:'play'}, playerOrigin);
}

async function loadStudio() {
  if (loading || closing || document.hidden) return;
  loading = true;
  showHint('Opening Dod Pieci!…');
  try {
    const url = await studioPlayerUrl();
    if (closing || document.hidden) return;
    frame = document.createElement('iframe');
    frame.title = 'Stikla studijas tiešraide';
    frame.tabIndex = -1;
    frame.allow = 'autoplay; fullscreen; encrypted-media';
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
    frame.src = url;
    screenElement.prepend(frame);
    screenElement.focus();
    hint.hidden = true;
    hintTimer = setTimeout(() => showHint('Press OK to play'), 10000);
  } catch (e) {
    if (!closing) showHint('Studio unavailable. Press OK to retry.');
  } finally {
    loading = false;
  }
}

window.addEventListener('message', event => {
  if (!frame || event.origin !== playerOrigin || event.source !== frame.contentWindow ||
      event.data?.source !== 'lsm-player' || event.data.kind !== 'event') return;
  const {name, payload} = event.data;
  if (name === 'ready') play();
  if (name === 'playing' || name === 'started') {
    screenElement.dataset.playing = 'yes';
    clearTimeout(hintTimer);
    hint.hidden = true;
  }
  if (name === 'error') {
    stopPlayer();
    showHint('Playback unavailable. Press OK to retry.');
  }
  if (name === 'profileChanged' && payload?.width > 0 && payload?.height > 0) {
    // The studio's SD rendition uses anamorphic pixels. Its HD renditions are square-pixel.
    const scale = Math.min(1, (payload.width / payload.height) / (16 / 9));
    if (scale >= 0.5) {
      frame.style.width = (100 * scale) + '%';
      frame.style.transform = 'scaleX(' + (1 / scale) + ')';
    }
  }
});

document.addEventListener('keydown', event => {
  if (event.keyCode === 10009 || ['Escape','Backspace','Back','Return'].includes(event.key)) {
    event.preventDefault();
    exitPlayer();
  } else if (event.key === 'Enter' && !event.repeat) {
    event.preventDefault();
    play();
  }
});
screenElement.onclick = play;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) exitPlayer();
  else if (!frame) loadStudio();
});
window.addEventListener('pagehide', stopPlayer);
loadStudio();
