// Ambermere Ledger — every tuning number in one place: the lake's three
// fishing spots, the eight species that live in them, the gear the shop
// sells, and the shape of one dawn-to-dusk day.

export const W = 1280;
export const H = 720;
export const HORIZON = 302;

// The day runs 05:40 -> 19:40 in about seven real minutes.
export const DAY_START = 340;   // minutes after midnight
export const DAY_END = 1180;
export const DAY_SECONDS = 420;
export const GOAL_COINS = 700;  // what the day must be worth for an S
export const START_COINS = 25;

// Where the angler stands and where the rod tip rests.
export const ANGLER = { x: 228, feetY: 592, shoulderY: 470 };
export const DOCK_EDGE_X = 392;

// Three spots, three different promises. `sweet` is the cast-power band
// that lands the bait right in the fish's parlour; `depth` is how far
// up-screen the bobber sits (perspective), `bite` scales waiting time.
export const SPOTS = [
  {
    id: 'reeds', name: 'Reed Shallows', x: 585, y: 592, sweet: [0.42, 0.66],
    bite: 0.8, blurb: 'Warm shallows. Quick bites, small fish, dawn perch.',
  },
  {
    id: 'channel', name: 'Deep Channel', x: 845, y: 462, sweet: [0.62, 0.86],
    bite: 1.15, blurb: 'Cold deep water. Slow, heavy, and worth the wait.',
  },
  {
    id: 'logs', name: 'Sunken Logs', x: 1105, y: 540, sweet: [0.72, 0.94],
    bite: 1.0, blurb: 'Snaggy timber. Trout and eels hide in the shade.',
  },
];

// rarity: 0 common .. 4 legendary. `haunts` weights each spot; `hours`
// is [from, to] in minutes when the species feeds hardest (outside it,
// its weight is quartered). strength/stamina shape the fight.
export const SPECIES = [
  {
    id: 'minnow', name: 'Glass Minnow', rarity: 0, kg: [0.08, 0.3], perKg: 26,
    strength: 0.35, stamina: 0.5, haunts: { reeds: 10, channel: 3, logs: 4 },
    hours: [340, 1180], body: '#b9d6d2', belly: '#eef7f2', fin: '#7fb3ac', pattern: 'plain',
  },
  {
    id: 'perch', name: 'Dawn Perch', rarity: 0, kg: [0.3, 1.1], perKg: 34,
    strength: 0.55, stamina: 0.75, haunts: { reeds: 10, channel: 4, logs: 5 },
    hours: [340, 640], body: '#d99a3d', belly: '#f6dfae', fin: '#a85f22', pattern: 'stripes',
  },
  {
    id: 'roach', name: 'Reed Roach', rarity: 1, kg: [0.4, 1.4], perKg: 40,
    strength: 0.6, stamina: 0.85, haunts: { reeds: 8, channel: 5, logs: 6 },
    hours: [420, 1020], body: '#9db8c4', belly: '#e8f0f2', fin: '#c45b4a', pattern: 'plain',
  },
  {
    id: 'carp', name: 'Mirror Carp', rarity: 1, kg: [1.2, 4.2], perKg: 38,
    strength: 0.85, stamina: 1.35, haunts: { reeds: 6, channel: 7, logs: 4 },
    hours: [540, 1140], body: '#c9a24e', belly: '#f2e2b0', fin: '#8a6a26', pattern: 'scales',
  },
  {
    id: 'catfish', name: 'Channel Catfish', rarity: 2, kg: [1.8, 6.5], perKg: 46,
    strength: 1.05, stamina: 1.6, haunts: { reeds: 1, channel: 10, logs: 3 },
    hours: [780, 1180], body: '#5d6d7e', belly: '#c3ced6', fin: '#3d4a58', pattern: 'whiskers',
  },
  {
    id: 'trout', name: 'Ember Trout', rarity: 2, kg: [0.7, 2.6], perKg: 72,
    strength: 0.95, stamina: 1.05, haunts: { reeds: 2, channel: 5, logs: 10 },
    hours: [340, 560], body: '#7d9b6a', belly: '#f3d9a4', fin: '#b5532e', pattern: 'spots',
  },
  {
    id: 'eel', name: 'Moon Eel', rarity: 3, kg: [0.9, 3.0], perKg: 96,
    strength: 1.0, stamina: 1.25, haunts: { reeds: 1, channel: 6, logs: 8 },
    hours: [960, 1180], body: '#4a5d8f', belly: '#b9c6e8', fin: '#2e3c63', pattern: 'ribbon',
  },
  {
    id: 'koi', name: 'Golden Koi', rarity: 3, kg: [1.0, 3.4], perKg: 150,
    strength: 0.9, stamina: 1.15, haunts: { reeds: 3, channel: 4, logs: 3 },
    hours: [340, 1180], body: '#e8a91c', belly: '#ffe9a8', fin: '#c47b12', pattern: 'patches',
  },
  {
    id: 'lantern', name: 'Old Lanternfish', rarity: 4, kg: [2.5, 5.5], perKg: 220,
    strength: 1.25, stamina: 1.9, haunts: { reeds: 0, channel: 5, logs: 2 },
    hours: [1020, 1180], body: '#31456b', belly: '#9fd8e8', fin: '#1d2c47', pattern: 'glow',
  },
];

