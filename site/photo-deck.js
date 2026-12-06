export const LOCAL_PHOTOS = [
  { animal: 'rabbit', name: 'A little rabbit', file: 'rabbit', position: 'center 44%' },
  { animal: 'panda', name: 'A giant panda', file: 'panda', position: 'center 52%' },
  { animal: 'lemur', name: 'Two ring-tailed lemurs', file: 'lemurs', position: '55% center' },
  { animal: 'tiger', name: 'A tiger', file: 'tiger', position: '38% center' },
  { animal: 'dog', name: 'Two golden puppies', file: 'puppies' },
  { animal: 'cat', name: 'A ginger cat', file: 'cat', position: 'center 43%' },
  { animal: 'bird', name: 'A little songbird', file: 'bird' },
  { animal: 'lion', name: 'A lion', file: 'lion', position: '36% center' },
].map(({ file, ...photo }) => ({ ...photo, url: `./photos/${file}.webp` }));

const REMOTE_SOURCES = [
  {
    animal: 'dog',
    name: 'A dog',
    endpoint: 'https://dog.ceo/api/breeds/image/random',
    host: 'images.dog.ceo',
    imageURL: (data) => data?.message,
  },
  {
    animal: 'cat',
    name: 'A cat',
    endpoint: 'https://api.thecatapi.com/v1/images/search',
    host: 'cdn2.thecatapi.com',
    imageURL: (data) => data?.[0]?.url,
  },
];

function takeRandom(items, random) {
  return items.splice(Math.floor(random() * items.length), 1)[0];
}

export async function fetchRemotePhoto(previous, random = Math.random, request = fetch) {
  const sources = REMOTE_SOURCES.filter(({ animal }) => animal !== previous?.animal);
  const { animal, name, endpoint, host, imageURL } = takeRandom(sources, random);
  const response = await request(endpoint, { cache: 'no-store', signal: AbortSignal.timeout(2500) });
  if (!response.ok) throw new Error('Photo service is unavailable');
  const url = new URL(imageURL(await response.json()));
  if (url.origin !== `https://${host}`) throw new Error('Unexpected photo provider');
  return { animal, name, url: url.href };
}

export function createPhotoDeck({ load, remote = fetchRemotePhoto, random = Math.random, photos = LOCAL_PHOTOS }) {
  async function local(previous) {
    const candidates = photos.filter(({ animal }) => animal !== previous?.animal);
    while (candidates.length) {
      const photo = takeRandom(candidates, random);
      try {
        return { ...photo, image: await load(photo) };
      } catch {
        continue;
      }
    }
    return null;
  }

  function prepareNext(previous) {
    let remoteReady;
    if (random() < .35) {
      remote(previous, random)
        .then(async (photo) => {
          remoteReady = { ...photo, image: await load(photo) };
        })
        .catch(() => {});
    }
    const localReady = local(previous);
    return async () => {
      if (remoteReady) return remoteReady;
      const photo = await localReady;
      return remoteReady ?? photo;
    };
  }

  return { first: () => local(), prepareNext };
}
