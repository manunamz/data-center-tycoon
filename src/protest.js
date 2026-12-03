// Protestors. The town pushes back on gas turbines, lake chillers and server racks: unrest drifts
// toward a level set by what you've built, and above CALM people walk in from the edge of the map
// and picket the buildings they object to. A picketed building stops working until you hear them
// out (which costs money and only buys time) or calm the town for good with parks and solar.
import { W, H } from './config.js';
import { game } from './state.js';

// How much each building moves the town's mood (unrest points, 0..100).
export const PEEVES = { plant: 9, pump: 3, rack: 0.8, park: -14 };
export const SLOGANS = {
  plant: ['No more gas!', 'Clean air now!', 'We can taste the smog'],
  pump: ['Hands off our lake!', 'Save the lake!', 'Our water, our town'],
  rack: ['Too loud!', 'Not in our backyard!', 'Who is this even for?'],
};
const CALM = 30, // no one protests below this
  RISE = 2, // unrest per second while it climbs toward its target
  FALL = 3, // and while it eases
  SPEED = 1.3, // tiles per second on foot
  PICKET = 2, // people it takes to shut a building down
  GATHER = 4, // most people one protest draws before newcomers start another
  EVERY = 2.5, // seconds between arrivals
  FEE = 60; // per person, to hear them out

export function unrestTarget() {
  let s = 0;
  for (const b of game.S.bld) s += PEEVES[b.t] || 0;
  return Math.max(0, Math.min(100, s));
}
// Everyone at, or on their way to, building b.
export function crowdAt(b) {
  return game.S.crowd.filter((p) => p.st !== 'leave' && p.sx === b.x && p.sy === b.y);
}
export const fee = (n) => FEE * n;
export const picketed = (b) => !!game.pick && game.pick.has(b);

function leave(p) {
  p.st = 'leave';
  p.tx = -1.5;
  p.ty = p.y;
}
function spawn() {
  const targets = game.S.bld.filter((b) => SLOGANS[b.t]);
  if (!targets.length) return;
  // Most newcomers join a protest that's already going, so crowds gather instead of spreading
  // one person per building across a big plant.
  const going = new Map();
  for (const p of game.S.crowd)
    if (p.st !== 'leave') {
      const s = game.grid[p.sy * W + p.sx];
      if (s) going.set(s, (going.get(s) || 0) + 1);
    }
  const open = [...going].filter(([, n]) => n < GATHER).map(([s]) => s);
  let b;
  if (open.length && Math.random() < 0.75) b = open[(Math.random() * open.length) | 0];
  else {
    let pick = Math.random() * targets.reduce((n, b) => n + PEEVES[b.t], 0);
    b = targets.find((b) => (pick -= PEEVES[b.t]) <= 0) || targets[0];
  }
  // Walk in from the left, top or bottom edge (the lake is on the right).
  const side = (Math.random() * 3) | 0;
  const x = side === 0 ? -0.5 : 2 + Math.random() * (W - 24),
    y = side === 0 ? 2 + Math.random() * (H - 4) : side === 1 ? -0.5 : H + 0.5;
  const a = Math.random() * Math.PI * 2,
    slogans = SLOGANS[b.t];
  game.S.crowd.push({
    x,
    y,
    tx: b.x + 0.5 + Math.cos(a) * 0.8,
    ty: b.y + 0.5 + Math.sin(a) * 0.8,
    sx: b.x,
    sy: b.y,
    st: 'walk',
    k: (Math.random() * 1000) | 0,
    say: slogans[(Math.random() * slogans.length) | 0],
  });
  game.floats.push({ x: x * 32, y: y * 32, txt: '“' + game.S.crowd.at(-1).say + '”', a: 1 });
}

export function updateProtest(dt) {
  const S = game.S;
  const target = unrestTarget();
  S.unrest =
    S.unrest < target
      ? Math.min(target, S.unrest + RISE * dt)
      : Math.max(target, S.unrest - FALL * dt);
  const want = S.unrest > CALM ? Math.min(24, (1 + (S.unrest - CALM) / 7) | 0) : 0;
  S.spawnT -= dt;
  if (S.crowd.filter((p) => p.st !== 'leave').length < want && S.spawnT <= 0) {
    spawn();
    S.spawnT = EVERY;
  }
  const calmed = S.unrest < CALM - 5; // the town's settled down: everyone goes home
  for (const p of S.crowd) {
    if (p.st !== 'leave') {
      const b = game.grid[p.sy * W + p.sx];
      if (!b || !SLOGANS[b.t] || calmed) leave(p); // gone means they've won
    }
    if (p.st === 'picket') continue;
    const dx = p.tx - p.x,
      dy = p.ty - p.y,
      d = Math.hypot(dx, dy),
      m = Math.min(d, SPEED * dt);
    if (d < 0.05) {
      if (p.st === 'leave') p.gone = true;
      else p.st = 'picket';
    } else {
      p.x += (dx / d) * m;
      p.y += (dy / d) * m;
    }
  }
  S.crowd = S.crowd.filter((p) => !p.gone);
  const n = new Map();
  for (const p of S.crowd) {
    if (p.st !== 'picket') continue;
    const b = game.grid[p.sy * W + p.sx];
    n.set(b, (n.get(b) || 0) + 1);
  }
  game.pick = new Set([...n].filter(([, c]) => c >= PICKET).map(([b]) => b));
}

// Pay to hear out everyone protesting building b. Returns an error message, or null.
export function appease(b) {
  const ps = crowdAt(b),
    cost = fee(ps.length);
  if (!ps.length) return 'No one is protesting here';
  if (game.S.money < cost) return 'Not enough money';
  game.S.money -= cost;
  game.S.unrest = Math.max(0, game.S.unrest - 6 * ps.length);
  game.S.appeased += ps.length;
  for (const p of ps) {
    leave(p);
    game.floats.push({ x: p.x * 32, y: p.y * 32 - 14, txt: '♥', a: 1 });
  }
  game.pick.delete(b);
  return null;
}

// The building whose crowd has someone near world point (wx, wy) in tiles, for tapping a protestor.
export function crowdSiteNear(wx, wy) {
  let best = null,
    bd = 0.7;
  for (const p of game.S.crowd) {
    if (p.st === 'leave') continue;
    const d = Math.hypot(p.x - wx, p.y + 0.2 - wy);
    if (d < bd) {
      bd = d;
      best = game.grid[p.sy * W + p.sx];
    }
  }
  return best;
}
