// Inline SVG art: card/relic icons and creature silhouettes. No external assets.
const P = {
  flame: 'M50 4 C58 22 78 32 78 56 a28 28 0 1 1 -56 0 C22 34 40 26 42 10 c6 8 9 12 10 20 4-8 2-18-2-26z',
  shield: 'M50 4 L86 16 V46 C86 72 70 88 50 96 C30 88 14 72 14 46 V16 Z',
  sword: 'M84 2 L98 16 L46 68 L32 54 Z M24 46 L54 76 L44 86 L14 56 Z M28 70 L38 80 L20 98 L10 88 Z',
  spark: 'M52 2 L60 38 L96 46 L60 56 L52 98 L42 56 L4 46 L42 38 Z',
  bell: 'M50 8 a34 34 0 0 1 34 34 c0 22 6 30 12 36 H4 c6-6 12-14 12-36 a34 34 0 0 1 34-34z M38 86 a12 10 0 0 0 24 0z',
  eye: 'M4 50 C20 24 36 14 50 14 C64 14 80 24 96 50 C80 76 64 86 50 86 C36 86 20 76 4 50z M50 34 a16 16 0 1 0 0 32 a16 16 0 1 0 0-32z',
  flask: 'M42 6 h16 v10 l14 22 a26 26 0 1 1 -44 0 L42 16z M30 62 h40 a18 14 0 0 1 -40 0z',
  wave: 'M4 34 C20 18 34 18 50 34 C66 50 80 50 96 34 L96 52 C80 68 66 68 50 52 C34 36 20 36 4 52 Z M4 66 C20 50 34 50 50 66 C66 82 80 82 96 66 L96 84 C80 96 66 96 50 84 C34 70 20 70 4 84 Z',
  heart: 'M50 92 C20 66 8 48 8 32 a20 20 0 0 1 42-6 a20 20 0 0 1 42 6 c0 16-12 34-42 60z',
  chain: 'M38 14 a18 18 0 1 0 12 32 a18 18 0 1 0-12-32z M62 54 a18 18 0 1 0 12 32 a18 18 0 1 0-12-32z M44 40 L66 62 L56 72 L34 50z',
  skull: 'M50 6 a36 32 0 0 1 36 32 c0 16-8 24-14 28 v14 H28 V66 C22 62 14 54 14 38 a36 32 0 0 1 36-32z M34 44 a8 10 0 1 0 0 20 a8 10 0 1 0 0-20z M66 44 a8 10 0 1 0 0 20 a8 10 0 1 0 0-20z',
};
export const icon = (name, cls = 'ic') =>
  `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><path d="${P[name] || P.spark}" fill="currentColor"/></svg>`;

