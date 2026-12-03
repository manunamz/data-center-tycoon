// Pointer, wheel and keyboard input: pan, pinch-zoom, belt dragging, placing and bulldozing.
import { T, W, H, DX, DY, TOOLS } from './config.js';
import { cv, $ } from './dom.js';
import { game } from './state.js';
import { at, place, remove } from './sim.js';
import { resize } from './draw.js';
import { selectB, setTool } from './ui.js';
import { nextTheme } from './theme.js';
import { crowdSiteNear } from './protest.js';

const ptrs = new Map();
let gest = null,
  pinch = null;
const toTile = (sx, sy) => [
  Math.floor((sx / game.cam.z + game.cam.x) / T),
  Math.floor((sy / game.cam.z + game.cam.y) / T),
];
function clampCam() {
  const vw = innerWidth / game.cam.z,
    vh = innerHeight / game.cam.z;
  game.cam.x = Math.max(-vw / 2, Math.min(W * T - vw / 2, game.cam.x));
  game.cam.y = Math.max(-vh / 2, Math.min(H * T - vh / 2, game.cam.y));
}
function zoomAt(sx, sy, nz) {
  nz = Math.max(0.4, Math.min(3.5, nz));
  const wx = sx / game.cam.z + game.cam.x,
    wy = sy / game.cam.z + game.cam.y;
  game.cam.z = nz;
  game.cam.x = wx - sx / nz;
  game.cam.y = wy - sy / nz;
  clampCam();
}
function beltTo(nx, ny) {
  let [lx, ly] = gest.last;
  while (lx !== nx || ly !== ny) {
    const d = lx !== nx ? (nx > lx ? 0 : 2) : ny > ly ? 1 : 3;
    const lb = at(lx, ly);
    if (!gest.placed) {
      place('belt', lx, ly, d, true);
      gest.placed = true;
    } else if (lb && lb.t === 'belt') lb.d = d;
    lx += DX[d];
    ly += DY[d];
    place('belt', lx, ly, d, true);
    game.rot = d;
    $('rot').style.transform = `rotate(${game.rot * 90}deg)`;
  }
  gest.last = [nx, ny];
}
const up = (e) => {
  ptrs.delete(e.pointerId);
  if (ptrs.size < 2) pinch = null;
  if (!gest || ptrs.size) return;
  const g = gest;
  gest = null;
  if (g.cancel) return;
  const [tx, ty] = toTile(e.clientX, e.clientY);
  if (g.moved && !(game.tool === 'belt' && !g.placed)) return;
  if (game.tool === 'sel') {
    // A tap on a protestor selects the building they're protesting.
    const wx = (e.clientX / game.cam.z + game.cam.x) / T,
      wy = (e.clientY / game.cam.z + game.cam.y) / T;
    selectB(crowdSiteNear(wx, wy) || at(tx, ty));
  } else if (game.tool === 'del') {
    const b = at(tx, ty);
    if (b) remove(b);
  } else if (game.tool === 'belt') {
    if (!g.placed) {
      const e2 = at(tx, ty);
      if (e2 && e2.t === 'belt' && !g.moved) {
        e2.d = (e2.d + 1) % 4;
      } else place('belt', tx, ty, game.rot);
    }
  } else if (e.button === 0 || e.pointerType !== 'mouse') place(game.tool, tx, ty, game.rot);
  if (e.pointerType !== 'mouse')
    setTimeout(() => {
      if (!gest) game.hover = null;
    }, 600);
};

export function initInput() {
  cv.addEventListener('pointerdown', (e) => {
    cv.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      pinch = {
        d: Math.hypot(a.x - b.x, a.y - b.y),
        mx: (a.x + b.x) / 2,
        my: (a.y + b.y) / 2,
        z: game.cam.z,
      };
      if (gest) gest.cancel = true;
      return;
    }
    gest = {
      sx: e.clientX,
      sy: e.clientY,
      lx: e.clientX,
      ly: e.clientY,
      moved: false,
      cancel: false,
      pan:
        e.button === 2 ||
        e.button === 1 ||
        game.tool === 'sel' ||
        !['belt', 'del'].includes(game.tool),
      last: toTile(e.clientX, e.clientY),
      placed: false,
    };
  });
  cv.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') game.hover = toTile(e.clientX, e.clientY);
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2 && pinch) {
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y),
        mx = (a.x + b.x) / 2,
        my = (a.y + b.y) / 2;
      game.cam.x -= (mx - pinch.mx) / game.cam.z;
      game.cam.y -= (my - pinch.my) / game.cam.z;
      zoomAt(mx, my, (pinch.z * d) / pinch.d);
      pinch.mx = mx;
      pinch.my = my;
      return;
    }
    if (!gest || gest.cancel) return;
    if (Math.hypot(e.clientX - gest.sx, e.clientY - gest.sy) > 8) gest.moved = true;
    if (gest.pan) {
      if (gest.moved) {
        game.cam.x -= (e.clientX - gest.lx) / game.cam.z;
        game.cam.y -= (e.clientY - gest.ly) / game.cam.z;
        clampCam();
      }
    } else {
      const tt = toTile(e.clientX, e.clientY);
      if (e.pointerType !== 'mouse') game.hover = tt;
      if (game.tool === 'belt' && (tt[0] !== gest.last[0] || tt[1] !== gest.last[1]))
        beltTo(tt[0], tt[1]);
      if (game.tool === 'del' && gest.moved) {
        const b = at(...tt);
        if (b) remove(b);
      }
    }
    gest.lx = e.clientX;
    gest.ly = e.clientY;
  });
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', (e) => {
    ptrs.delete(e.pointerId);
    gest = null;
    pinch = null;
  });
  cv.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') game.hover = null;
  });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoomAt(e.clientX, e.clientY, game.cam.z * (e.deltaY < 0 ? 1.12 : 1 / 1.12));
    },
    { passive: false },
  );
  addEventListener('keydown', (e) => {
    if (e.key === 'r' || e.key === 'R') $('rot').onclick();
    if (e.key === 't' || e.key === 'T') nextTheme();
    if (e.key === 'q' || e.key === 'Escape') {
      setTool('sel');
      selectB(null);
    }
    const i = '123456789'.indexOf(e.key);
    if (i >= 0) setTool(TOOLS[i + 1]);
  });
  addEventListener('resize', resize);
}
