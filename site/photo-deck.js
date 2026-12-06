export const LOCAL_PHOTOS = [
  ['elephant', 'An African bush elephant', 'Mammals', '20% center'],
  ['giraffe', 'A giraffe', 'Mammals'],
  ['lion', 'A lion', 'Mammals'],
  ['tiger', 'A Bengal tiger', 'Mammals', '2% center'],
  ['zebra', 'A plains zebra', 'Mammals', '30% center'],
  ['hippo', 'A hippopotamus', 'Mammals', '0% center'],
  ['rhino', 'A white rhino', 'Mammals', '85% center'],
  ['gorilla', 'A western lowland gorilla', 'Mammals'],
  ['chimpanzee', 'A chimpanzee', 'Mammals', 'center 29%'],
  ['orangutan', 'A Bornean orangutan', 'Mammals', 'center 30%'],
  ['sloth', 'A brown-throated sloth', 'Mammals'],
  ['capybara', 'A capybara', 'Mammals'],
  ['kangaroo', 'A red kangaroo', 'Mammals'],
  ['koala', 'A koala', 'Mammals'],
  ['panda', 'A giant panda', 'Mammals'],
  ['red-panda', 'A red panda', 'Mammals', '72% center'],
  ['polar-bear', 'A polar bear', 'Mammals'],
  ['brown-bear', 'A brown bear', 'Mammals', '63% center'],
  ['meerkat', 'A group of meerkats', 'Mammals'],
  ['lemurs', 'A ring-tailed lemur', 'Mammals', 'center 82%'],
  ['cheetah', 'A cheetah', 'Mammals', '76% center'],
  ['snow-leopard', 'A snow leopard', 'Mammals', '34% center'],
  ['wolf', 'A gray wolf', 'Mammals', '63% center'],
  ['red-fox', 'A red fox', 'Mammals', '85% center'],
  ['camel', 'A Bactrian camel', 'Mammals', '8% center'],
  ['alpaca', 'An alpaca', 'Mammals', '69% center'],
  ['bison', 'An American bison', 'Mammals', '73% center'],
  ['hedgehog', 'A European hedgehog', 'Mammals', '30% center'],
  ['tapir', 'A Malayan tapir', 'Mammals', '0% center'],
  ['penguin', 'An emperor penguin family', 'Birds', 'center top'],
  ['flamingo', 'An American flamingo', 'Birds', '25% center'],
  ['toucan', 'A toco toucan', 'Birds', '70% center'],
  ['peacock', 'An Indian peacock', 'Birds', 'center 25%'],
  ['owl', 'A snowy owl', 'Birds'],
  ['macaw', 'A scarlet macaw', 'Birds', '25% center'],
  ['ostrich', 'A group of ostriches', 'Birds', '28% center'],
  ['cassowary', 'A southern cassowary', 'Birds', '30% center'],
  ['sea-turtle', 'A green sea turtle', 'Reptiles', '25% center'],
  ['chameleon', 'A veiled chameleon', 'Reptiles', '83% center'],
  ['alligator', 'An American alligator', 'Reptiles', 'center bottom'],
  ['komodo-dragon', 'A Komodo dragon', 'Reptiles', '72% center'],
  ['iguana', 'A green iguana', 'Reptiles', 'center 35%'],
  ['tree-frog', 'A red-eyed tree frog', 'Amphibians'],
  ['axolotl', 'An axolotl', 'Amphibians'],
  ['poison-dart-frog', 'A golden poison frog', 'Amphibians', '64% center'],
  ['sea-otter', 'A sea otter', 'Aquatic'],
  ['sea-lion', 'A California sea lion', 'Aquatic', '27% center'],
  ['dolphin', 'A common bottlenose dolphin', 'Aquatic', '79% center'],
  ['octopus', 'A giant Pacific octopus', 'Aquatic', '42% center'],
  ['stingray', 'A southern stingray', 'Aquatic'],
].map(([animal, name, group, position]) => ({ animal, name, group, position, url: `./photos/${animal}.webp` }));

function swap(items, first, second) {
  [items[first], items[second]] = [items[second], items[first]];
}

export function createPhotoDeck({ load, random = Math.random, photos = LOCAL_PHOTOS, shouldRetry = () => true }) {
  let bag = [];

  function refill(previous) {
    bag = [...photos];
    for (let i = bag.length - 1; i > 0; i--) {
      swap(bag, i, Math.floor(random() * (i + 1)));
    }
    const last = bag.length - 1;
    if (last > 0 && bag[last].animal === previous?.animal) {
      swap(bag, last, Math.floor(random() * last));
    }
  }

  async function next(previous) {
    const attempted = new Set();
    let refilled = false;
    while (bag.length || !refilled) {
      if (!bag.length) {
        refill(previous);
        refilled = true;
      }

      const last = bag.length - 1;
      const index = bag[last]?.animal === previous?.animal ? last - 1 : last;
      if (index < 0) {
        bag = [];
        continue;
      }

      const [photo] = bag.splice(index, 1);
      if (attempted.has(photo.animal)) continue;
      attempted.add(photo.animal);
      try {
        return { ...photo, image: await load(photo) };
      } catch {
        if (!(await shouldRetry())) {
          bag.splice(index, 0, photo);
          return null;
        }
      }
    }
    return null;
  }

  return { next };
}
