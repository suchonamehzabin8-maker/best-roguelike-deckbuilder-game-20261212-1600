// All game content: cards, enemies, relics and events for Emberfall Reliquary.
// Card fields: cost, type, rarity, and any of dmg/hits/block/draw/energy/burn/
// vuln/weak/str/heal/aoe/exhaust/retain. `up` holds the upgraded overrides.
export const CARDS = {
  ember_strike: { name: 'Ember Strike', cost: 1, type: 'Attack', rarity: 'starter', icon: 'flame', dmg: 6, up: { dmg: 9 } },
  ward:         { name: 'Lantern Ward', cost: 1, type: 'Skill', rarity: 'starter', icon: 'shield', block: 5, up: { block: 8 } },
  kindle:       { name: 'Kindle', cost: 1, type: 'Skill', rarity: 'starter', icon: 'flame', burn: 3, up: { burn: 5 } },
  twin_sparks:  { name: 'Twin Sparks', cost: 1, type: 'Attack', rarity: 'starter', icon: 'spark', dmg: 4, hits: 2, up: { dmg: 5 } },

  cinder_jab:   { name: 'Cinder Jab', cost: 0, type: 'Attack', rarity: 'common', icon: 'spark', dmg: 4, up: { dmg: 6 } },
  ash_guard:    { name: 'Ashen Guard', cost: 1, type: 'Skill', rarity: 'common', icon: 'shield', block: 7, up: { block: 10 } },
  heavy_toll:   { name: 'Heavy Toll', cost: 2, type: 'Attack', rarity: 'common', icon: 'bell', dmg: 14, up: { dmg: 19 } },
  quick_prayer: { name: 'Quick Prayer', cost: 0, type: 'Skill', rarity: 'common', icon: 'eye', draw: 2, exhaust: true, up: { draw: 3 } },
  oil_flask:    { name: 'Oil Flask', cost: 1, type: 'Skill', rarity: 'common', icon: 'flask', vuln: 2, up: { vuln: 3 } },
  smother:      { name: 'Smother', cost: 1, type: 'Skill', rarity: 'common', icon: 'wave', weak: 2, block: 4, up: { weak: 3, block: 6 } },
  sweeping_arc: { name: 'Sweeping Arc', cost: 1, type: 'Attack', rarity: 'common', icon: 'sword', dmg: 5, aoe: true, up: { dmg: 7 } },
  stoke:        { name: 'Stoke the Wick', cost: 1, type: 'Skill', rarity: 'common', icon: 'flame', energy: 2, exhaust: true, up: { cost: 0 } },
  iron_rosary:  { name: 'Iron Rosary', cost: 1, type: 'Attack', rarity: 'common', icon: 'chain', dmg: 7, block: 4, up: { dmg: 9, block: 6 } },
  mend:         { name: 'Mend the Light', cost: 1, type: 'Skill', rarity: 'common', icon: 'heart', heal: 6, exhaust: true, up: { heal: 10 } },

  pyre_blade:   { name: 'Pyre Blade', cost: 2, type: 'Attack', rarity: 'uncommon', icon: 'sword', dmg: 10, burn: 4, up: { dmg: 13, burn: 6 } },
  bastion:      { name: 'Bastion Prayer', cost: 2, type: 'Skill', rarity: 'uncommon', icon: 'shield', block: 14, up: { block: 18 } },
  bulwark_slam: { name: 'Bulwark Slam', cost: 1, type: 'Attack', rarity: 'uncommon', icon: 'bell', dmgFromBlock: true, up: { dmgBonus: 4 } },
  fan_flames:   { name: 'Fan the Flames', cost: 1, type: 'Skill', rarity: 'uncommon', icon: 'flame', burn: 2, aoe: true, up: { burn: 3 } },
  grave_wind:   { name: 'Grave Wind', cost: 1, type: 'Skill', rarity: 'uncommon', icon: 'wave', draw: 2, block: 5, up: { draw: 3, block: 7 } },
  flurry:       { name: 'Censer Flurry', cost: 2, type: 'Attack', rarity: 'uncommon', icon: 'chain', dmg: 4, hits: 4, up: { hits: 5 } },
  searing_brand:{ name: 'Searing Brand', cost: 1, type: 'Attack', rarity: 'uncommon', icon: 'flame', dmg: 5, vuln: 2, up: { dmg: 7, vuln: 3 } },
  second_wind:  { name: 'Second Wind', cost: 1, type: 'Skill', rarity: 'uncommon', icon: 'heart', block: 6, draw: 1, energy: 1, up: { block: 9 } },
  ember_heart:  { name: 'Ember Heart', cost: 1, type: 'Power', rarity: 'uncommon', icon: 'heart', str: 2, up: { str: 3 } },
  glass_dagger: { name: 'Glass Dagger', cost: 0, type: 'Attack', rarity: 'uncommon', icon: 'sword', dmg: 8, exhaust: true, up: { dmg: 12 } },

  cathedral_fall:{ name: 'Cathedral Fall', cost: 3, type: 'Attack', rarity: 'rare', icon: 'bell', dmg: 22, aoe: true, up: { dmg: 30 } },
  phoenix_pyre: { name: 'Phoenix Pyre', cost: 2, type: 'Attack', rarity: 'rare', icon: 'flame', dmg: 8, burn: 8, up: { dmg: 11, burn: 11 } },
  aegis_dawn:   { name: 'Aegis of Dawn', cost: 2, type: 'Skill', rarity: 'rare', icon: 'shield', block: 12, draw: 2, up: { block: 16, draw: 3 } },
  wrath_choir:  { name: 'Wrath of the Choir', cost: 2, type: 'Power', rarity: 'rare', icon: 'eye', str: 3, draw: 1, up: { str: 4 } },
  soul_tithe:   { name: 'Soul Tithe', cost: 0, type: 'Skill', rarity: 'rare', icon: 'skull', energy: 2, draw: 2, exhaust: true, selfDmg: 3, up: { draw: 3 } },
  judgment:     { name: 'Final Judgment', cost: 3, type: 'Attack', rarity: 'rare', icon: 'sword', dmg: 34, exhaust: true, up: { dmg: 44 } },
  everburning:  { name: 'Everburning', cost: 2, type: 'Power', rarity: 'rare', icon: 'flame', burnAllPerTurn: 3, up: { burnAllPerTurn: 4 } },
};
export const STARTER_DECK = ['ember_strike','ember_strike','ember_strike','ember_strike','ward','ward','ward','ward','kindle','twin_sparks'];
export const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');

