import { createPhotoDeck } from './photo-deck.js';

const animal = document.querySelector('#animal');
const animalName = document.querySelector('#animal-name');
const kiss = document.querySelector('#kiss');
const tally = document.querySelector('#tally');
const loadingNote = document.querySelector('#loading-note');
const KISS_DURATION = 820;

let current;
let next;
let busy = true;
let kisses = 0;

const deck = createPhotoDeck({
  async load(photo) {
    const image = new Image();
    image.className = 'animal-photo';
    image.alt = '';
    image.draggable = false;
    if (photo.position) image.style.objectPosition = photo.position;
    image.src = photo.url;
    await image.decode();
    return image;
  },
});

function show(photo) {
  if (current) current.image.replaceWith(photo.image);
  else animal.prepend(photo.image);

  current = photo;
  next = deck.prepareNext(photo);
  loadingNote.hidden = true;
  animalName.textContent = photo.name;
  animal.setAttribute('aria-label', `Give ${photo.name.toLowerCase()} a kiss`);
}

function unlock() {
  busy = false;
  animal.setAttribute('aria-disabled', 'false');
}

async function start() {
  busy = true;
  animal.setAttribute('aria-disabled', 'true');
  animal.setAttribute('aria-label', 'Loading your first animal');
  loadingNote.textContent = 'Finding a little friend…';

  const photo = await deck.first();
  if (photo) show(photo);
  else {
    loadingNote.textContent = 'Couldn’t load a photo. Tap to try again.';
    animal.setAttribute('aria-label', 'Couldn’t load a photo. Try again');
  }
  unlock();
}

animal.addEventListener('click', async (event) => {
  if (busy) return;
  if (!current) {
    await start();
    return;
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
  const photo = await next();
  kiss.hidden = true;
  if (photo) show(photo);
  else next = deck.prepareNext(current);
  unlock();
});

start();
