import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { test } from 'node:test';
import { createPhotoDeck, fetchRemotePhoto, LOCAL_PHOTOS } from '../site/photo-deck.js';

const [rabbit, panda, lemur] = LOCAL_PHOTOS;
const load = async (photo) => photo.url;
const unavailable = async () => { throw new Error('Offline'); };

test('every bundled photo has a deployable file', async () => {
  for (const photo of LOCAL_PHOTOS) {
    await access(new URL(photo.url, new URL('../site/', import.meta.url)));
  }
});

test('the first photo is selected randomly from the bundled collection', async () => {
  const deck = createPhotoDeck({ load, random: () => .99 });
  const photo = await deck.first();
  assert.equal(photo.animal, LOCAL_PHOTOS.at(-1).animal);
  assert.equal(photo.image, photo.url);
});

test('the next photo is preloaded and switches to a different animal', async () => {
  const loaded = [];
  const deck = createPhotoDeck({
    photos: [rabbit, panda],
    random: () => .5,
    load: async (photo) => loaded.push(photo.animal),
  });
  const next = deck.prepareNext(rabbit);
  assert.deepEqual(loaded, ['panda']);
  assert.equal((await next()).animal, 'panda');
});

test('an unavailable remote provider and broken local image fall back to another local animal', async () => {
  const deck = createPhotoDeck({
    photos: [rabbit, panda, lemur],
    random: () => 0,
    remote: unavailable,
    load: async (photo) => photo === panda ? unavailable() : load(photo),
  });
  assert.equal((await deck.prepareNext(rabbit)()).animal, 'lemur');
});

test('a pending remote request does not block the next local photo', async () => {
  const deck = createPhotoDeck({
    photos: [rabbit, panda],
    random: () => 0,
    remote: () => new Promise(() => {}),
    load,
  });
  assert.equal((await deck.prepareNext(rabbit)()).animal, 'panda');
});

test('a decoded remote photo is used if already available when the next round begins', async () => {
  const dog = { animal: 'dog', name: 'A dog', url: 'https://images.dog.ceo/example.jpg' };
  const deck = createPhotoDeck({
    photos: [rabbit, panda],
    random: () => 0,
    remote: async () => dog,
    load,
  });
  const next = deck.prepareNext(rabbit);
  await new Promise(setImmediate);
  assert.deepEqual(await next(), { ...dog, image: dog.url });
});

test('remote lookup skips the previous animal and accepts only its provider’s image URLs', async () => {
  const cat = { animal: 'cat', name: 'A cat', url: 'https://cdn2.thecatapi.com/images/example.jpg' };
  const request = async (endpoint) => {
    assert.equal(endpoint, 'https://api.thecatapi.com/v1/images/search');
    return { ok: true, json: async () => [{ url: cat.url }] };
  };
  assert.deepEqual(await fetchRemotePhoto({ animal: 'dog' }, () => 0, request), cat);

  const badRequest = async () => ({
    ok: true,
    json: async () => ({ message: 'http://images.dog.ceo/example.jpg' }),
  });
  await assert.rejects(fetchRemotePhoto(rabbit, () => 0, badRequest), /Unexpected photo provider/);
});
