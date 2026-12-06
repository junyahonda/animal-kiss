import { createPhotoDeck } from './photo-deck.js';

const animal = document.querySelector('#animal');
const animalName = document.querySelector('#animal-name');
const kiss = document.querySelector('#kiss');
const tally = document.querySelector('#tally');
const loadingNote = document.querySelector('#loading-note');
const hintText = document.querySelector('#hint-text');
const KISS_DURATION = 820;
const KISS_HINT = hintText.textContent;
const OFFLINE_MESSAGE = 'You’re offline — reconnect to load more animals.';

let current;
let nextPhoto;
let preloadFailed = false;
let serverUnreachable = false;
let reconnectTimer;
let busy = true;
let kisses = 0;

function isOffline() {
  return !navigator.onLine || serverUnreachable;
}

async function canReachServer() {
  try {
    await fetch('./kiss.svg', { method: 'HEAD', cache: 'no-store' });
    return true;
  } catch {
    return false;
  }
}

function checkForReconnect() {
  if (reconnectTimer !== undefined) return;
  reconnectTimer = setTimeout(async () => {
    reconnectTimer = undefined;
    if (!navigator.onLine || !serverUnreachable) return;
    if (await canReachServer()) reconnect();
    else checkForReconnect();
  }, 2000);
}

const deck = createPhotoDeck({
  async shouldRetry() {
    if (isOffline()) return false;
    if (await canReachServer()) return true;
    serverUnreachable = true;
    checkForReconnect();
    return false;
  },
  async load(photo) {
    const image = new Image();
    image.className = 'animal-photo';
    image.alt = photo.name;
    image.draggable = false;
    if (photo.position) image.style.objectPosition = photo.position;
    image.src = photo.url;
    await image.decode();
    return image;
  },
});

function preload() {
  preloadFailed = false;
  const pending = nextPhoto
    ? nextPhoto.then((photo) => photo ?? deck.next(current))
    : deck.next(current);
  nextPhoto = pending;
  hintText.textContent = KISS_HINT;
  pending.then((photo) => {
    if (pending !== nextPhoto || photo) return;
    preloadFailed = true;
    hintText.textContent = isOffline() ? OFFLINE_MESSAGE : 'Couldn’t load the next animal. Tap to try again.';
  });
}

function show(photo) {
  if (current) current.image.replaceWith(photo.image);
  else animal.prepend(photo.image);

  current = photo;
  nextPhoto = undefined;
  preload();
  loadingNote.hidden = true;
  animalName.textContent = photo.name;
  animal.setAttribute('aria-label', `Give ${photo.name.toLowerCase()} a kiss`);
}

function unlock() {
  busy = false;
  animal.setAttribute('aria-disabled', String(!current && isOffline()));
}

async function start() {
  busy = true;
  animal.setAttribute('aria-disabled', 'true');
  animal.setAttribute('aria-label', 'Loading your first animal');
  loadingNote.textContent = 'Finding a little friend…';

  const photo = isOffline() ? null : await deck.next();
  if (photo) show(photo);
  else {
    const message = isOffline() ? OFFLINE_MESSAGE : 'Couldn’t load a photo. Tap to try again.';
    loadingNote.textContent = message;
    animal.setAttribute('aria-label', message);
    hintText.textContent = isOffline() ? 'The zoo will reload when you reconnect.' : 'Tap the card to reload the zoo.';
  }
  unlock();
}

animal.addEventListener('click', async (event) => {
  if (busy) return;
  if (!current) {
    if (!isOffline()) await start();
    return;
  }
  if (preloadFailed) {
    if (!navigator.onLine) return;
    if (serverUnreachable) {
      if (!(await canReachServer()) || busy) return;
      serverUnreachable = false;
    }
    preload();
  }

  busy = true;
  animal.setAttribute('aria-disabled', 'true');

  const bounds = animal.getBoundingClientRect();
  const x = event.detail ? (event.clientX - bounds.left) / bounds.width : .5;
  const y = event.detail ? (event.clientY - bounds.top) / bounds.height : .5;
  kiss.style.left = `${x * 100}%`;
  kiss.style.top = `${y * 100}%`;
  kiss.hidden = false;
  kisses += 1;
  tally.textContent = `${kisses} ${kisses === 1 ? 'kiss' : 'kisses'}`;

  await new Promise((resolve) => setTimeout(resolve, KISS_DURATION));
  let photo;
  let pending;
  do {
    pending = nextPhoto;
    photo = await pending;
  } while (pending !== nextPhoto);
  kiss.hidden = true;
  if (photo) show(photo);
  unlock();
});

function reconnect() {
  serverUnreachable = false;
  clearTimeout(reconnectTimer);
  reconnectTimer = undefined;
  if (current) preload();
  else if (!busy) start();
}

window.addEventListener('online', reconnect);

window.addEventListener('offline', () => {
  if (current && preloadFailed) hintText.textContent = OFFLINE_MESSAGE;
  else if (!current && !busy) start();
});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});

start();
