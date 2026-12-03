// Canvas rendering: building and item sprites, the map, overlays and the placement ghost.
import { T, W, H, DX, DY, DEFS } from './config.js';
import { cv, ctx } from './dom.js';
import { game } from './state.js';
import { canPlace } from './sim.js';
import { theme } from './theme.js';
import { picketed } from './protest.js';

export function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
export function render() {
  const { fx } = theme;
  const dpr = Math.min(2, devicePixelRatio || 1);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = fx.bg;
  ctx.fillRect(0, 0, innerWidth, innerHeight);
  ctx.save();
  ctx.scale(game.cam.z, game.cam.z);
  ctx.translate(-game.cam.x, -game.cam.y);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(game.terrCv, 0, 0);
  const x0 = Math.max(0, (game.cam.x / T) | 0),
    y0 = Math.max(0, (game.cam.y / T) | 0),
    x1 = Math.min(W - 1, ((game.cam.x + innerWidth / game.cam.z) / T) | 0),
    y1 = Math.min(H - 1, ((game.cam.y + innerHeight / game.cam.z) / T) | 0);
  // water shimmer
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      if (game.terrain[y * W + x] !== 1) continue;
      const s = Math.sin(game.time * 1.5 + x * 0.9 + y * 0.6);
      ctx.fillStyle = fx.water(0.06 + 0.05 * s);
      ctx.fillRect(x * T, y * T, T, T);
      if (s > 0.85) {
        ctx.fillStyle = fx.glint;
        ctx.fillRect(
          x * T + ((x * 7 + y * 3) % 20) + 4,
          y * T + ((x * 5 + y * 11) % 20) + 6,
          6,
          1.5,
        );
      }
    }
  for (const b of game.S.bld) {
    if (b.x < x0 - 1 || b.x > x1 + 1 || b.y < y0 - 1 || b.y > y1 + 1) continue;
    theme.drawB(ctx, b, b.x * T, b.y * T);
  }
  for (const b of game.S.bld) {
    if (b.t !== 'belt' || !b.item) continue;
    const o = b.item.p - 0.5;
    theme.drawItem(
      ctx,
      b.item.k,
      b.x * T + T / 2 + DX[b.d] * o * T,
      b.y * T + T / 2 + DY[b.d] * o * T,
    );
  }
  for (const p of game.S.crowd) {
    if (p.x < x0 - 2 || p.x > x1 + 3 || p.y < y0 - 2 || p.y > y1 + 3) continue;
    theme.drawPerson(ctx, p, p.x * T, p.y * T, game.time);
  }
  // status icons
  const blinkOn = Math.sin(game.time * 6) > 0;
  for (const b of game.S.bld) {
    const D = DEFS[b.t];
    if (D.p && game.S.pwr < 0.99 && blinkOn) {
      const px = b.x * T + T - 11,
        py = b.y * T + 1;
      ctx.fillStyle = game.S.pwr < 0.05 ? fx.noPower : fx.power;
      ctx.beginPath();
      ctx.arc(px + 5, py + 5, 6, 0, 7);
      ctx.fill();
      ctx.fillStyle = fx.powerBolt;
      ctx.beginPath();
      ctx.moveTo(px + 6, py);
      ctx.lineTo(px + 2, py + 6);
      ctx.lineTo(px + 5, py + 6);
      ctx.lineTo(px + 4, py + 10);
      ctx.lineTo(px + 8, py + 4);
      ctx.lineTo(px + 5, py + 4);
      ctx.fill();
    }
    if (b.blk && b.out.length >= 1 && b.t !== 'rack' && blinkOn) {
      ctx.strokeStyle = fx.blocked;
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(b.x * T + 2, b.y * T + 2, T - 4, T - 4);
      ctx.setLineDash([]);
    }
    if (picketed(b) && blinkOn) {
      // a little protest sign in the corner: this building is shut down
      ctx.fillStyle = fx.picket[0];
      ctx.fillRect(b.x * T + 2, b.y * T + 2, 11, 8);
      ctx.fillStyle = fx.picket[1];
      ctx.fillRect(b.x * T + 4, b.y * T + 4, 7, 1.5);
      ctx.fillRect(b.x * T + 4, b.y * T + 6.5, 5, 1.5);
      ctx.fillRect(b.x * T + 7, b.y * T + 10, 1.5, 4);
    }
    if (b.t === 'rack' && b.gpus && game.S.cool < 0.8) {
      ctx.fillStyle = '#ff5050';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('🔥', b.x * T + 1, b.y * T + 10);
    }
  }
  for (const p of game.parts) {
    ctx.fillStyle = fx.part(p.a);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.s, 0, 7);
    ctx.fill();
  }
  for (const f of game.floats) {
    ctx.globalAlpha = f.a;
    ctx.fillStyle = fx.float;
    ctx.font = 'bold 11px Rajdhani,sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.txt, f.x, f.y);
    ctx.globalAlpha = 1;
  }
  if (game.sel) {
    ctx.strokeStyle = fx.select;
    ctx.lineWidth = 2;
    ctx.strokeRect(game.sel.x * T + 1, game.sel.y * T + 1, T - 2, T - 2);
  }
  if (game.hover && game.tool !== 'sel') {
    const [hx, hy] = game.hover;
    if (game.tool === 'del') {
      ctx.fillStyle = fx.del;
      ctx.fillRect(hx * T, hy * T, T, T);
    } else {
      const bad = canPlace(game.tool, hx, hy);
      theme.drawB(
        ctx,
        {
          t: game.tool,
          d: game.rot,
          gpus: 0,
          ore: game.terrain[hy * W + hx] === 3 ? 'cu' : 'si',
        },
        hx * T,
        hy * T,
        true,
      );
      ctx.strokeStyle = bad ? fx.bad : fx.ok;
      ctx.lineWidth = 2;
      ctx.strokeRect(hx * T + 1, hy * T + 1, T - 2, T - 2);
    }
  }
  ctx.restore();
}
