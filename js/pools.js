/* Extra things that hide the treasures in each kind of I Spy scene. */
window.POOLS = {
  sea: ['fish', 'crab', 'starfish', 'shell', 'seahorse', 'octopus', 'turtle', 'coral', 'bottle', 'barrel', 'rope', 'ball', 'anchor', 'spoon', 'button', 'boot', 'crate', 'teapot', 'vase', 'pearl', 'key'],
  pirate: ['barrel', 'rope', 'hat', 'hook', 'flag', 'parrot', 'monkey', 'dice', 'spyglass', 'compass', 'map', 'bottle', 'ball', 'crab', 'shell', 'crate', 'anchor', 'fish', 'bucket', 'lantern', 'mouse'],
  gold: ['pan', 'shovel', 'pickaxe', 'boot', 'cowboy', 'bucket', 'lantern', 'rope', 'mouse', 'lizard', 'spoon', 'button', 'crate', 'leaf', 'barrel', 'pouch', 'horse', 'bone', 'candle', 'bell'],
  tomb: ['vase', 'scarab', 'ankh', 'lamp', 'cat', 'scorpion', 'mirror', 'comb', 'pot', 'feather', 'snake', 'statue', 'scroll', 'ring', 'bone', 'drum', 'spider', 'goblet'],
  jungle: ['leaf', 'frog', 'snake', 'butterfly', 'parrot', 'monkey', 'flower', 'spider', 'pot', 'feather', 'drum', 'lizard', 'snail', 'shell', 'rope', 'bat', 'llama'],
  desert: ['lizard', 'scorpion', 'cactus', 'bone', 'camel', 'pot', 'snake', 'lamp', 'boot', 'rope', 'bucket', 'vase', 'owl', 'lantern', 'crate', 'feather', 'goat'],
  field: ['mouse', 'snail', 'leaf', 'button', 'boot', 'spoon', 'butterfly', 'bone', 'flower', 'key', 'owl', 'bunny', 'horse', 'bucket', 'shovel', 'frog', 'spider', 'goat', 'crate'],
  palace: ['mirror', 'candle', 'book', 'clock', 'goblet', 'teapot', 'fan', 'key', 'ring', 'vase', 'cat', 'harp', 'scroll', 'statue', 'button', 'mouse', 'bell', 'comb', 'pearl'],
  cave: ['bat', 'spider', 'candle', 'rope', 'lantern', 'bone', 'pickaxe', 'bucket', 'mouse', 'snake', 'shovel', 'boot', 'crate', 'lizard', 'feather', 'snail', 'cowboy']
};
// matching pool for crystal scenes
window.BG_POOL = { cave: 'cave', mine: 'cave', crystalcave: 'cave', desert: 'desert', field: 'field', jungle: 'jungle', beach: 'sea', snow: 'field', river: 'gold', mountain: 'jungle' };
