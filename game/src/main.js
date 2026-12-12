// Emberfall Reliquary — a roguelike deckbuilder.
// You are the lantern-bearer descending a drowned cathedral-city: choose a path
// down the flooded nave, fight with a deck of ember-lit relics, gather cards and
// relics, and face the Keeper of Embers before your light goes out.
import { CARDS, STARTER_DECK, REWARD_POOL, ENEMIES, NORMAL_FIGHTS, ELITE_FIGHTS, RELICS, EVENTS } from './data.js';
import { icon, creature, heroSvg, NODE_ICON, NODE_LABEL } from './art.js';
import { makeRng, seedFromUrl } from './rng.js';
import { sfx, toggleMute, muted } from './audio.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
const FLOORS = 9; // rows of map nodes; row 0 is the descent, the last row is the boss

let uid = 1;
const mkCard = (id, upgraded = false) => ({ uid: uid++, id, upgraded });
export function cardDef(c) {
  const base = CARDS[c.id];
  return c.upgraded ? { ...base, ...base.up, name: base.name + '+' } : base;
}
export function cardText(c) {
  const d = cardDef(c), parts = [];
  if (d.dmgFromBlock) parts.push(`Deal damage equal to your <b>Block</b>${d.dmgBonus ? ` <b>+${d.dmgBonus}</b>` : ''}.`);
  if (d.dmg) parts.push(`Deal <b>${d.dmg}</b> damage${d.hits > 1 ? ` <b>${d.hits}</b> times` : ''}${d.aoe ? ' to <b>ALL</b> enemies' : ''}.`);
  if (d.block) parts.push(`Gain <b>${d.block} Block</b>.`);
  if (d.burn) parts.push(`Apply <b>${d.burn} Burn</b>${d.aoe && !d.dmg ? ' to <b>ALL</b> enemies' : ''}.`);
  if (d.vuln) parts.push(`Apply <b>${d.vuln} Vulnerable</b>.`);
  if (d.weak) parts.push(`Apply <b>${d.weak} Weak</b>.`);
  if (d.str) parts.push(`Gain <b>${d.str} Strength</b>.`);
  if (d.burnAllPerTurn) parts.push(`At end of your turn, apply <b>${d.burnAllPerTurn} Burn</b> to ALL enemies.`);
  if (d.draw) parts.push(`Draw <b>${d.draw}</b> card${d.draw > 1 ? 's' : ''}.`);
  if (d.energy) parts.push(`Gain <b>${d.energy} Energy</b>.`);
  if (d.heal) parts.push(`Heal <b>${d.heal} HP</b>.`);
  if (d.selfDmg) parts.push(`Lose <b>${d.selfDmg} HP</b>.`);
  if (d.exhaust) parts.push('<i>Exhaust.</i>');
  return parts.join(' ');
}
const needsTarget = (c) => { const d = cardDef(c); return !d.aoe && (d.dmg || d.burn || d.vuln || d.weak || d.dmgFromBlock); };

let S = null; // whole run state
function newRun(seed) {
  const rng = makeRng(seed);
  S = {
    seed, rng, screen: 'title', floor: 0, gold: 99, hp: 72, maxHp: 72,
    deck: STARTER_DECK.map((id) => mkCard(id)), relics: ['brass_lantern'],
    map: genMap(rng), at: null, visited: new Set(), combat: null,
    reward: null, shop: null, event: null, overlay: null, msg: '',
    stats: { kills: 0, cardsPlayed: 0, goldEarned: 0, elites: 0 },
    banner: '', floats: [], shakeId: null, flashId: null,
  };
  return S;
}
// Branching map: 9 floors, 2–4 nodes each, edges to the row below; boss on top.
function genMap(rng) {
  const rows = [];
  for (let f = 0; f < FLOORS; f++) {
    if (f === 0) { rows.push([{ id: '0-0', floor: 0, col: 0, type: 'battle', x: 50, next: [] }]); continue; }
    if (f === FLOORS - 1) { rows.push([{ id: `${f}-0`, floor: f, col: 0, type: 'boss', x: 50, next: [] }]); continue; }
    if (f === FLOORS - 2) { rows.push([{ id: `${f}-0`, floor: f, col: 0, type: 'rest', x: 50, next: [] }]); continue; }
    const n = rng.int(2, 4), row = [];
    for (let i = 0; i < n; i++) {
      let type = 'battle';
      const r = rng.next();
      if (f >= 2 && r < 0.14) type = 'elite';
      else if (r < 0.30) type = 'event';
      else if (r < 0.42) type = 'rest';
      else if (r < 0.54) type = 'shop';
      else if (r < 0.63) type = 'treasure';
      row.push({ id: `${f}-${i}`, floor: f, col: i, type, x: n === 1 ? 50 : 13 + (74 * i) / (n - 1) + rng.int(-2, 2), next: [] });
    }
    rows.push(row);
  }
  for (let f = 0; f < FLOORS - 1; f++) {
    const cur = rows[f], nxt = rows[f + 1];
    for (const node of cur) {
      const sorted = nxt.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next = [sorted[0].id];
      if (sorted[1] && S_rngChance()) node.next.push(sorted[1].id);
    }
    for (const m of nxt) { // every node above must be reachable
      if (!cur.some((node) => node.next.includes(m.id))) {
        const near = cur.slice().sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0];
        near.next.push(m.id);
      }
    }
  }
  return rows.flat();
  function S_rngChance() { return rng.chance(0.55); }
}
const nodeById = (id) => S.map.find((n) => n.id === id);
function availableNodes() {
  if (!S.at) return S.map.filter((n) => n.floor === 0);
  return nodeById(S.at).next.map(nodeById);
}
const hasRelic = (id) => S.relics.includes(id);
function gainGold(n) {
  const total = Math.round(n * (hasRelic('gilded_key') ? 1.25 : 1));
  S.gold += total; S.stats.goldEarned += total;
  return total;
}
function gainRelic(id) {
  if (!id || hasRelic(id)) return null;
  S.relics.push(id); sfx.relic();
  if (id === 'tide_pearl') { S.maxHp += 12; S.hp = Math.min(S.maxHp, S.hp + 12); }
  return RELICS[id];
}
const unownedRelics = () => Object.keys(RELICS).filter((id) => !hasRelic(id));
function randomCardId(rareBias = 0) {
  const r = S.rng.next();
  const rarity = r < 0.10 + rareBias ? 'rare' : r < 0.42 + rareBias ? 'uncommon' : 'common';
  const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === rarity);
  return S.rng.pick(pool.length ? pool : REWARD_POOL);
}

