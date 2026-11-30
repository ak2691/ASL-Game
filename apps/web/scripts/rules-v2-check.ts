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
  const before = c.pipsOf('player', 'F', t)
  c.sign('player', 'F', t); c.drawing('player', t)
  ok('pips: a cast without enough fails at the drawing', c.drew('player', 'line', t + 150) === null && c.view(t + 200).noPips.player > 0)
  ok('pips: a failed cast spends nothing', c.pipsOf('player', 'F', t + 150) >= before)
  ok('pips: no pips means no signing for a moment', !c.sign('player', 'I', t + 200) && c.sign('player', 'I', t + 200 + V2.noPipsMs))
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

// 5-6. Chains and one extender per chain.
{
  const c = fresh()
  cast(c, 'player', 'W', 'line', 0) // Soaked
  run(c, 0, 500)
  cast(c, 'player', 'L', 'h', 600) // Storm (extender 1)
  run(c, 600, 1500)
  ok('Soaked + Lightning heavy = Storm, an extender', c.view(1500).chain.enemy === 1 && c.view(1500).static.enemy !== null)
  cast(c, 'player', 'I', 'line', 1600) // Chilled (thrown in a static gap? the enemy has static, not us)
  run(c, 1600, 2000)
  cast(c, 'player', 'W', 'h', 2100) // Freeze (second extender: no re-Chill)
  run(c, 2100, 3000)
  const v = c.view(3000)
  ok('second reaction counts as chain 2', v.chain.enemy === 2)
  ok('no second extender effect in one chain (Freeze does not re-Chill)', v.mark.enemy === null)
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
  ok('Doom costs a pip, not HP', c.hp.player === 350 && c.view(200).pips.player.U === V2.pips - 1, `hp ${c.hp.player}`)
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

// 15-16. Reactions: Thermal steams you, Plasma makes your next spell free, Freeze re-Chills, Mudslide walls,
// Hailstorm drops a hailstone that reacts like an Ice heavy. Full damage from a heavy (no scaling).
{
  const c = fresh()
  cast(c, 'player', 'F', 'line', 0)
  run(c, 0, 500)
  cast(c, 'player', 'I', 'h', 600)
  const b = c.view(800).bolts.find((x) => x.el === 'I' && x.shape === 'h')
  ok('Thermal detonator can be parried', !!b && !!b.parryable)
  run(c, 600, 1500)
  ok('Thermal: steam hides your next spell', c.view(1500).shroud.player > 0)

  const c2 = fresh()
  cast(c2, 'player', 'L', 'line', 0)
  run(c2, 0, 500)
  const h0 = c2.hp.enemy
  cast(c2, 'player', 'F', 'h', 600)
  run(c2, 600, 1500)
  ok('Plasma at full damage from a heavy', h0 - c2.hp.enemy >= V2.punch.F[1] + V2.plasma, `took ${h0 - c2.hp.enemy}`)
  const fBefore = c2.pipsOf('player', 'E', 1500)
  cast(c2, 'player', 'E', 'battlements', 1500)
  ok('Plasma: the next spell is free (a signature costs no pips)', c2.pipsOf('player', 'E', 1660) >= fBefore, `pips ${c2.pipsOf('player', 'E', 1660).toFixed(2)}`)

  const c3 = fresh()
  cast(c3, 'player', 'I', 'line', 0)
  run(c3, 0, 500)
  cast(c3, 'player', 'W', 'h', 600)
  run(c3, 600, 1500)
  ok('Freeze: Chilled again', c3.view(1500).mark.enemy?.el === 'I')

  const c4 = fresh()
  cast(c4, 'player', 'W', 'line', 0)
  run(c4, 0, 500)
  cast(c4, 'player', 'E', 'h', 600)
  run(c4, 600, 1500)
  ok('Mudslide: you get a mud wall', c4.view(1500).wall.player > 0)
  const hp = c4.hp.player
  cast(c4, 'enemy', 'F', 'h', 1600)
  run(c4, 1600, 2600)
  ok('Mud wall blocks their next spell', c4.hp.player === hp && c4.view(2600).wall.player === 0)

  const c5 = fresh()
  cast(c5, 'player', 'I', 'line', 0)
  run(c5, 0, 500)
  cast(c5, 'player', 'L', 'h', 600) // Hailstorm at ~1460
  run(c5, 600, 1500)
  cast(c5, 'player', 'F', 'line', 2000) // Burning before the hailstone lands (~3460)
  run(c5, 2000, 3300)
  const burning = c5.view(3300).mark.enemy?.el === 'F'
  run(c5, 3300, 3700)
  ok('Hailstorm: the hailstone sets off Thermal on Burning', burning && c5.floats.some((f) => f.side === 'enemy' && f.text === 'Thermal!'))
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


// Signature with one pip left fails; static blocks parry.
{
  const c = fresh()
  cast(c, 'player', 'F', 'line', 0)
  cast(c, 'player', 'F', 'line', 300)
  c.sign('player', 'F', 600); c.drawing('player', 600)
  ok('signature with 1 pip fails', c.drew('player', 'flame', 750) === null)
  const c2 = fresh()
  cast(c2, 'player', 'L', 'line', 0) // Static on the enemy from ~410 (pulse 0.5 s)
  cast(c2, 'player', 'E', 'h', 0) // lands at ~860, inside the first pulse (410-910)
  run(c2, 0, 500)
  ok('static: no parry while lit', c2.parry('enemy', 520) === null)
}

// Thunderbolt: sets off the reaction and the mark stays.
{
  const c = fresh()
  cast(c, 'player', 'W', 'line', 0) // Soaked
  run(c, 0, 600)
  cast(c, 'player', 'L', 'zigzag7', 700)
  run(c, 700, 2500)
  ok('Thunderbolt: Storm on Soaked', c.floats.some((f) => f.side === 'enemy' && f.text === 'Storm!'))
  ok('Thunderbolt: Soaked stays', c.view(2500).mark.enemy?.el === 'W')
}

console.log(failed ? `\n${failed} failed` : '\nall passed')
process.exit(failed ? 1 : 0)
