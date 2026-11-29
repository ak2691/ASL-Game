// Spell = element (an ASL letter, signed first) × shape (drawn with the index finger).
// A circle with a diagonal line (a null sign) is the counterspell. Rules: plans/reactions.md, plans/spell-redesign.md.

export const ELEMENTS: Record<string, { name: string; color: string }> = {
  F: { name: 'Fire', color: '#ff6a3d' },
  I: { name: 'Ice', color: '#8fd8ff' },
  W: { name: 'Water', color: '#3d8bff' },
  E: { name: 'Earth', color: '#b58a4c' },
  L: { name: 'Lightning', color: '#ffe14d' },
  A: { name: 'Angelic', color: '#6be38a' }, // guardian: heals and protects (signed A)
  U: { name: 'Unholy', color: '#a05cd6' }, // pacts paid in HP
}

/** The element a recognized letter charges, or null. */
export const elementOfSign = (letter: string): string | null => (ELEMENTS[letter] ? letter : null)

/** Counter cycle: each element beats the next. Used by counterspells. */
export const BEATS: Record<string, string> = { W: 'F', F: 'I', I: 'E', E: 'L', L: 'W', A: 'U', U: 'A' }
export const beats = (a: string, b: string) => BEATS[a] === b

/** The counterspell's shape: a circle with a diagonal line through it (the key stays 'circle'), with any element in the counter cycle. */
export const COUNTER = 'circle'

/** Shared attacks (same drawing for every element): light (a line) and heavy (an H). */
export const PUNCHES = ['line', 'h']
/** Each element's signature move: a unique, harder drawing. */
export const SIGNATURE: Record<string, string> = { F: 'flame', I: 'cage', L: 'zigzag7', E: 'battlements', W: 'spiral' }
/** Angelic: heals plus protection. Unholy: pacts. All signature-level drawings (no lines or Hs). */
export const ANGELIC_SHAPES = ['star', 'hourglass', 'aegis']
export const UNHOLY_SHAPES = ['scythe', 'veil', 'blade']

/** Name and color of a charge. */
export const chargeInfo = (el: string) => ELEMENTS[el] ?? { name: el, color: '#d9d9d9' }

export const shapesFor = (el: string) => (el === 'A' ? ANGELIC_SHAPES : el === 'U' ? UNHOLY_SHAPES : el in ELEMENTS ? [...PUNCHES, SIGNATURE[el]] : [])

/** Shapes held to the stricter signature threshold when recognized. */
export const STRICT_SHAPES = new Set([...Object.values(SIGNATURE), 'aegis', ...UNHOLY_SHAPES])

/** The shortest way to say a charge (the phone teammate card). */
export const shortCharge = (el: string) => el
/** A spell's shape in a word or two. */
export function shortShape(shape: string) {
  const SHORT: Record<string, string> = { line: 'Light', h: 'Heavy', circle: 'Counter', cage: 'Prison', zigzag7: 'Bolt', battlements: 'Quake', spiral: 'Wave' }
  return SHORT[shape] ?? FORMS[shape] ?? ''
}

export const FORMS: Record<string, string> = {
  line: 'Light attack',
  h: 'Heavy attack',
  star: 'Heal',
  hourglass: 'Regen',
  flame: 'Meteor',
  cage: 'Frozen Prison',
  zigzag7: 'Thunderbolt',
  battlements: 'Earthquake',
  spiral: 'Tidal Wave',
  circle: 'Counterspell',
  aegis: 'Aegis',
  scythe: 'Doom',
  veil: 'Shroud',
  blade: 'Execute',
}

export const isValidSpell = (el: unknown, shape: unknown): boolean => {
  if (typeof el !== 'string' || typeof shape !== 'string' || !(el in ELEMENTS)) return false
  if (shape === COUNTER) return el in BEATS
  return shapesFor(el).includes(shape)
}

const NAMES: Record<string, Record<string, string>> = {
  F: { line: 'Fire', h: 'Heavy Fire', flame: 'Meteor' },
  I: { line: 'Ice', h: 'Heavy Ice', cage: 'Frozen Prison' },
  W: { line: 'Water', h: 'Heavy Water', spiral: 'Tidal Wave' },
  E: { line: 'Earth', h: 'Heavy Earth', battlements: 'Earthquake' },
  L: { line: 'Lightning', h: 'Heavy Lightning', zigzag7: 'Thunderbolt' },
  A: { star: 'Heal', hourglass: 'Regenerate', aegis: 'Aegis' },
  U: { scythe: 'Doom', veil: 'Shroud', blade: 'Execute' },
}

export const spellName = (el: string, shape: string) =>
  shape === COUNTER ? `${ELEMENTS[el]?.name ?? el} Counterspell` : NAMES[el]?.[shape] ?? `${ELEMENTS[el]?.name ?? el} ${FORMS[shape] ?? shape}`