// Enemy intents are chosen by weighted pattern in main.js; `moves` lists what
// each creature can telegraph. kind: attack/block/buff/debuff/charge.
export const ENEMIES = {
  drowned_acolyte: { name: 'Drowned Acolyte', hp: [26, 32], hue: 190, shape: 'hood', moves: [
    { kind: 'attack', dmg: 7, w: 3, label: 'Sodden swipe' }, { kind: 'debuff', weak: 1, w: 1, label: 'Cold whisper' }, { kind: 'block', amt: 6, w: 1, label: 'Silt shroud' }] },
  candle_imp: { name: 'Candle Imp', hp: [18, 23], hue: 32, shape: 'imp', moves: [
    { kind: 'attack', dmg: 5, hits: 2, w: 3, label: 'Wax darts' }, { kind: 'buff', str: 2, w: 1, label: 'Guttering rage' }] },
  silt_hound: { name: 'Silt Hound', hp: [30, 38], hue: 150, shape: 'hound', moves: [
    { kind: 'attack', dmg: 9, w: 3, label: 'Lunge' }, { kind: 'attack', dmg: 4, hits: 3, w: 2, label: 'Mauling' }] },
  bell_wraith: { name: 'Bell Wraith', hp: [34, 42], hue: 265, shape: 'wraith', moves: [
    { kind: 'attack', dmg: 11, w: 2, label: 'Tolling strike' }, { kind: 'debuff', vuln: 2, w: 2, label: 'Funeral peal' }, { kind: 'block', amt: 10, w: 1, label: 'Bronze veil' }] },
  reliquary_knight: { name: 'Reliquary Knight', hp: [52, 62], hue: 45, shape: 'knight', moves: [
    { kind: 'attack', dmg: 13, w: 3, label: 'Relic blade' }, { kind: 'block', amt: 12, w: 2, label: 'Raised shield' }, { kind: 'buff', str: 2, w: 1, label: 'Oath renewed' }] },
  choir_mother: { name: 'Choir Mother', hp: [66, 76], hue: 320, shape: 'mother', elite: true, moves: [
    { kind: 'attack', dmg: 8, hits: 3, w: 2, label: 'Harmonised blows' }, { kind: 'debuff', weak: 2, w: 1, label: 'Dirge' }, { kind: 'buff', str: 3, w: 1, label: 'Crescendo' }] },
  drowned_giant: { name: 'Drowned Giant', hp: [84, 96], hue: 205, shape: 'giant', elite: true, moves: [
    { kind: 'charge', dmg: 26, w: 2, label: 'Raising the anchor' }, { kind: 'attack', dmg: 14, w: 2, label: 'Anchor sweep' }, { kind: 'block', amt: 14, w: 1, label: 'Barnacled hide' }] },
  keeper_of_embers: { name: 'The Keeper of Embers', hp: [150, 150], hue: 18, shape: 'keeper', boss: true, moves: [
    { kind: 'attack', dmg: 15, w: 3, label: 'Ember lash' }, { kind: 'attack', dmg: 7, hits: 3, w: 2, label: 'Spark storm' },
    { kind: 'charge', dmg: 32, w: 2, label: 'Stoking the great pyre' }, { kind: 'buff', str: 2, w: 1, label: 'Feeds the flame' }, { kind: 'debuff', vuln: 2, w: 1, label: 'Ashen curse' }] },
};
export const NORMAL_FIGHTS = [
  ['drowned_acolyte'], ['candle_imp', 'candle_imp'], ['silt_hound'], ['drowned_acolyte', 'candle_imp'],
  ['bell_wraith'], ['silt_hound', 'candle_imp'], ['reliquary_knight'], ['bell_wraith', 'drowned_acolyte'],
  ['reliquary_knight', 'candle_imp'], ['silt_hound', 'silt_hound'],
];
export const ELITE_FIGHTS = [['choir_mother'], ['drowned_giant'], ['choir_mother', 'candle_imp']];

