import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { test } from 'node:test';
import { createPhotoDeck, LOCAL_PHOTOS } from '../site/photo-deck.js';

const [elephant, giraffe, lion] = LOCAL_PHOTOS;
const load = async (photo) => photo.url;
const unavailable = async () => { throw new Error('Offline'); };

test('the zoo covers all five groups with unique animals and bundled photos', async () => {
  assert.ok(LOCAL_PHOTOS.length >= 45);
  assert.deepEqual(new Set(LOCAL_PHOTOS.map(({ group }) => group)),
    new Set(['Mammals', 'Birds', 'Reptiles', 'Amphibians', 'Aquatic']));
  assert.equal(new Set(LOCAL_PHOTOS.map(({ animal }) => animal)).size, LOCAL_PHOTOS.length);
  assert.equal(new Set(LOCAL_PHOTOS.map(({ url }) => url)).size, LOCAL_PHOTOS.length);
  for (const photo of LOCAL_PHOTOS) {
    await access(new URL(photo.url, new URL('../site/', import.meta.url)));
  }
});

test('the first photo is selected randomly from the bundled collection', async () => {
  const deck = createPhotoDeck({ load, random: () => .99 });
  const photo = await deck.next();
  assert.equal(photo.animal, LOCAL_PHOTOS.at(-1).animal);
  assert.equal(photo.image, photo.url);
});

test('every shuffled round shows the full roster without repeats', async () => {
  const deck = createPhotoDeck({ load, random: () => .57 });
  const roster = new Set(LOCAL_PHOTOS.map(({ animal }) => animal));
  let photo;
  for (let round = 0; round < 3; round++) {
    const seen = new Set();
    for (let i = 0; i < roster.size; i++) {
      const previous = photo;
      photo = await deck.next(previous);
      assert.notEqual(photo.animal, previous?.animal);
      seen.add(photo.animal);
    }
    assert.deepEqual(seen, roster);
  }
});

test('reshuffling never repeats the previous animal, even when the shuffle puts it first', async () => {
  const draws = [0, .99, .5];
  const deck = createPhotoDeck({ photos: [elephant, giraffe], load, random: () => draws.shift() });
  const first = await deck.next();
  const second = await deck.next(first);
  assert.equal(first.animal, elephant.animal);
  assert.equal(second.animal, giraffe.animal);
  assert.equal((await deck.next(second)).animal, elephant.animal);
});

test('the next photo is preloaded and switches to a different animal', async () => {
  const loaded = [];
  const deck = createPhotoDeck({
    photos: [elephant, giraffe],
    random: () => .99,
    load: async (photo) => loaded.push(photo.animal),
  });
  const next = deck.next(elephant);
  assert.deepEqual(loaded, ['giraffe']);
  assert.equal((await next).animal, 'giraffe');
});

test('a broken image falls back to another local animal', async () => {
  const deck = createPhotoDeck({
    photos: [elephant, giraffe, lion],
    random: () => .99,
    load: async (photo) => photo.animal === lion.animal ? unavailable() : load(photo),
  });
  assert.equal((await deck.next(elephant)).animal, 'giraffe');
});

test('an offline preload preserves the next animal for the first draw after reconnecting', async () => {
  let online = true;
  const attempts = [];
  const deck = createPhotoDeck({
    photos: [elephant, giraffe, lion],
    random: () => .99,
    load(photo) {
      attempts.push(photo.animal);
      return online ? load(photo) : unavailable();
    },
    shouldRetry: () => online,
  });
  const first = await deck.next();
  online = false;
  assert.equal(await deck.next(first), null);
  assert.deepEqual(attempts, ['lion', 'giraffe']);
  online = true;
  const next = await deck.next(first);
  assert.equal(next.animal, 'giraffe');
});