// ---------------- combat ----------------
function startCombat(kind) {
  const rng = S.rng;
  let ids;
  if (kind === 'boss') ids = ['keeper_of_embers'];
  else if (kind === 'elite') ids = rng.pick(ELITE_FIGHTS);
  else ids = rng.pick(NORMAL_FIGHTS.filter((f) => S.floor > 1 || f.length === 1));
  const enemies = ids.map((id) => {
    const d = ENEMIES[id];
    const hp = rng.int(d.hp[0], d.hp[1]) + (kind === 'battle' ? Math.floor(S.floor * 1.2) : 0);
    return { uid: uid++, id, name: d.name, hp, maxHp: hp, block: 0, burn: 0, vuln: 0, weak: 0, str: 0, intent: null, charging: 0 };
  });
  S.combat = {
    kind, enemies, turn: 0, energy: 3, maxEnergy: 3, block: 0, str: 0, weak: 0, vuln: 0,
    drawPile: rng.shuffle(S.deck.slice()), hand: [], discard: [], exhaust: [],
    selected: null, busy: false, firstAttack: true, burnAura: 0,
  };
  if (hasRelic('brass_lantern')) S.combat.block += 6;
  if (hasRelic('iron_censer')) S.combat.str += 1;
  enemies.forEach(rollIntent);
  S.screen = 'combat';
  S.msg = kind === 'boss' ? 'The Keeper of Embers rises from the pyre. End this.' :
    kind === 'elite' ? 'Something old and furious blocks the nave…' : 'The flooded dark stirs. Read their intents.';
  startTurn(true);
}
function rollIntent(e) {
  const d = ENEMIES[e.id];
  if (e.charging) { e.intent = { kind: 'attack', dmg: e.charging, label: 'UNLEASHED!' }; e.charging = 0; return; }
  const total = d.moves.reduce((a, m) => a + m.w, 0);
  let r = S.rng.next() * total;
  for (const m of d.moves) { r -= m.w; if (r <= 0) { e.intent = { ...m }; return; } }
  e.intent = { ...d.moves[0] };
}
function intentView(e) {
  const i = e.intent; if (!i) return { icon: 'eye', text: '…', tip: '' };
  const dmg = Math.max(0, Math.floor(((i.dmg || 0) + e.str) * (e.weak > 0 ? 0.75 : 1)));
  if (i.kind === 'attack') return { icon: 'sword', text: `${dmg}${i.hits > 1 ? `×${i.hits}` : ''}`, tip: `${i.label}: intends to attack for ${dmg}${i.hits > 1 ? `, ${i.hits} times` : ''}.` };
  if (i.kind === 'charge') return { icon: 'flame', text: `${i.dmg}!`, tip: `${i.label}: charging a ${i.dmg}-damage blow next turn. Kill or block!` };
  if (i.kind === 'block') return { icon: 'shield', text: `${i.amt}`, tip: `${i.label}: intends to gain ${i.amt} Block.` };
  if (i.kind === 'buff') return { icon: 'spark', text: `+${i.str} STR`, tip: `${i.label}: intends to gain ${i.str} Strength.` };
  return { icon: 'eye', text: i.weak ? `${i.weak} Weak` : `${i.vuln} Vuln`, tip: `${i.label}: intends to hex you.` };
}
function drawCards(n) {
  const c = S.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) { c.drawPile = S.rng.shuffle(c.discard); c.discard = []; }
    if (!c.drawPile.length || c.hand.length >= 10) return;
    c.hand.push(c.drawPile.pop());
  }
}
function startTurn(first = false) {
  const c = S.combat;
  c.turn++;
  c.block = first ? c.block : 0;
  c.energy = c.maxEnergy + (first && hasRelic('cracked_bell') ? 1 : 0);
  c.selected = null; c.busy = false;
  drawCards(5 + (first && hasRelic('pilgrim_boots') ? 1 : 0));
  if (!first) { S.banner = `Turn ${c.turn}`; setTimeout(() => { S.banner = ''; render(); }, 1150); }
}
const aliveEnemies = () => S.combat.enemies.filter((e) => e.hp > 0);
function floatText(targetId, text, cls = '') {
  const id = uid++;
  S.floats.push({ id, targetId, text, cls, dx: (Math.random() * 56 - 28) | 0 });
  setTimeout(() => { S.floats = S.floats.filter((f) => f.id !== id); render(); }, 1180);
}
function damageEnemy(e, raw, ignoreBlock = false) {
  let dmg = raw;
  if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  let dealt = dmg;
  if (!ignoreBlock && e.block > 0) { const absorbed = Math.min(e.block, dmg); e.block -= absorbed; dealt = dmg - absorbed; }
  e.hp -= dealt;
  floatText('e' + e.uid, dealt > 0 ? `-${dealt}` : 'Blocked', dealt > 0 ? '' : 'blockn');
  S.shakeId = 'e' + e.uid; S.flashId = 'e' + e.uid;
  if (e.hp <= 0) S.stats.kills++;
  return dealt;
}
function damagePlayer(raw) {
  const c = S.combat;
  let dmg = c.vuln > 0 ? Math.floor(raw * 1.5) : raw;
  const absorbed = Math.min(c.block, dmg);
  c.block -= absorbed; dmg -= absorbed;
  S.hp -= dmg;
  floatText('player', dmg > 0 ? `-${dmg}` : 'Blocked', dmg > 0 ? 'hurt' : 'blockn');
  if (dmg > 0) { S.shakeId = 'player'; sfx.hurt(); } else sfx.block();
}
function playCard(cardUid, targetUid = null) {
  const c = S.combat;
  if (!c || c.busy) return;
  const idx = c.hand.findIndex((x) => x.uid === cardUid);
  if (idx < 0) return;
  const card = c.hand[idx], d = cardDef(card);
  if (d.cost > c.energy) { S.msg = 'Not enough energy.'; render(); return; }
  const targets = d.aoe ? aliveEnemies() : needsTarget(card) ? aliveEnemies().filter((e) => e.uid === targetUid) : [];
  if (needsTarget(card) && !targets.length) { c.selected = cardUid; S.msg = `Choose a target for ${d.name}.`; render(); return; }
  c.energy -= d.cost;
  c.hand.splice(idx, 1);
  c.selected = null;
  S.stats.cardsPlayed++;
  sfx.card();
  if (d.selfDmg) { S.hp -= d.selfDmg; floatText('player', `-${d.selfDmg}`, 'hurt'); }
  if (d.block) { c.block += d.block; floatText('player', `+${d.block} Block`, 'blockn'); sfx.block(); }
  if (d.str) { c.str += d.str; floatText('player', `+${d.str} STR`, 'heal'); }
  if (d.burnAllPerTurn) c.burnAura += d.burnAllPerTurn;
  if (d.heal) { const h = Math.min(d.heal, S.maxHp - S.hp); S.hp += h; floatText('player', `+${h} HP`, 'heal'); }
  if (d.energy) c.energy += d.energy;
  for (const e of targets) {
    if (d.dmgFromBlock) damageEnemy(e, c.block + (d.dmgBonus || 0));
    if (d.dmg) for (let h = 0; h < (d.hits || 1); h++) if (e.hp > 0) damageEnemy(e, Math.max(0, Math.floor((d.dmg + c.str) * (c.weak > 0 ? 0.75 : 1))));
    if (d.burn) { e.burn += d.burn; floatText('e' + e.uid, `Burn ${e.burn}`, 'hurt'); sfx.burn(); }
    if (d.vuln) e.vuln += d.vuln;
    if (d.weak) e.weak += d.weak;
    if (d.type === 'Attack' && c.firstAttack && hasRelic('ember_charm')) e.burn += 3;
  }
  if (d.type === 'Attack') { c.firstAttack = false; if (targets.length) sfx.hit(); }
  if (d.draw) drawCards(d.draw);
  (d.exhaust ? c.exhaust : c.discard).push(card);
  if (S.hp <= 0) return gameOver();
  if (!aliveEnemies().length) return winCombat();
  render();
}
function endTurn() {
  const c = S.combat;
  if (!c || c.busy) return;
  c.busy = true; c.selected = null;
  sfx.turn();
  if (c.burnAura) for (const e of aliveEnemies()) e.burn += c.burnAura;
  c.discard.push(...c.hand); c.hand = [];
  render();
  let delay = 350;
  for (const e of aliveEnemies()) {
    if (e.burn > 0) {
      setTimeout(() => { if (e.hp > 0) { e.hp -= e.burn; floatText('e' + e.uid, `-${e.burn} Burn`, 'hurt'); sfx.burn(); if (e.hp <= 0) S.stats.kills++; render(); } }, delay);
      delay += 420;
    }
  }
  setTimeout(() => {
    if (!aliveEnemies().length) return winCombat();
    let d2 = 0;
    for (const e of aliveEnemies()) {
      setTimeout(() => enemyAct(e), d2); d2 += 620;
    }
    setTimeout(() => {
      if (S.hp <= 0) return gameOver();
      if (!aliveEnemies().length) return winCombat();
      for (const e of S.combat.enemies) { e.vuln = Math.max(0, e.vuln - 1); e.weak = Math.max(0, e.weak - 1); e.block = 0; if (e.hp > 0) rollIntent(e); }
      c.vuln = Math.max(0, c.vuln - 1); c.weak = Math.max(0, c.weak - 1);
      startTurn();
      S.msg = 'Your move. Their intents are shown above them.';
      render();
    }, d2 + 250);
  }, delay);
}
function enemyAct(e) {
  if (e.hp <= 0 || S.hp <= 0) return;
  const i = e.intent, c = S.combat;
  if (i.kind === 'attack') {
    const dmg = Math.max(0, Math.floor(((i.dmg || 0) + e.str) * (e.weak > 0 ? 0.75 : 1)));
    for (let h = 0; h < (i.hits || 1); h++) damagePlayer(dmg);
    sfx.hit();
  } else if (i.kind === 'charge') { e.charging = i.dmg; floatText('e' + e.uid, 'CHARGING!', 'hurt'); }
  else if (i.kind === 'block') { e.block += i.amt; floatText('e' + e.uid, `+${i.amt} Block`, 'blockn'); }
  else if (i.kind === 'buff') { e.str += i.str; floatText('e' + e.uid, `+${i.str} STR`, 'heal'); }
  else if (i.kind === 'debuff') {
    if (i.weak) c.weak += i.weak;
    if (i.vuln) c.vuln += i.vuln;
    floatText('player', i.weak ? 'Weakened!' : 'Vulnerable!', 'hurt');
  }
  render();
}
function winCombat() {
  const kind = S.combat.kind;
  S.combat = null;
  if (hasRelic('saint_bone')) S.hp = Math.min(S.maxHp, S.hp + 4);
  if (kind === 'boss') { S.screen = 'victory'; sfx.win(); saveBest(true); render(); return; }
  if (kind === 'elite') S.stats.elites++;
  const gold = gainGold(kind === 'elite' ? S.rng.int(38, 55) : S.rng.int(14, 26));
  sfx.gold();
  const relicId = kind === 'elite' ? S.rng.pick(unownedRelics()) : null;
  const relic = relicId ? gainRelic(relicId) : null;
  S.reward = { gold, relic, cards: [0, 1, 2].map(() => mkCard(randomCardId(kind === 'elite' ? 0.15 : 0))) };
  S.screen = 'reward';
  render();
}
function gameOver() {
  S.screen = 'gameover'; sfx.lose(); saveBest(false); render();
}
function saveBest(won) {
  try {
    const prev = JSON.parse(localStorage.getItem('emberfall-best') || '{}');
    const best = { floor: Math.max(prev.floor || 0, S.floor), wins: (prev.wins || 0) + (won ? 1 : 0), runs: (prev.runs || 0) + 1 };
    localStorage.setItem('emberfall-best', JSON.stringify(best));
  } catch { /* private mode */ }
}
function readBest() {
  try { return JSON.parse(localStorage.getItem('emberfall-best') || 'null'); } catch { return null; }
}