export const RELICS = {
  brass_lantern: { name: 'Brass Lantern', icon: 'flame', text: 'Start each combat with 6 Block.' },
  ember_charm:   { name: 'Ember Charm', icon: 'spark', text: 'Your first Attack each combat applies 3 Burn.' },
  pilgrim_boots: { name: 'Pilgrim Boots', icon: 'wave', text: 'Draw 1 extra card on turn 1.' },
  cracked_bell:  { name: 'Cracked Bell', icon: 'bell', text: 'Gain 1 Energy on turn 1.' },
  saint_bone:    { name: 'Saint’s Bone', icon: 'skull', text: 'Heal 4 HP after each combat.' },
  gilded_key:    { name: 'Gilded Key', icon: 'eye', text: 'Gain 25% more gold.' },
  iron_censer:   { name: 'Iron Censer', icon: 'chain', text: 'Start each combat with 1 Strength.' },
  tide_pearl:    { name: 'Tide Pearl', icon: 'heart', text: '+12 Max HP. Heal 12 now.' },
};

export const EVENTS = [
  { title: 'The Flooded Confessional', body: 'Behind a curtain of black water, something still listens. A brass slot waits for an offering — or a confession.',
    choices: [
      { label: 'Offer 40 gold', sub: 'Gain a random relic', kind: 'buyRelic', cost: 40 },
      { label: 'Confess a burden', sub: 'Remove a card from your deck', kind: 'remove' },
      { label: 'Walk away', sub: 'Nothing happens', kind: 'leave' }] },
  { title: 'A Shrine of Cold Candles', body: 'Hundreds of candles, all unlit, all recently warm. One match rests on the altar, already struck.',
    choices: [
      { label: 'Light them all', sub: 'Heal 18 HP', kind: 'heal', amt: 18 },
      { label: 'Take the flame', sub: 'Upgrade a random card', kind: 'upgradeRandom' },
      { label: 'Pocket the wax', sub: 'Gain 55 gold', kind: 'gold', amt: 55 }] },
  { title: 'The Sunken Market', body: 'A merchant rows between drowned stalls, lanterns swaying. “Everything must go,” she laughs. “It already has.”',
    choices: [
      { label: 'Buy a mystery card', sub: 'Pay 35 gold, gain a random rare', kind: 'buyRare', cost: 35 },
      { label: 'Trade blood for coin', sub: 'Lose 8 HP, gain 80 gold', kind: 'bloodGold' },
      { label: 'Decline politely', sub: 'Nothing happens', kind: 'leave' }] },
];
