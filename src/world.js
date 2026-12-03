// Seeded map generation: lake, rocks, ore patches, and the pre-rendered terrain canvas.
import { T, W, H, DX, DY } from './config.js';
import { game } from './state.js';
import { theme } from './theme.js';

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
export function vnoise(r) {
  const g = [];
  for (let i = 0; i < (W / 4 + 2) * (H / 4 + 2); i++) g.push(r());
  const gw = W / 4 + 2;
  const gh = H / 4 + 2,
    G = (i, j) => g[(j % gh) * gw + (i % gw)];
  return (x, y) => {
    const fx = x / 4,
      fy = y / 4,
      ix = fx | 0,
      iy = fy | 0,
      tx = fx - ix,
      ty = fy - iy,
      a = G(ix, iy),
      b = G(ix + 1, iy),
      c = G(ix, iy + 1),
      d = G(ix + 1, iy + 1);
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };
}
export function gen(seed) {
  const r = rng(seed),
    n = vnoise(r);
  game.terrain = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const edge = W - 14 + n(x, y) * 7 - 3.5 + Math.sin(y * 0.35) * 1.5;
      if (x > edge) game.terrain[y * W + x] = 1;
      else if (n(x + 40, y + 40) > 0.82 && x > 6 && !(x > 9 && x < 27 && y > 11 && y < 33))
        game.terrain[y * W + x] = 4;
    }
  const blob = (cx, cy, rad, t) => {
    const R = Math.ceil(rad) + 1;
    for (let y = cy - R; y <= cy + R; y++)
      for (let x = cx - R; x <= cx + R; x++) {
        if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) continue;
        const d = Math.hypot(x - cx, y - cy) + r() * 1.4;
        if (d < rad && game.terrain[y * W + x] !== 1) game.terrain[y * W + x] = t;
      }
  };
  blob(16, 17, 3.2, 2);
  blob(16, 27, 3.2, 3);
  const far = () => {
    let x, y;
    do {
      x = 4 + ((r() * (W - 22)) | 0);
      y = 4 + ((r() * (H - 8)) | 0);
    } while (Math.abs(x - 18) < 9 && Math.abs(y - 22) < 11);
    return [x, y];
  };
  for (let i = 0; i < 3; i++) {
    blob(...far(), 2 + r() * 2, 2);
    blob(...far(), 2 + r() * 2, 3);
  }
  game.terrSeed = seed;
  paintTerrain();
}
// Paints the current map into the cached terrain canvas in the current theme. Speckle uses its own
// random stream so repainting (on a theme switch) doesn't depend on how the layout was generated.
export function paintTerrain() {
  const seed = game.terrSeed,
    n = vnoise(rng(seed)),
    r = rng(seed ^ 0x5eed);
  if (!game.terrCv) game.terrCv = document.createElement('canvas');
  game.terrCv.width = W * T;
  game.terrCv.height = H * T;
  const g = game.terrCv.getContext('2d');
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      theme.paintTile(g, game.terrain[y * W + x], x * T, y * T, n(x * 3, y * 3), r);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (game.terrain[y * W + x] !== 1) continue;
      for (let d = 0; d < 4; d++) {
        const nx = x + DX[d],
          ny = y + DY[d];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || game.terrain[ny * W + nx] === 1) continue;
        theme.paintShore(g, x * T, y * T, d);
      }
    }
  theme.paintGrid(g);
}
export function newGame(seed) {
  seed = seed ?? (Math.random() * 1e9) | 0;
  gen(seed);
  game.S = {
    seed,
    money: 1500,
    earned: 0,
    bld: [],
    made: { wafer: 0, wire: 0, gpu: 0 },
    installed: 0,
    goal: 0,
    comp: 0,
    rate: 0,
    pwr: 1,
    cool: 1,
    sup: 0,
    dem: 0,
    heat: 0,
    cap: 0,
    unrest: 0,
    crowd: [],
    spawnT: 0,
    appeased: 0,
  };
  game.grid = new Array(W * H).fill(null);
  centerCam();
}
export function centerCam() {
  game.cam.z = Math.max(0.6, Math.min(2, innerWidth / (15 * T)));
  game.cam.x = 20 * T - innerWidth / game.cam.z / 2;
  game.cam.y = 22 * T - innerHeight / game.cam.z / 2;
}