// ---------------- map nodes: rest, shop, event, treasure ----------------
function enterNode(id) {
  const node = nodeById(id);
  if (!availableNodes().some((n) => n.id === id)) return;
  S.at = id; S.visited.add(id); S.floor = node.floor + 1;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') return startCombat(node.type);
  if (node.type === 'rest') { S.screen = 'rest'; S.msg = ''; return render(); }
  if (node.type === 'treasure') {
    const relic = gainRelic(S.rng.pick(unownedRelics()));
    const gold = gainGold(S.rng.int(30, 60));
    S.reward = { gold, relic, cards: [], treasure: true };
    S.screen = 'reward'; sfx.gold(); return render();
  }
  if (node.type === 'shop') {
    S.shop = {
      cards: [0, 1, 2].map(() => ({ card: mkCard(randomCardId(0.1)), price: S.rng.int(45, 85), sold: false })),
      relic: (() => { const id = S.rng.pick(unownedRelics()); return id ? { id, price: 150, sold: false } : null; })(),
      removePrice: 75, removed: false,
    };
    S.screen = 'shop'; return render();
  }
  S.event = S.rng.pick(EVENTS);
  S.screen = 'event'; render();
}
function toMap(msg = '') { S.screen = 'map'; S.msg = msg; S.overlay = null; render(); }
function applyEventChoice(choice) {
  if (choice.kind === 'buyRelic' || choice.kind === 'buyRare') {
    if (S.gold < choice.cost) { S.msg = 'Not enough gold.'; return render(); }
    S.gold -= choice.cost;
    if (choice.kind === 'buyRelic') { const r = gainRelic(S.rng.pick(unownedRelics())); toMap(r ? `The dark accepts. You gained ${r.name}.` : 'The slot clicks, empty.'); }
    else { const c = mkCard(randomCardId(1)); S.deck.push(c); toMap(`You bought ${cardDef(c).name}.`); }
    return;
  }
  if (choice.kind === 'remove') { S.overlay = { kind: 'pickRemove', after: 'map' }; return render(); }
  if (choice.kind === 'heal') { S.hp = Math.min(S.maxHp, S.hp + choice.amt); return toMap(`Warmth returns. Healed ${choice.amt} HP.`); }
  if (choice.kind === 'gold') { gainGold(choice.amt); sfx.gold(); return toMap(`You pocket ${choice.amt} gold.`); }
  if (choice.kind === 'bloodGold') { S.hp -= 8; gainGold(80); if (S.hp <= 0) return gameOver(); return toMap('A fair, red bargain. +80 gold.'); }
  if (choice.kind === 'upgradeRandom') {
    const pool = S.deck.filter((c) => !c.upgraded);
    if (pool.length) { const c = S.rng.pick(pool); c.upgraded = true; return toMap(`${cardDef(c).name} kindles brighter.`); }
    return toMap('Every card already burns bright.');
  }
  toMap('You walk on, lantern high.');
}

