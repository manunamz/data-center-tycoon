// Placing and removing buildings, and the fixed-step simulation: machines, belts, power, cooling, money.
import { T, W, H, DX, DY, BELT_SPD, RATE, ITEMS, DEFS, GOALS } from './config.js';
import { game } from './state.js';
import { updateProtest, picketed } from './protest.js';
import { toast, selectB, updGoal } from './ui.js';

export const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? null : game.grid[y * W + x]);
export function canPlace(t, x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H) return 'Out of bounds';
  const tr = game.terrain[y * W + x];
  if (tr === 1) return "Can't build on water";
  if (tr === 4) return 'Rocks in the way';
  const e = at(x, y);
  if (e && !(t === 'belt' && e.t === 'belt')) return 'Tile occupied';
  if (t === 'miner' && tr !== 2 && tr !== 3) return 'Drills must sit on ore';
  if (
    t === 'pump' &&
    ![0, 1, 2, 3].some((d) => {
      const nx = x + DX[d],
        ny = y + DY[d];
      return nx >= 0 && ny >= 0 && nx < W && ny < H && game.terrain[ny * W + nx] === 1;
    })
  )
    return 'Chillers must touch the lake';
  if (!(e && t === 'belt') && game.S.money < DEFS[t].c) return 'Not enough money';
  return null;
}
export function place(t, x, y, d, quiet) {
  const err = canPlace(t, x, y);
  if (err) {
    if (!quiet) toast(err);
    return false;
  }
  const e = at(x, y);
  if (e) {
    e.d = d;
    return true;
  }
  const b = {
    t,
    x,
    y,
    d,
    buf: {},
    out: [],
    prog: 0,
    gpus: 0,
    work: false,
    item: null,
    cur: null,
    alt: 0,
  };
  if (t === 'miner') b.ore = game.terrain[y * W + x] === 2 ? 'si' : 'cu';
  game.S.money -= DEFS[t].c;
  game.S.bld.push(b);
  game.grid[y * W + x] = b;
  if (DEFS[t].p && !game.S.bld.some((o) => DEFS[o.t].s))
    toast('No power yet! Build a Solar Array or Gas Turbine.');
  return true;
}
export function remove(b) {
  game.grid[b.y * W + b.x] = null;
  game.S.bld.splice(game.S.bld.indexOf(b), 1);
  game.S.money += b.t === 'belt' ? DEFS.belt.c : Math.floor(DEFS[b.t].c / 2);
  if (game.sel === b) selectB(null);
}
export function accept(b, it) {
  if (!b) return false;
  switch (b.t) {
    case 'fab':
      if ((it === 'si' || it === 'cu') && (b.buf[it] || 0) < 4) {
        b.buf[it] = (b.buf[it] || 0) + 1;
        return true;
      }
      return false;
    case 'asm':
      if ((it === 'wafer' && (b.buf.wafer || 0) < 4) || (it === 'wire' && (b.buf.wire || 0) < 8)) {
        b.buf[it] = (b.buf[it] || 0) + 1;
        return true;
      }
      return false;
    case 'rack':
      if (it !== 'gpu') return false;
      if (b.gpus < 8) {
        b.gpus++;
        game.S.installed++;
        return true;
      }
      if (b.out.length < 1) {
        b.out.push(it);
        return true;
      }
      return false;
    case 'dock': {
      const v = ITEMS[it].v;
      game.S.money += v;
      game.S.earned += v;
      game.floats.push({ x: b.x * T + T / 2, y: b.y * T, txt: '+$' + v, a: 1 });
      return true;
    }
  }
  return false;
}
export function pushOut(b) {
  if (!b.out.length) return;
  const f = at(b.x + DX[b.d], b.y + DY[b.d]);
  b.blk = !f || (f.t === 'belt' && f.d === (b.d + 2) % 4);
  if (!f) return;
  if (f.t === 'belt') {
    if (!f.item && f.d !== (b.d + 2) % 4) {
      f.item = { k: b.out.shift(), p: 0 };
    }
  } else if (accept(f, b.out[0])) b.out.shift();
}
export function step(dt) {
  game.time += dt;
  updateProtest(dt);
  let sup = 0,
    dem = 0,
    heat = 0,
    cap = 0;
  for (const b of game.S.bld) {
    const D = DEFS[b.t];
    const out = !picketed(b);
    if (D.s && out) sup += D.s;
    if (D.cool && out) cap += D.cool;
    if (D.p) dem += b.t === 'rack' ? 1 + b.gpus * 1.5 : D.p * (b.work ? 1 : 0.2);
    if (b.t === 'rack') heat += b.gpus;
  }
  const pw = dem > 0 ? Math.min(1, sup / dem) : 1,
    cl = heat > 0 ? Math.min(1, cap / heat) : 1;
  Object.assign(game.S, { sup, dem, heat, cap, pwr: pw, cool: cl });
  let comp = 0;
  for (const b of game.S.bld) {
    if (picketed(b)) {
      b.work = false;
      if (b.out.length) pushOut(b);
      continue;
    }
    switch (b.t) {
      case 'miner':
        if (b.out.length < 2) {
          b.work = true;
          b.prog += (dt * pw) / 1.5;
          if (b.prog >= 1) {
            b.prog = 0;
            b.out.push(b.ore);
          }
        } else b.work = false;
        break;
      case 'fab':
        if (!b.cur && b.out.length < 3) {
          const o = b.alt ? ['cu', 'si'] : ['si', 'cu'];
          for (const k of o)
            if (b.buf[k] > 0) {
              b.buf[k]--;
              b.cur = k;
              b.alt ^= 1;
              break;
            }
        }
        b.work = !!b.cur;
        if (b.cur) {
          b.prog += (dt * pw) / 2;
          if (b.prog >= 1) {
            b.prog = 0;
            if (b.cur === 'si') {
              b.out.push('wafer');
              game.S.made.wafer++;
            } else {
              b.out.push('wire', 'wire');
              game.S.made.wire += 2;
            }
            b.cur = null;
          }
        }
        break;
      case 'asm':
        if (!b.cur && b.out.length < 2 && b.buf.wafer >= 1 && b.buf.wire >= 2) {
          b.buf.wafer--;
          b.buf.wire -= 2;
          b.cur = 'gpu';
        }
        b.work = !!b.cur;
        if (b.cur) {
          b.prog += (dt * pw) / 3;
          if (b.prog >= 1) {
            b.prog = 0;
            b.out.push('gpu');
            game.S.made.gpu++;
            b.cur = null;
          }
        }
        break;
      case 'rack': {
        const c = b.gpus * pw * cl;
        comp += c;
        const e = c * RATE * dt;
        game.S.money += e;
        game.S.earned += e;
        break;
      }
    }
    if (b.out.length) pushOut(b);
  }
  for (const b of game.S.bld) {
    if (b.t !== 'belt' || !b.item) continue;
    const it = b.item;
    if (it.p < 1) {
      it.p = Math.min(1, it.p + dt * BELT_SPD);
      continue;
    }
    const f = at(b.x + DX[b.d], b.y + DY[b.d]);
    if (!f) continue;
    if (f.t === 'belt') {
      if (!f.item && f.d !== (b.d + 2) % 4) {
        f.item = { k: it.k, p: 0 };
        b.item = null;
      }
    } else if (accept(f, it.k)) b.item = null;
  }
  game.S.comp = comp;
  game.S.rate = comp * RATE;
  const G = GOALS[game.S.goal];
  if (G && G.ok()) {
    game.S.money += G.r;
    toast(G.r ? `Objective complete! +$${G.r}` : 'You are a hyperscaler! Keep building.', true);
    game.S.goal++;
    updGoal();
  }
  // particles
  for (const b of game.S.bld) {
    if (
      (b.t === 'plant' || b.t === 'pump') &&
      !picketed(b) &&
      Math.random() < dt * (b.t === 'plant' ? 6 : 2.5)
    )
      game.parts.push({
        x: b.x * T + T / 2 + (Math.random() - 0.5) * 8,
        y: b.y * T + T / 2 - 4,
        vx: (Math.random() - 0.5) * 6,
        vy: -14 - Math.random() * 10,
        a: 0.55,
        s: 4 + Math.random() * 3,
      });
  }
}