// Creature silhouettes: layered shapes tinted by the enemy's hue.
const SHAPES = {
  hood: '<path d="M100 18 C140 18 162 52 164 96 L176 196 L24 196 L36 96 C38 52 60 18 100 18z"/><ellipse cx="100" cy="78" rx="34" ry="40" class="dark"/><circle cx="86" cy="74" r="6" class="eye"/><circle cx="114" cy="74" r="6" class="eye"/><path d="M40 196 C60 160 140 160 160 196z" class="dark"/>',
  imp: '<path d="M100 44 C132 44 150 74 148 108 L162 196 L38 196 L52 108 C50 74 68 44 100 44z"/><path d="M100 6 C108 22 124 28 124 44 a24 24 0 1 1-48 0 C76 28 92 20 100 6z" class="flamep"/><circle cx="84" cy="96" r="7" class="eye"/><circle cx="116" cy="96" r="7" class="eye"/><path d="M78 126 Q100 142 122 126 L114 140 Q100 132 86 140z" class="dark"/>',
  hound: '<path d="M22 150 C22 104 58 76 104 78 L150 60 L182 84 L156 104 C168 130 166 164 156 196 L44 196 C30 182 22 168 22 150z"/><path d="M146 58 L132 22 L168 40z"/><circle cx="150" cy="84" r="6" class="eye"/><path d="M156 104 L184 96 L178 118 L154 118z" class="dark"/><path d="M50 196 L58 150 L76 196zM120 196 L128 152 L146 196z" class="dark"/>',
  wraith: '<path d="M100 10 C138 10 160 44 160 84 L172 196 L140 168 L118 196 L100 166 L82 196 L60 168 L28 196 L40 84 C40 44 62 10 100 10z"/><ellipse cx="100" cy="66" rx="30" ry="36" class="dark"/><circle cx="88" cy="62" r="5" class="eye"/><circle cx="112" cy="62" r="5" class="eye"/><path d="M62 118 a38 30 0 0 0 76 0 l6 16 H56z" class="bellp"/>',
  knight: '<path d="M100 8 C112 22 128 26 128 40 a28 20 0 0 1-56 0 C72 26 88 20 100 8z" class="flamep"/><path d="M58 196 L62 104 C62 66 78 44 100 44 C122 44 138 66 138 104 L142 196z"/><rect x="76" y="76" width="48" height="11" rx="5" class="dark"/><rect x="94" y="92" width="12" height="34" rx="5" class="dark"/><path d="M132 100 L182 78 L190 156 L142 186z" class="shieldp"/><circle cx="162" cy="128" r="13" class="flamep"/><path d="M62 108 L24 70 L34 58 L70 94z"/>',
  mother: '<path d="M100 22 C136 22 156 56 156 96 L170 196 L30 196 L44 96 C44 56 64 22 100 22z"/><ellipse cx="100" cy="72" rx="28" ry="34" class="dark"/><ellipse cx="100" cy="92" rx="10" ry="14" class="eye"/><circle cx="88" cy="60" r="4" class="eye"/><circle cx="112" cy="60" r="4" class="eye"/><path d="M44 130 C20 110 12 84 22 60 L40 78 C36 98 42 112 54 122zM156 130 C180 110 188 84 178 60 L160 78 C164 98 158 112 146 122z"/>',
  giant: '<path d="M100 30 C146 30 170 70 168 116 L180 196 L20 196 L32 116 C30 70 54 30 100 30z"/><circle cx="100" cy="66" r="26" class="dark"/><circle cx="90" cy="62" r="5" class="eye"/><circle cx="110" cy="62" r="5" class="eye"/><path d="M158 90 L196 150 L182 162 L148 112z"/><circle cx="188" cy="168" r="16" class="dark"/><path d="M40 140 Q100 118 160 140 L160 158 Q100 138 40 158z" class="dark"/>',
  keeper: '<path d="M100 26 C142 26 164 62 166 104 L180 196 L20 196 L34 104 C36 62 58 26 100 26z"/><path d="M100 0 C110 18 128 24 128 42 a28 28 0 1 1-56 0 C72 24 90 16 100 0z" class="flamep"/><ellipse cx="100" cy="92" rx="32" ry="38" class="dark"/><circle cx="87" cy="88" r="6" class="eye"/><circle cx="113" cy="88" r="6" class="eye"/><path d="M52 196 C60 150 140 150 148 196z" class="dark"/><circle cx="100" cy="152" r="18" class="flamep"/>',
};
export function creature(shape, hue, cls = 'creature') {
  return `<svg class="${cls}" viewBox="0 0 200 200" style="--hue:${hue}" aria-hidden="true">${SHAPES[shape] || SHAPES.hood}</svg>`;
}
// The lantern-bearer: hooded figure holding a glowing lantern.
export const heroSvg = `<svg class="creature hero" viewBox="0 0 200 200" aria-hidden="true">
  <path d="M96 16 C130 16 150 48 152 88 L164 196 L28 196 L40 88 C42 48 62 16 96 16z"/>
  <ellipse cx="96" cy="66" rx="28" ry="34" class="dark"/>
  <circle cx="86" cy="62" r="4.5" class="eye"/><circle cx="106" cy="62" r="4.5" class="eye"/>
  <path d="M140 96 L172 116" stroke="currentColor" stroke-width="9" stroke-linecap="round"/>
  <rect x="158" y="112" width="30" height="40" rx="6" class="lantern"/>
  <circle cx="173" cy="132" r="10" class="flamep"/>
  <path d="M44 196 C56 156 136 156 148 196z" class="dark"/></svg>`;
export const NODE_ICON = { battle: 'sword', elite: 'skull', rest: 'flame', shop: 'flask', event: 'eye', treasure: 'bell', boss: 'skull', start: 'spark' };
export const NODE_LABEL = { battle: 'Battle', elite: 'Elite', rest: 'Rest', shop: 'Merchant', event: 'Mystery', treasure: 'Treasure', boss: 'The Keeper', start: 'Descent' };