// ---------------- shared rendering ----------------
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
function topbar() {
  return `<div class="topbar">
    <div class="logo">${icon('flame')} Emberfall Reliquary</div>
    <div class="stat hp-stat">${icon('heart')} ${Math.max(0, S.hp)}/${S.maxHp}</div>
    <div class="stat gold-stat">${icon('spark')} ${S.gold} gold</div>
    <div class="stat floor-stat">${icon('eye')} Floor ${Math.max(1, S.floor)}/${FLOORS}</div>
    <div class="stat deck-stat">${icon('chain')} Deck ${S.deck.length}</div>
    <div class="spacer"></div>
    <button class="iconbtn" data-act="deck">Deck (D)</button>
    <button class="iconbtn" data-act="mapview">Map (M)</button>
    <button class="iconbtn" data-act="mute">${muted ? 'Sound off' : 'Sound on'}</button>
  </div>
  <div class="relicbar"><span class="lbl">Relics</span>
    ${S.relics.map((id) => `<div class="relic" data-tip="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${icon(RELICS[id].icon)}</div>`).join('')}
    <span style="color:#8b96c4;font-size:13.5px;font-style:italic">${S.relics.map((id) => RELICS[id].name).join(' · ')}</span>
  </div>`;
}
function cardHtml(card, cls = '', extra = '') {
  const d = cardDef(card);
  return `<div class="card r-${d.rarity} t-${d.type} ${cls}" ${extra}>
    <div class="cost">${d.cost}</div><div class="gem"></div>
    <div class="art">${icon(d.icon)}</div>
    <div class="cname">${esc(d.name)}</div>
    <div class="ctype">${d.type} · ${d.rarity}</div>
    <div class="ctext">${cardText(card)}</div>
  </div>`;
}
function statusChips(o) {
  const chips = [];
  if (o.burn > 0) chips.push(`<span class="chip burn">${icon('flame')} Burn ${o.burn}</span>`);
  if (o.vuln > 0) chips.push(`<span class="chip vuln">Vulnerable ${o.vuln}</span>`);
  if (o.weak > 0) chips.push(`<span class="chip weak">Weak ${o.weak}</span>`);
  if (o.str > 0) chips.push(`<span class="chip str">${icon('sword')} Strength ${o.str}</span>`);
  return chips.join('');
}
function floatsFor(targetId) {
  return S.floats.filter((f) => f.targetId === targetId)
    .map((f) => `<div class="floatnum ${f.cls}" style="left:calc(50% + ${f.dx}px);top:26%">${esc(f.text)}</div>`).join('');
}
function overlayHtml() {
  if (!S.overlay) return '';
  const o = S.overlay;
  let title = 'Your Deck', cards = S.deck, act = '';
  if (o.kind === 'draw') { title = 'Draw Pile'; cards = S.combat.drawPile; }
  if (o.kind === 'discard') { title = 'Discard Pile'; cards = S.combat.discard; }
  if (o.kind === 'pickRemove') { title = 'Choose a card to remove'; act = 'remove-card'; }
  if (o.kind === 'pickUpgrade') { title = 'Choose a card to upgrade'; act = 'upgrade-card'; cards = S.deck.filter((c) => !c.upgraded); }
  if (o.kind === 'map') return `<div class="overlay">${mapHtml(true)}<button class="ghostbtn" data-act="close-overlay">Close (Esc)</button></div>`;
  return `<div class="overlay"><h2>${title} (${cards.length})</h2>
    <div class="deckgrid">${cards.map((c) => cardHtml(c, 'mini', act ? `data-act="${act}" data-uid="${c.uid}" style="cursor:pointer"` : '')).join('') || '<p class="sub">Empty.</p>'}</div>
    <button class="ghostbtn" style="margin-top:20px" data-act="close-overlay">Close (Esc)</button></div>`;
}

// ---------------- screens ----------------
function titleHtml() {
  const best = readBest();
  return `<div class="screen title-screen">
    ${heroSvg}
    <h1 class="game-title">Emberfall<br>Reliquary</h1>
    <p class="tagline">A roguelike deckbuilder. Carry your lantern down the drowned cathedral,
    build a deck of ember-lit relics, read every enemy's intent — and face the Keeper of Embers.</p>
    <button class="bigbtn" data-act="start">Begin the Descent</button>
    ${best ? `<div class="best-line">Best floor ${best.floor}/${FLOORS} · Victories ${best.wins} · Runs ${best.runs}</div>` : ''}
    <p class="controls-hint"><b>Click</b> a card to play it · <b>1–9</b> play from hand · <b>E</b> end turn ·
    <b>D</b> deck · <b>M</b> map · <b>Esc</b> cancel &nbsp;|&nbsp; Seed ${S.seed} — add <b>?seed=7</b> to replay a run</p>
  </div>`;
}
function mapHtml(overlayMode = false) {
  const avail = new Set(availableNodes().map((n) => n.id));
  const y = (f) => 92 - (84 * f) / (FLOORS - 1);
  let paths = '';
  for (const n of S.map) for (const to of n.next) {
    const m = nodeById(to);
    const walked = S.visited.has(n.id) && S.visited.has(m.id);
    const open = S.at === n.id && avail.has(m.id);
    paths += `<line x1="${n.x}%" y1="${y(n.floor)}%" x2="${m.x}%" y2="${y(m.floor)}%"
      stroke="${walked ? '#7dd95e' : open ? '#ffb84d' : 'rgba(150,165,225,.4)'}" stroke-width="${walked || open ? 3.5 : 2}"
      ${walked || open ? '' : 'stroke-dasharray="5 6"'} />`;
  }
  const nodes = S.map.map((n) => {
    const cls = ['mapnode', n.type, S.visited.has(n.id) ? 'done' : '', S.at === n.id ? 'current' : '', avail.has(n.id) && !overlayMode ? 'avail' : ''].join(' ');
    return `<div class="${cls}" style="left:${n.x}%;top:${y(n.floor)}%" ${avail.has(n.id) && !overlayMode ? `data-act="node" data-id="${n.id}"` : ''}
      title="${NODE_LABEL[n.type]} — floor ${n.floor + 1}">${icon(NODE_ICON[n.type])}<span class="nlbl">${NODE_LABEL[n.type]}</span></div>`;
  }).join('');
  return `<div class="map-title"><h2>The Drowned Nave</h2>
    <p>${S.msg || 'Choose your next room. The Keeper waits at the top — every path ends there.'}</p></div>
    <div class="mapwrap"><svg class="paths">${paths}</svg>${nodes}</div>
    <div class="legend">
      <span>${icon('sword')} Battle</span><span>${icon('skull')} Elite — relic reward</span>
      <span>${icon('flame')} Rest — heal or upgrade</span><span>${icon('flask')} Merchant</span>
      <span>${icon('eye')} Mystery</span><span>${icon('bell')} Treasure</span><span>${icon('skull')} Boss</span>
    </div>`;
}
function combatHtml() {
  const c = S.combat;
  const hand = c.hand.map((card, i) => {
    const d = cardDef(card);
    const mid = (c.hand.length - 1) / 2, rot = (i - mid) * 4.2, lift = Math.abs(i - mid) * 7;
    const cls = `${d.cost > c.energy ? 'unaffordable' : ''} ${c.selected === card.uid ? 'selected' : ''}`;
    const html = cardHtml(card, cls, `data-act="card" data-uid="${card.uid}" style="transform:rotate(${rot}deg) translateY(${lift}px);z-index:${i + 1}"`);
    return html.slice(0, -6) + `<span class="key">${i + 1}</span></div>`;
  }).join('');
  const enemies = c.enemies.map((e) => {
    const d = ENEMIES[e.id], iv = intentView(e);
    const targetable = c.selected && e.hp > 0;
    return `<div class="fighter enemy ${d.boss ? 'bossfighter' : ''} ${targetable ? 'targetable' : ''} ${S.shakeId === 'e' + e.uid ? 'shake' : ''}"
        ${e.hp > 0 ? `data-act="enemy" data-uid="${e.uid}"` : 'style="opacity:.25;filter:grayscale(1)"'}>
      ${e.hp > 0 ? `<div class="intent" data-tip="${esc(iv.tip)}">${icon(iv.icon)} ${iv.text}<small>${esc(e.intent.label)}</small></div>` : ''}
      <div class="${S.flashId === 'e' + e.uid ? 'flash' : ''}">${creature(d.shape, d.hue)}</div>
      ${floatsFor('e' + e.uid)}
      <div class="name">${esc(e.name)}</div>
      <div class="hpbar">${e.block > 0 ? `<div class="blockbadge">${e.block}</div>` : ''}
        <div class="fill" style="width:${Math.max(0, (100 * e.hp) / e.maxHp)}%"></div>
        <div class="hptext">${Math.max(0, e.hp)} / ${e.maxHp}</div></div>
      <div class="statusrow">${statusChips(e)}</div>
    </div>`;
  }).join('');
  const orbs = Array.from({ length: Math.max(c.maxEnergy, c.energy) }, (_, i) =>
    `<div class="orb ${i < c.energy ? '' : 'spent'}"></div>`).join('');
  return `${topbar()}
  <div class="msgline">${esc(S.msg)}</div>
  <div class="stage">
    <div class="fighter player-side ${S.shakeId === 'player' ? 'shake' : ''}">
      ${heroSvg}${floatsFor('player')}
      <div class="name">The Lantern-Bearer</div>
      <div class="hpbar player">${c.block > 0 ? `<div class="blockbadge">${c.block}</div>` : ''}
        <div class="fill" style="width:${Math.max(0, (100 * S.hp) / S.maxHp)}%"></div>
        <div class="hptext">${Math.max(0, S.hp)} / ${S.maxHp} HP</div></div>
      <div class="statusrow">${statusChips(c)}${c.burnAura ? `<span class="chip burn">${icon('flame')} Everburning ${c.burnAura}</span>` : ''}</div>
    </div>
    <div class="enemy-side">${enemies}</div>
    ${S.banner ? `<div class="turnbanner">${esc(S.banner)}</div>` : ''}
  </div>
  <div class="handzone">
    <div class="pile draw" data-act="drawpile">${icon('chain')}<span class="n">${c.drawPile.length}</span><span class="lbl">Draw pile</span></div>
    <div class="energywrap"><div class="orbs">${orbs}</div><div class="enum">${c.energy} / ${c.maxEnergy}</div><div class="elbl">Energy</div></div>
    <div class="hand">${hand}</div>
    <button class="endturn" data-act="endturn" ${c.busy ? 'disabled' : ''}>End Turn ▸</button>
    <div class="pile discard" data-act="discardpile">${icon('wave')}<span class="n">${c.discard.length}</span><span class="lbl">Discard</span></div>
    <div class="hintline"><b>1–9</b> play · <b>E</b> end turn · <b>Esc</b> cancel</div>
  </div>`;
}
function rewardHtml() {
  const r = S.reward;
  return `${topbar()}<div class="screen panel-screen" style="position:relative;flex:1">
    <h2>${r.treasure ? 'Treasure!' : 'Victory!'}</h2>
    <p class="sub">You gain <b style="color:#ffd35c">${r.gold} gold</b>${r.relic ? ` and the relic <b style="color:#ffd35c">${esc(r.relic.name)}</b> — ${esc(r.relic.text)}` : ''}.
    ${r.cards.length ? 'Choose a card to add to your deck:' : ''}</p>
    ${r.cards.length ? `<div class="rewardrow">${r.cards.map((c) => cardHtml(c, 'big', `data-act="reward-card" data-uid="${c.uid}"`)).join('')}</div>
    <button class="ghostbtn" data-act="reward-skip">Skip — keep the deck lean</button>`
    : `<button class="bigbtn" data-act="to-map">Continue Down</button>`}
  </div>`;
}
function restHtml() {
  const heal = Math.floor(S.maxHp * 0.3);
  return `${topbar()}<div class="screen panel-screen" style="position:relative;flex:1">
    <div style="font-size:74px;color:#ff9d3c;filter:drop-shadow(0 0 26px rgba(255,150,40,.8))">${icon('flame')}</div>
    <h2>A Dry Alcove</h2>
    <p class="sub">A brazier still burns above the waterline. Rest by it, or use its heat to reforge a card.</p>
    <div class="choicecol">
      <button class="choice" data-act="rest-heal"><div class="ct">${icon('heart')} Rest — heal ${heal} HP</div>
        <div class="cs">Currently ${S.hp}/${S.maxHp} HP.</div></button>
      <button class="choice" data-act="rest-upgrade"><div class="ct">${icon('spark')} Reforge — upgrade a card</div>
        <div class="cs">Upgraded cards hit harder, block more, and cost the same.</div></button>
    </div></div>`;
}
function shopHtml() {
  const sh = S.shop;
  return `${topbar()}<div class="screen panel-screen" style="position:relative;flex:1">
    <h2>The Sunken Merchant</h2>
    <p class="sub">“Lantern oil, relics, second chances — all priced fair, all slightly damp.” You have <b style="color:#ffd35c">${S.gold} gold</b>.</p>
    <div class="shoprow">
      ${sh.cards.map((it, i) => `<div class="shopitem">${cardHtml(it.card, 'big')}
        <button class="pricebtn" data-act="buy-card" data-i="${i}" ${it.sold || S.gold < it.price ? 'disabled' : ''}>${it.sold ? 'Sold' : `${it.price} gold`}</button></div>`).join('')}
      ${sh.relic ? `<div class="shopitem"><div class="card big r-rare"><div class="art" style="font-size:68px">${icon(RELICS[sh.relic.id].icon)}</div>
        <div class="cname">${esc(RELICS[sh.relic.id].name)}</div><div class="ctype">Relic</div>
        <div class="ctext">${esc(RELICS[sh.relic.id].text)}</div></div>
        <button class="pricebtn" data-act="buy-relic" ${sh.relic.sold || S.gold < sh.relic.price ? 'disabled' : ''}>${sh.relic.sold ? 'Sold' : `${sh.relic.price} gold`}</button></div>` : ''}
    </div>
    <div style="display:flex;gap:16px">
      <button class="ghostbtn" data-act="buy-remove" ${sh.removed || S.gold < sh.removePrice ? 'disabled' : ''}>Remove a card — ${sh.removePrice} gold</button>
      <button class="bigbtn" data-act="to-map">Leave Shop</button>
    </div></div>`;
}
function eventHtml() {
  const ev = S.event;
  return `${topbar()}<div class="screen panel-screen" style="position:relative;flex:1">
    <div style="font-size:64px;color:#9fd8e8;filter:drop-shadow(0 0 22px rgba(90,200,230,.7))">${icon('eye')}</div>
    <h2>${esc(ev.title)}</h2><p class="sub">${esc(ev.body)}</p>
    ${S.msg ? `<p style="color:#ff9db0;font-weight:700">${esc(S.msg)}</p>` : ''}
    <div class="choicecol">${ev.choices.map((ch, i) =>
      `<button class="choice" data-act="event-choice" data-i="${i}"><div class="ct">${esc(ch.label)}</div><div class="cs">${esc(ch.sub)}</div></button>`).join('')}
    </div></div>`;
}
function endHtml(won) {
  const best = readBest();
  return `<div class="screen title-screen">
    <div style="font-size:84px;color:${won ? '#ffd35c' : '#8b96c4'};filter:drop-shadow(0 0 30px rgba(255,180,70,.7))">${icon(won ? 'flame' : 'skull')}</div>
    <h1 class="game-title" style="font-size:52px">${won ? 'The Light Endures' : 'The Light Goes Out'}</h1>
    <p class="tagline">${won ? 'The Keeper crumbles to ash and ember. Dawn, for the first time in a century, reaches the flooded nave.'
      : `Your lantern sinks beneath black water on floor ${S.floor}. The cathedral keeps your deck — for now.`}</p>
    <div class="statsgrid">
      <span><b>${S.floor}/${FLOORS}</b>Floor reached</span>
      <span><b>${S.stats.kills}</b>Enemies slain</span>
      <span><b>${S.deck.length}</b>Cards in deck</span>
      <span><b>${S.relics.length}</b>Relics held</span>
      <span><b>${S.stats.goldEarned}</b>Gold earned</span>
    </div>
    ${best ? `<div class="best-line">Best floor ${best.floor}/${FLOORS} · Victories ${best.wins} · Runs ${best.runs}</div>` : ''}
    <button class="bigbtn" data-act="newrun">New Run — New Seed</button>
    <button class="ghostbtn" data-act="retry">Retry Seed ${S.seed}</button>
  </div>`;
}
function render() {
  const hadFx = S.shakeId || S.flashId;
  if (hadFx) setTimeout(() => { S.shakeId = S.flashId = null; }, 420);
  let html;
  switch (S.screen) {
    case 'title': html = titleHtml(); break;
    case 'map': html = `<div class="screen">${topbar()}${mapHtml()}</div>`; break;
    case 'combat': html = `<div class="screen">${combatHtml()}</div>`; break;
    case 'reward': html = `<div class="screen">${rewardHtml()}</div>`; break;
    case 'rest': html = `<div class="screen">${restHtml()}</div>`; break;
    case 'shop': html = `<div class="screen">${shopHtml()}</div>`; break;
    case 'event': html = `<div class="screen">${eventHtml()}</div>`; break;
    case 'victory': html = endHtml(true); break;
    case 'gameover': html = endHtml(false); break;
    default: html = titleHtml();
  }
  app.innerHTML = html + overlayHtml();
}

// ---------------- input ----------------
app.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act, uidN = parseInt(el.dataset.uid || '0', 10);
  if (act === 'start') { S.screen = 'map'; S.msg = 'Choose your first room, lantern-bearer.'; render(); }
  else if (act === 'newrun') { newRun(Math.floor(Math.random() * 900000) + 1000); S.screen = 'map'; render(); }
  else if (act === 'retry') { const seed = S.seed; newRun(seed); S.screen = 'map'; render(); }
  else if (act === 'node') enterNode(el.dataset.id);
  else if (act === 'to-map') toMap();
  else if (act === 'mute') { toggleMute(); render(); }
  else if (act === 'deck') { S.overlay = { kind: 'deck' }; render(); }
  else if (act === 'mapview') { S.overlay = { kind: 'map' }; render(); }
  else if (act === 'drawpile') { S.overlay = { kind: 'draw' }; render(); }
  else if (act === 'discardpile') { S.overlay = { kind: 'discard' }; render(); }
  else if (act === 'close-overlay') { S.overlay = null; render(); }
  else if (act === 'card') {
    const card = S.combat.hand.find((x) => x.uid === uidN);
    if (!card) return;
    if (S.combat.selected === uidN) { S.combat.selected = null; render(); return; }
    if (needsTarget(card) && aliveEnemies().length > 1) {
      if (cardDef(card).cost > S.combat.energy) { S.msg = 'Not enough energy.'; render(); return; }
      S.combat.selected = uidN; S.msg = `Choose a target for ${cardDef(card).name} — click a glowing enemy.`; sfx.card(); render();
    } else playCard(uidN, aliveEnemies()[0]?.uid);
  }
  else if (act === 'enemy') { if (S.combat?.selected) playCard(S.combat.selected, uidN); }
  else if (act === 'endturn') endTurn();
  else if (act === 'reward-card') {
    const card = S.reward.cards.find((x) => x.uid === uidN);
    if (card) { S.deck.push(card); sfx.relic(); toMap(`${cardDef(card).name} joins your deck (${S.deck.length} cards). Choose the next room.`); }
  }
  else if (act === 'reward-skip') toMap('You leave the card in the silt. Choose the next room.');
  else if (act === 'rest-heal') { const h = Math.floor(S.maxHp * 0.3); S.hp = Math.min(S.maxHp, S.hp + h); sfx.relic(); toMap(`You rest by the brazier and heal ${h} HP.`); }
  else if (act === 'rest-upgrade') { S.overlay = { kind: 'pickUpgrade', after: 'map' }; render(); }
  else if (act === 'upgrade-card') {
    const card = S.deck.find((x) => x.uid === uidN);
    if (card) card.upgraded = true;
    S.overlay = null; sfx.relic(); toMap(card ? `${cardDef(card).name} reforged in emberlight.` : '');
  }
  else if (act === 'remove-card') {
    const i = S.deck.findIndex((x) => x.uid === uidN);
    const name = i >= 0 ? cardDef(S.deck[i]).name : '';
    if (i >= 0) S.deck.splice(i, 1);
    S.overlay = null;
    if (S.screen === 'shop') { S.msg = ''; render(); } else toMap(`${name} is left behind in the dark.`);
  }
  else if (act === 'buy-card') {
    const it = S.shop.cards[parseInt(el.dataset.i, 10)];
    if (it && !it.sold && S.gold >= it.price) { S.gold -= it.price; it.sold = true; S.deck.push(it.card); sfx.gold(); render(); }
  }
  else if (act === 'buy-relic') {
    const it = S.shop.relic;
    if (it && !it.sold && S.gold >= it.price) { S.gold -= it.price; it.sold = true; gainRelic(it.id); render(); }
  }
  else if (act === 'buy-remove') {
    if (!S.shop.removed && S.gold >= S.shop.removePrice) { S.gold -= S.shop.removePrice; S.shop.removed = true; S.overlay = { kind: 'pickRemove', after: 'shop' }; render(); }
  }
  else if (act === 'event-choice') { S.msg = ''; applyEventChoice(S.event.choices[parseInt(el.dataset.i, 10)]); }
});
app.addEventListener('contextmenu', (ev) => {
  if (S.combat?.selected) { ev.preventDefault(); S.combat.selected = null; render(); }
});
document.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'escape') {
    if (S.overlay) { S.overlay = null; render(); }
    else if (S.combat?.selected) { S.combat.selected = null; render(); }
    return;
  }
  if (S.overlay) return;
  if (k === 'd') { S.overlay = { kind: 'deck' }; render(); return; }
  if (k === 'm' && S.screen !== 'title') { S.overlay = { kind: 'map' }; render(); return; }
  if (S.screen === 'title' && (k === ' ' || k === 'enter')) { S.screen = 'map'; render(); return; }
  if (S.screen !== 'combat' || !S.combat || S.combat.busy) return;
  if (k === 'e' || k === ' ') { ev.preventDefault(); endTurn(); return; }
  const n = parseInt(k, 10);
  if (n >= 1 && n <= S.combat.hand.length) {
    const card = S.combat.hand[n - 1];
    if (needsTarget(card) && aliveEnemies().length > 1 && cardDef(card).cost <= S.combat.energy) {
      S.combat.selected = card.uid; S.msg = `Choose a target for ${cardDef(card).name}.`; render();
    } else playCard(card.uid, aliveEnemies()[0]?.uid);
  }
});

// ---------------- staged screenshot states (?shot=…) ----------------
function stageShot(name) {
  // A believable mid-run: floor 5, grown deck, three relics, some gold spent.
  S.floor = 5; S.hp = 54; S.maxHp = 84; S.gold = 137;
  S.relics = ['brass_lantern', 'ember_charm', 'pilgrim_boots', 'iron_censer'];
  S.deck = ['ember_strike','ember_strike','ember_strike','ward','ward','ward','kindle','twin_sparks',
    'pyre_blade','bastion','fan_flames','grave_wind','searing_brand','ember_heart','flurry','oil_flask']
    .map((id, i) => mkCard(id, i === 8 || i === 5));
  const path = [];
  let cur = S.map.find((n) => n.floor === 0);
  while (cur && cur.floor < 4) { path.push(cur); cur = nodeById(cur.next[0]); }
  path.forEach((n) => S.visited.add(n.id));
  S.at = path[path.length - 1].id;
  if (name === 'map') { S.screen = 'map'; S.msg = 'Floor 5 — the elite glows red, the merchant is near. Choose your next room.'; return; }
  if (name === 'reward') {
    S.reward = { gold: 24, relic: null, cards: [mkCard('cathedral_fall'), mkCard('aegis_dawn'), mkCard('phoenix_pyre')] };
    S.screen = 'reward'; return;
  }
  if (name === 'boss') {
    S.floor = 9; S.hp = 61;
    startCombat('boss');
    const c = S.combat, boss = c.enemies[0];
    boss.hp = 118; boss.burn = 6; boss.vuln = 2; boss.intent = { kind: 'charge', dmg: 32, label: 'Stoking the great pyre' };
    c.hand = [mkCard('judgment'), mkCard('bastion'), mkCard('pyre_blade', true), mkCard('grave_wind'), mkCard('ember_heart')];
    c.energy = 3; c.block = 9; c.str = 2; c.turn = 4;
    S.msg = 'The Keeper is stoking a 32-damage blow. Block, burn, or end it now.';
    floatText('e' + boss.uid, '-14', '');
    return;
  }
  // cover: mid-combat vs three enemies, intents up, statuses ticking, damage flying
  startCombat('battle');
  const c = S.combat;
  c.enemies = ['bell_wraith', 'reliquary_knight', 'candle_imp'].map((id) => {
    const d = ENEMIES[id];
    return { uid: uid++, id, name: d.name, hp: 0, maxHp: 0, block: 0, burn: 0, vuln: 0, weak: 0, str: 0, intent: null, charging: 0 };
  });
  const [wraith, knight, imp] = c.enemies;
  Object.assign(wraith, { hp: 27, maxHp: 40, burn: 5, vuln: 2, intent: { kind: 'attack', dmg: 11, label: 'Tolling strike' } });
  Object.assign(knight, { hp: 44, maxHp: 58, block: 12, str: 2, intent: { kind: 'attack', dmg: 13, label: 'Relic blade' } });
  Object.assign(imp, { hp: 19, maxHp: 22, weak: 1, intent: { kind: 'attack', dmg: 5, hits: 2, label: 'Wax darts' } });
  c.hand = [mkCard('pyre_blade', true), mkCard('bastion'), mkCard('fan_flames'), mkCard('searing_brand'), mkCard('grave_wind')];
  c.drawPile = S.deck.slice(0, 8); c.discard = S.deck.slice(8, 13);
  c.energy = 3; c.block = 11; c.str = 1; c.turn = 3;
  S.msg = 'Turn 3 — the Knight hits for 15, the Wraith for 11. Block 11 up, Burn ticking. Your move.';
  floatText('e' + wraith.uid, '-13', '');
}
newRun(seedFromUrl());
const shot = params.get('shot');
if (shot) stageShot(shot);
render();