export const RARITY_NAMES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLORS = ['#c8d4dc', '#8fd49a', '#6fc3e7', '#c99af0', '#ffd166'];

// Three gear tracks, three tiers each. Tier 0 is what you start with.
export const GEAR = [
  {
    id: 'rod', label: 'Rod', tiers: [
      { name: 'Willow Rod', cost: 0, note: 'Bends like a green branch.' },
      { name: 'Split-Cane Rod', cost: 90, note: 'Wider sweet spot, faster reel.' },
      { name: 'Carbon Dawn Rod', cost: 220, note: 'Feather-light. Reels like a winch.' },
    ],
  },
  {
    id: 'line', label: 'Line', tiers: [
      { name: 'Hemp Line', cost: 0, note: 'Snaps if you bully it.' },
      { name: 'Braided Silk', cost: 70, note: 'Holds far more tension.' },
      { name: 'Moonwire', cost: 180, note: 'Nearly unbreakable, sheds strain fast.' },
    ],
  },
  {
    id: 'bait', label: 'Bait', tiers: [
      { name: 'Garden Worms', cost: 0, note: 'Honest worms.' },
      { name: 'Glow Grubs', cost: 60, note: 'Bites come sooner, window widens.' },
      { name: 'Amber Lures', cost: 160, note: 'Rare fish cannot resist the shine.' },
    ],
  },
];

// Derived gear effects, indexed by tier.
export const ROD_FX = [
  { sweetPad: 0.0, reel: 0.16, chargeSpeed: 1.15 },
  { sweetPad: 0.05, reel: 0.2, chargeSpeed: 1.0 },
  { sweetPad: 0.1, reel: 0.26, chargeSpeed: 0.88 },
];
export const LINE_FX = [
  { snapAt: 1.0, shed: 0.85 },
  { snapAt: 1.18, shed: 1.05 },
  { snapAt: 1.38, shed: 1.35 },
];
export const BAIT_FX = [
  { biteScale: 1.0, window: 0.85, rareBoost: 1.0 },
  { biteScale: 0.72, window: 1.05, rareBoost: 1.5 },
  { biteScale: 0.52, window: 1.3, rareBoost: 2.4 },
];

export function gradeFor(worth) {
  if (worth >= GOAL_COINS) return { letter: 'S', title: 'Legend of Ambermere' };
  if (worth >= 560) return { letter: 'A', title: 'Master of the Dock' };
  if (worth >= 400) return { letter: 'B', title: 'Steady Hand' };
  if (worth >= 260) return { letter: 'C', title: 'Fair Day\'s Fishing' };
  if (worth >= 140) return { letter: 'D', title: 'A Few for Supper' };
  return { letter: 'E', title: 'The Fish Send Their Regards' };
}

export function clockLabel(minutes) {
  const m = Math.max(0, Math.min(1439, Math.floor(minutes)));
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function dayPhaseName(minutes) {
  if (minutes < 460) return 'First light';
  if (minutes < 660) return 'Morning';
  if (minutes < 840) return 'Midday';
  if (minutes < 1020) return 'Afternoon';
  if (minutes < 1120) return 'Golden hour';
  return 'Dusk';
}
