// Headless checks for rules v2 (plans/spell-redesign.md): pips, marks, reactions, Rooted, Soaked, counters,
// Angelic and Unholy. Run from apps/web:
//   npx esbuild scripts/rules-v2-check.ts --bundle --platform=node --format=esm --log-level=warning --outfile=node_modules/.cache/rules-v2-check.mjs && node node_modules/.cache/rules-v2-check.mjs
import { Combat, V2 } from '../src/combat'

let failed = 0
const ok = (name: string, cond: boolean, detail = '') => {
  if (!cond) failed++
  console.log(`${cond ? 'pass' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`)
}

const fresh = () => new Combat()
/** Sign, draw and throw: returns the push result. The spell is in the air afterwards. */
function cast(c: Combat, side: string, el: string, shape: string, t: number) {
  c.sign(side, el, t)
  c.drawing(side, t)
  c.drew(side, shape, t + 150)
  return c.push(side, t + 160)
}
/** Let everything land and tick until `t`. */
const run = (c: Combat, from: number, to: number) => {
  for (let t = from; t <= to; t += 25) c.update(t)
}

// 1. Pips: three Fire lights, the fourth comes from an empty element.
{
  const c = fresh()
  let t = 0
  for (let k = 0; k < 3; k++) {
    cast(c, 'player', 'F', 'line', t)
    t += 300
  }
  ok('pips: three casts empty the element', Math.floor(c.pipsOf('player', 'F', t)) === 0, `pips ${c.pipsOf('player', 'F', t).toFixed(2)}`)
  ok('pips: empty means weak power', c.powerOf('player', 'F', t) === V2.emptyPower)
  ok('pips: refill one every 4 s', Math.floor(c.pipsOf('player', 'F', t + V2.refillMs)) === 1)
}

// 2-4. Lights mark; a light on a marked target does nothing; a heavy detonates.
{
  const c = fresh()
  cast(c, 'player', 'F', 'line', 0)
  run(c, 0, 600)
  ok('light marks an unmarked target', c.view(600).mark.enemy?.el === 'F')
  cast(c, 'player', 'I', 'line', 700)
  run(c, 700, 1300)
  ok('a light on a marked target leaves the mark', c.view(1300).mark.enemy?.el === 'F')
  const before = c.hp.enemy
  cast(c, 'player', 'E', 'h', 1400)
  run(c, 1400, 2400)
  const v = c.view(2400)
  ok('heavy Earth on Burning sets off Magma (mark used up)', v.mark.enemy === null && v.chain.enemy === 1, `chain ${v.chain.enemy}`)
  run(c, 2400, 6500)
  ok('Magma burns on', before - c.hp.enemy > V2.punch.E[1] + 10, `took ${before - c.hp.enemy}`)
}

// 5-6. Chain scaling and one extender per chain.
{
  const c = fresh()
  cast(c, 'player', 'W', 'line', 0) // Soaked
  run(c, 0, 500)
  cast(c, 'player', 'L', 'h', 600) // Storm (extender 1)
  run(c, 600, 1500)
  ok('Soaked + Lightning heavy = Storm, an extender', c.view(1500).chain.enemy === 1 && c.view(1500).static.enemy !== null)
  cast(c, 'player', 'I', 'line', 1600) // Chilled (thrown in a static gap? the enemy has static, not us)
  run(c, 1600, 2000)
  cast(c, 'player', 'W', 'h', 2100) // Freeze (second extender: no lock)
  run(c, 2100, 3000)
  const v = c.view(3000)
  ok('second reaction counts as chain 2', v.chain.enemy === 2)
  ok('no second extender window in one chain (no Freeze lock)', v.locked.enemy === 0)
}

// 7. Rooted: the foe's parry window against their spells doubles (no element lock).
{
  const c = fresh()
  cast(c, 'player', 'E', 'line', 0)
  run(c, 0, 600)
  ok('Rooted shows on the view', c.view(600).rooted.enemy === true)
  ok('Rooted: they can still switch elements', c.sign('enemy', 'F', 650) && c.sign('enemy', 'I', 700))
  cast(c, 'enemy', 'E', 'h', 800) // lands at 1660
  run(c, 800, 1530)
  ok('Rooted: a parry 130 ms early still lands (150 ms window)', c.parry('player', 1530) === 'reflected')
}

// 7b. Signatures cost 2 pips; Chilled refills pips at half speed.
{
  const c = fresh()
  cast(c, 'player', 'F', 'flame', 0)
  ok('signature costs 2 pips', Math.round(c.pipsOf('player', 'F', 160) * 100) === 100, `pips ${c.pipsOf('player', 'F', 160).toFixed(2)}`)
  const c2 = fresh()
  cast(c2, 'enemy', 'F', 'line', 0) // enemy spends a Fire pip at 160
  cast(c2, 'player', 'I', 'line', 0)
  run(c2, 0, 600) // Chilled from ~480
  const p0 = c2.pipsOf('enemy', 'F', 1000)
  const p1 = c2.pipsOf('enemy', 'F', 3000)
  ok('Chilled: pips refill at half speed', Math.abs((p1 - p0) - 2000 * V2.chilledRefill / V2.refillMs) < 0.01, `+${(p1 - p0).toFixed(3)}`)
}

// 8. Soaked: the next mark they'd leave washes away (once).
{
  const c = fresh()
  cast(c, 'enemy', 'W', 'line', 0)
  run(c, 0, 500)
  cast(c, 'player', 'F', 'line', 600)
  run(c, 600, 1100)
  ok('Soaked: your next mark washes away', c.view(1100).mark.enemy === null)
  cast(c, 'player', 'F', 'line', 1200)
  run(c, 1200, 1700)
  ok('Soaked: only once, the mark after that sticks', c.view(1700).mark.enemy?.el === 'F')
}

// 10-11. A landed counter silences and marks; no sign-and-push interrupt.
{
  const c = fresh()
  c.sign('enemy', 'F', 0)
  c.sign('player', 'W', 0)
  ok('no sign-and-push interrupt in v2', c.push('player', 100) === null)
  c.drawing('player', 100)
  c.drew('player', 'circle', 300)
  c.push('player', 310)
  run(c, 310, 800)
  const v = c.view(800)
  ok('counter lands: silenced and Soaked', v.silenced.enemy > 0 && v.mark.enemy?.el === 'W')
}

// 12-14. Unholy costs HP; Execute uses up a mark; Blessed fizzles a reaction; Shatter breaks Blessed.
{
  const c = fresh()
  cast(c, 'player', 'U', 'scythe', 0)
  ok('Doom costs 12 HP', c.hp.player === 350 - V2.hpCost.scythe, `hp ${c.hp.player}`)
  run(c, 0, 1100)
  ok('Doomed blocks healing', (() => { const h = c.hp.enemy; cast(c, 'enemy', 'A', 'star', 1200); run(c, 1200, 1500); return c.hp.enemy === h })())
  const c2 = fresh()
  cast(c2, 'player', 'F', 'line', 0)
  run(c2, 0, 500)
  const h = c2.hp.enemy
  cast(c2, 'player', 'U', 'blade', 600)
  run(c2, 600, 1700)
  ok('Execute on a marked target hits 50 and uses the mark', h - c2.hp.enemy >= V2.execute.marked && c2.view(1700).mark.enemy === null, `took ${h - c2.hp.enemy}`)
  const c3 = fresh()
  cast(c3, 'enemy', 'A', 'aegis', 0)
  cast(c3, 'player', 'F', 'line', 100)
  run(c3, 100, 600)
  cast(c3, 'player', 'E', 'h', 700)
  run(c3, 700, 1600)
  ok('Blessed fizzles the next reaction', c3.view(1600).chain.enemy === 0 && c3.view(1600).blessed.enemy === 0)
  const c4 = fresh()
  cast(c4, 'enemy', 'A', 'aegis', 0)
  cast(c4, 'player', 'I', 'line', 100)
  run(c4, 100, 600)
  cast(c4, 'player', 'E', 'h', 700)
  run(c4, 700, 1600)
  ok('Shatter breaks Aegis and Blessed', c4.view(1600).shield.enemy === 0 && c4.view(1600).blessed.enemy === 0 && c4.view(1600).chain.enemy === 1)
}

// 15-16. Thermal can't be parried; Mudslide slows their next spell.
{
  const c = fresh()
  cast(c, 'player', 'F', 'line', 0)
  run(c, 0, 500)
  cast(c, 'player', 'I', 'h', 600)
  const b = c.view(800).bolts.find((x) => x.el === 'I' && x.shape === 'h')
  ok('Thermal detonator is unparryable', !!b && !b.parryable)
  const c2 = fresh()
  cast(c2, 'player', 'W', 'line', 0)
  run(c2, 0, 500)
  cast(c2, 'player', 'E', 'h', 600)
  run(c2, 600, 1500)
  cast(c2, 'enemy', 'F', 'line', 1600)
  const b2 = c2.view(1800).bolts.find((x) => x.by === 'enemy' && x.el === 'F')
  ok('Mudslide: their next spell flies at half speed', !!b2 && b2.fly === 640, `fly ${b2?.fly}`)
}

// 17. Heal cleanses a mark.
{
  const c = fresh()
  cast(c, 'player', 'F', 'line', 0)
  run(c, 0, 500)
  cast(c, 'enemy', 'A', 'star', 600)
  run(c, 600, 700)
  ok('Heal cleanses the mark', c.view(700).mark.enemy === null)
}


console.log(failed ? `\n${failed} failed` : '\nall passed')
process.exit(failed ? 1 : 0)
