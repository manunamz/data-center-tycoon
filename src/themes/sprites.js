// The shared look of every building, item, terrain tile and tool icon. Themes differ only in the
// palette they pass to makeSprites(), so a machine is the same physical object in every theme.
import { T, W, H, BELT_SPD } from '../config.js';
import { game } from '../state.js';

export function makeSprites(P) {
  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h);
  }
  // A raised block: drop shadow, side, and a lit top face. P.rim adds a thin light edge along the
  // top and left, for themes where the light comes from the machines rather than the sky.
  function box(g, x, y, w, h, top, side) {
    g.fillStyle = P.shadow;
    rr(g, x + 2, y + 3, w, h, 3);
    g.fill();
    g.fillStyle = side;
    rr(g, x, y, w, h, 3);
    g.fill();
    g.fillStyle = top;
    rr(g, x + 1, y + 1, w - 2, h - 4, 3);
    g.fill();
    if (P.rim) {
      g.strokeStyle = P.rim;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x + 1.5, y + h - 5);
      g.lineTo(x + 1.5, y + 3);
      g.quadraticCurveTo(x + 1.5, y + 1.5, x + 3, y + 1.5);
      g.lineTo(x + w - 3, y + 1.5);
      g.stroke();
    }
  }
  function arrow(g, d) {
    g.save();
    g.rotate((d * Math.PI) / 2);
    g.fillStyle = P.arrow;
    g.beginPath();
    g.strokeStyle = P.arrowEdge;
    g.lineWidth = 1;
    g.moveTo(16, 0);
    g.lineTo(8, -6);
    g.lineTo(8, 6);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
  }

  function drawItem(g, k, x, y, s = 1) {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    if (k === 'wafer') {
      g.fillStyle = P.wafer.edge;
      g.beginPath();
      g.arc(0, 0, 6, 0, 7);
      g.fill();
      g.fillStyle = P.wafer.face;
      g.beginPath();
      g.arc(-0.5, -0.5, 5, 0, 7);
      g.fill();
      g.strokeStyle = P.wafer.edge;
      g.lineWidth = 0.6;
      g.beginPath();
      g.moveTo(-4, 0);
      g.lineTo(4, 0);
      g.moveTo(0, -4);
      g.lineTo(0, 4);
      g.stroke();
    } else if (k === 'wire') {
      g.strokeStyle = P.wire.outer;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(0, 0, 4.5, 0, 7);
      g.stroke();
      g.strokeStyle = P.wire.inner;
      g.beginPath();
      g.arc(0, 0, 2, 0, 7);
      g.stroke();
    } else if (k === 'gpu') {
      g.fillStyle = P.gpu.board;
      g.fillRect(-7, -4.5, 14, 9);
      g.fillStyle = P.gpu.face;
      g.fillRect(-6, -3.5, 12, 7);
      g.fillStyle = P.gpu.fans;
      g.beginPath();
      g.arc(-2.5, 0, 2.6, 0, 7);
      g.arc(3, 0, 2.6, 0, 7);
      g.fill();
      g.fillStyle = P.gpu.pins;
      g.fillRect(-6, 3, 12, 1.5);
    } else {
      g.fillStyle = P.itemShadow;
      g.beginPath();
      g.arc(1, 1, 5, 0, 7);
      g.fill();
      g.fillStyle = P.ore[k];
      g.beginPath();
      g.moveTo(-5, 1);
      g.lineTo(-2, -5);
      g.lineTo(4, -3);
      g.lineTo(5, 3);
      g.lineTo(0, 5);
      g.fill();
      g.fillStyle = P.itemGlint;
      g.fillRect(-2, -3, 3, 2);
    }
    g.restore();
  }

  function drawB(g, b, px, py, ghost) {
    const t = game.time,
      cx = px + T / 2,
      cy = py + T / 2;
    g.save();
    if (ghost) g.globalAlpha = 0.55;
    const off = b.t === 'rack' && game.S && (game.S.pwr < 0.99 || game.S.cool < 0.99);
    switch (b.t) {
      case 'belt': {
        const C = P.belt;
        g.translate(cx, cy);
        g.rotate((b.d * Math.PI) / 2);
        g.fillStyle = C.base;
        g.fillRect(-16, -12, 32, 24);
        g.fillStyle = C.bed;
        g.fillRect(-16, -10, 32, 20);
        g.fillStyle = C.rail;
        g.fillRect(-16, -13, 32, 3);
        g.fillRect(-16, 10, 32, 3);
        g.beginPath();
        g.rect(-16, -10, 32, 20);
        g.clip();
        const o = (t * BELT_SPD * T * (ghost ? 0 : 1)) % 16;
        g.strokeStyle = C.chevron;
        g.lineWidth = 2.5;
        for (let i = -2; i < 3; i++) {
          const ax = i * 16 + o - 4;
          g.beginPath();
          g.moveTo(ax - 4, -6);
          g.lineTo(ax + 2, 0);
          g.lineTo(ax - 4, 6);
          g.stroke();
        }
        break;
      }
      case 'miner': {
        const C = P.miner;
        box(g, px + 2, py + 2, T - 4, T - 4, C.top, C.side);
        g.fillStyle = C.stripe;
        for (let i = 0; i < 4; i++) g.fillRect(px + 4 + i * 7, py + 4, 4, 3);
        g.translate(cx, cy + 2);
        g.save();
        g.rotate(b.work ? t * 6 : 0);
        g.fillStyle = C.head;
        g.beginPath();
        g.arc(0, 0, 8, 0, 7);
        g.fill();
        g.fillStyle = C.bit;
        for (let i = 0; i < 3; i++) {
          g.rotate(2.09);
          g.fillRect(-1.5, -8, 3, 8);
        }
        g.restore();
        g.fillStyle = b.ore === 'cu' ? P.ore.cu : P.ore.si;
        g.beginPath();
        g.arc(0, 0, 2.5, 0, 7);
        g.fill();
        g.translate(0, -2);
        arrow(g, b.d);
        break;
      }
      case 'fab': {
        const C = P.fab;
        box(g, px + 2, py + 2, T - 4, T - 4, C.top, C.side);
        g.fillStyle = C.window;
        g.fillRect(px + 6, py + 8, 20, 12);
        const gl = b.work ? 0.6 + 0.4 * Math.sin(t * 8) : C.idle;
        g.fillStyle = `rgba(${C.glow},${gl})`;
        g.fillRect(px + 7, py + 9, 18, 10);
        g.fillStyle = C.vent;
        g.fillRect(px + 21, py + 3, 6, 6);
        g.translate(cx, cy);
        arrow(g, b.d);
        break;
      }
      case 'asm': {
        const C = P.asm;
        box(g, px + 2, py + 2, T - 4, T - 4, C.top, C.side);
        g.fillStyle = C.bed;
        g.fillRect(px + 5, py + 18, 22, 8);
        g.fillStyle = C.bedGlow;
        g.fillRect(px + 6, py + 19, 20, 6);
        g.translate(cx - 6, cy - 6);
        const a = b.work ? Math.sin(t * 5) * 0.9 : 0;
        g.fillStyle = C.joint;
        g.beginPath();
        g.arc(0, 0, 4, 0, 7);
        g.fill();
        g.rotate(a + 0.6);
        g.fillStyle = C.arm;
        g.fillRect(0, -2, 12, 4);
        g.translate(12, 0);
        g.rotate(-a * 1.4);
        g.fillRect(0, -1.5, 8, 3);
        g.fillStyle = C.claw;
        g.fillRect(7, -3, 3, 6);
        break;
      }
      case 'rack': {
        const C = P.rack;
        box(g, px + 3, py + 1, T - 6, T - 2, C.top, C.side);
        g.fillStyle = C.face;
        g.fillRect(px + 6, py + 4, 20, 23);
        for (let i = 0; i < 8; i++) {
          const y = py + 5 + i * 2.8;
          g.fillStyle = C.slot;
          g.fillRect(px + 7, y, 18, 2);
          if (i < b.gpus) {
            const blink = Math.sin(t * 9 + i * 1.7 + b.x) > -0.3;
            g.fillStyle = off
              ? blink
                ? C.alarm
                : C.alarmDim
              : blink
                ? i % 2
                  ? C.led[0]
                  : C.led[1]
                : C.ledDim;
            g.fillRect(px + 8 + ((i * 5) % 12), y, 3, 2);
            g.fillRect(px + 20, y, 3, 2);
          }
        }
        break;
      }
      case 'dock': {
        const C = P.dock;
        g.fillStyle = P.shadow;
        g.fillRect(px + 3, py + 4, T - 4, T - 4);
        g.fillStyle = C.floor;
        g.fillRect(px + 1, py + 1, T - 2, T - 2);
        g.strokeStyle = C.dash;
        g.lineWidth = 2;
        g.setLineDash([4, 3]);
        g.strokeRect(px + 3, py + 3, T - 6, T - 6);
        g.setLineDash([]);
        g.fillStyle = C.crate;
        g.fillRect(px + 9, py + 9, 14, 14);
        g.strokeStyle = C.crateEdge;
        g.lineWidth = 1.5;
        g.strokeRect(px + 9, py + 9, 14, 14);
        g.beginPath();
        g.moveTo(px + 9, py + 9);
        g.lineTo(px + 23, py + 23);
        g.stroke();
        g.fillStyle = C.sign;
        g.font = 'bold 9px sans-serif';
        g.textAlign = 'center';
        g.fillText('$', cx, py + 8.5);
        break;
      }
      case 'solar': {
        const C = P.solar;
        g.fillStyle = P.shadow;
        g.fillRect(px + 3, py + 4, T - 4, T - 4);
        g.fillStyle = C.frame;
        g.fillRect(px + 1, py + 1, T - 2, T - 2);
        g.fillStyle = C.cell;
        g.fillRect(px + 2, py + 2, T - 4, T - 4);
        g.strokeStyle = C.grid;
        g.lineWidth = 1;
        for (let i = 1; i < 4; i++) {
          g.beginPath();
          g.moveTo(px + 2 + i * 7, py + 2);
          g.lineTo(px + 2 + i * 7, py + T - 2);
          g.moveTo(px + 2, py + 2 + i * 7);
          g.lineTo(px + T - 2, py + 2 + i * 7);
          g.stroke();
        }
        g.fillStyle = C.sheen;
        g.fillRect(px + 3, py + 3, 10, 4);
        break;
      }
      case 'plant': {
        const C = P.plant;
        g.fillStyle = P.itemShadow;
        g.beginPath();
        g.arc(cx + 2, cy + 3, 14, 0, 7);
        g.fill();
        const gr = g.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, 15);
        gr.addColorStop(0, C.shell[0]);
        gr.addColorStop(1, C.shell[1]);
        g.fillStyle = gr;
        g.beginPath();
        g.arc(cx, cy, 14, 0, 7);
        g.fill();
        g.fillStyle = C.well;
        g.beginPath();
        g.arc(cx, cy, 9, 0, 7);
        g.fill();
        g.fillStyle = `rgba(${C.core},${0.4 + 0.2 * Math.sin(t * 3)})`;
        g.beginPath();
        g.arc(cx, cy, 6, 0, 7);
        g.fill();
        g.strokeStyle = C.ring;
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(cx, cy, 14, 0, 7);
        g.stroke();
        break;
      }
      case 'ac': {
        const C = P.ac;
        box(g, px + 2, py + 2, T - 4, T - 4, C.top, C.side);
        g.translate(cx, cy - 1);
        g.fillStyle = C.hole;
        g.beginPath();
        g.arc(0, 0, 10, 0, 7);
        g.fill();
        g.rotate(ghost ? 0 : t * 10);
        g.fillStyle = C.blade;
        for (let i = 0; i < 4; i++) {
          g.rotate(Math.PI / 2);
          g.beginPath();
          g.ellipse(5, 0, 5, 2.2, 0, 0, 7);
          g.fill();
        }
        g.fillStyle = C.hub;
        g.beginPath();
        g.arc(0, 0, 2, 0, 7);
        g.fill();
        break;
      }
      case 'pump': {
        const C = P.pump;
        box(g, px + 2, py + 2, T - 4, T - 4, C.top, C.side);
        g.strokeStyle = C.pipe;
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(px + 4, cy + 6);
        g.lineTo(px + T - 4, cy + 6);
        g.stroke();
        g.strokeStyle = C.pipeHi;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(px + 4, cy + 5);
        g.lineTo(px + T - 4, cy + 5);
        g.stroke();
        g.translate(cx, cy - 4);
        g.fillStyle = C.hole;
        g.beginPath();
        g.arc(0, 0, 8, 0, 7);
        g.fill();
        g.rotate(ghost ? 0 : t * 8);
        g.fillStyle = C.blade;
        for (let i = 0; i < 3; i++) {
          g.rotate(2.09);
          g.beginPath();
          g.ellipse(4, 0, 4, 1.8, 0, 0, 7);
          g.fill();
        }
        break;
      }
      case 'park': {
        const C = P.park;
        g.fillStyle = C.grass;
        g.fillRect(px + 1, py + 1, T - 2, T - 2);
        g.fillStyle = C.edge;
        g.fillRect(px + 1, py + T - 3, T - 2, 2);
        g.fillStyle = C.path;
        g.beginPath();
        g.moveTo(px + 1, py + 22);
        g.quadraticCurveTo(px + 16, py + 17, px + T - 1, py + 25);
        g.lineTo(px + T - 1, py + 29);
        g.quadraticCurveTo(px + 16, py + 21, px + 1, py + 26);
        g.fill();
        g.fillStyle = C.bloom;
        for (const [fx, fy] of [
          [5, 6],
          [8, 14],
          [26, 8],
          [22, 15],
        ])
          g.fillRect(px + fx, py + fy, 2, 2);
        g.fillStyle = C.bench;
        g.fillRect(px + 19, py + 19, 9, 2);
        g.fillRect(px + 20, py + 21, 1, 2);
        g.fillRect(px + 26, py + 21, 1, 2);
        g.fillStyle = P.shadow;
        g.beginPath();
        g.ellipse(px + 13, py + 16, 8, 3.5, 0, 0, 7);
        g.fill();
        g.fillStyle = C.trunk;
        g.fillRect(px + 11, py + 9, 3, 7);
        g.fillStyle = C.tree;
        g.beginPath();
        g.arc(px + 12.5, py + 8, 7, 0, 7);
        g.fill();
        g.fillStyle = C.leafHi;
        g.beginPath();
        g.arc(px + 10.5, py + 6, 3.5, 0, 7);
        g.fill();
        break;
      }
    }
    g.restore();
  }

  // A protestor at world point (x, y), feet on the point. Their look comes from p.k, so each
  // person keeps the same skin and shirt; picketers wave their sign, people heading home don't.
  function drawPerson(g, p, x, y, t) {
    const C = P.people,
      ph = (p.k % 97) * 0.37,
      walking = p.st !== 'picket',
      bob = Math.abs(Math.sin(t * (walking ? 9 : 4) + ph)) * (walking ? 1.3 : 0.8);
    g.save();
    g.translate(x, y);
    g.fillStyle = P.shadow;
    g.beginPath();
    g.ellipse(0, 0, 4, 1.6, 0, 0, 7);
    g.fill();
    g.translate(0, -bob);
    g.fillStyle = C.legs;
    g.fillRect(-2.5, -3, 2, 3);
    g.fillRect(0.5, -3, 2, 3);
    g.fillStyle = C.shirts[p.k % C.shirts.length];
    rr(g, -3.5, -9, 7, 7, 2);
    g.fill();
    g.fillStyle = C.skins[(p.k >> 3) % C.skins.length];
    g.beginPath();
    g.arc(0, -11.5, 2.6, 0, 7);
    g.fill();
    if (p.st === 'leave') {
      // sign lowered, carried at the side
      g.fillStyle = C.sign;
      g.fillRect(3.5, -7, 3, 6);
    } else {
      g.translate(3.5, -6);
      g.rotate(walking ? 0.15 : Math.sin(t * 4 + ph) * 0.25);
      g.strokeStyle = C.stick;
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -11);
      g.stroke();
      g.fillStyle = C.sign;
      g.fillRect(-5, -17, 10, 7);
      g.fillStyle = C.ink;
      g.fillRect(-3.5, -15, 7, 1.2);
      g.fillRect(-3.5, -12.6, 5, 1.2);
    }
    g.restore();
  }

  // Terrain, painted once per map into the cached terrain canvas. v is low-frequency noise (0..1),
  // r a seeded random for speckle.
  function paintTile(g, t, px, py, v, r) {
    const G = P.ground;
    if (t === 1) {
      g.fillStyle = G.water;
      g.fillRect(px, py, T, T);
      return;
    }
    g.fillStyle = G.soil(v);
    g.fillRect(px, py, T, T);
    for (let k = 0; k < 5; k++) {
      g.fillStyle = r() < 0.5 ? G.speck[0] : G.speck[1];
      g.fillRect(px + r() * T, py + r() * T, 2, 2);
    }
    if (t === 2 || t === 3) {
      const cols = t === 2 ? G.si : G.cu;
      for (let k = 0; k < 6; k++) {
        const ox = px + 4 + r() * (T - 8),
          oy = py + 4 + r() * (T - 8),
          s = 2 + r() * 4;
        g.fillStyle = cols[2];
        g.beginPath();
        g.arc(ox + 1, oy + 1, s, 0, 7);
        g.fill();
        g.fillStyle = cols[0];
        g.beginPath();
        g.arc(ox, oy, s, 0, 7);
        g.fill();
        g.fillStyle = cols[1];
        g.fillRect(ox - s / 2, oy - s / 2, s / 2, s / 2);
      }
    }
    if (t === 4) {
      g.fillStyle = G.rock[0];
      g.fillRect(px, py, T, T);
      for (let k = 0; k < 3; k++) {
        const ox = px + 6 + r() * 20,
          oy = py + 6 + r() * 20,
          s = 5 + r() * 6;
        g.fillStyle = G.rock[1];
        g.beginPath();
        g.arc(ox, oy, s, 0, 7);
        g.fill();
        g.fillStyle = G.rock[2];
        g.beginPath();
        g.arc(ox - 1, oy - 1, s * 0.6, 0, 7);
        g.fill();
      }
    }
  }
  // One water tile's edge facing land in direction d (0 right, 1 down, 2 left, 3 up).
  function paintShore(g, px, py, d) {
    const w = P.ground.shoreWidth;
    g.fillStyle = P.ground.shore;
    if (d === 0) g.fillRect(px + T - w, py, w, T);
    if (d === 2) g.fillRect(px, py, w, T);
    if (d === 1) g.fillRect(px, py + T - w, T, w);
    if (d === 3) g.fillRect(px, py, T, w);
  }
  function paintGrid(g) {
    g.lineWidth = 1;
    for (let x = 0; x <= W; x++) {
      g.strokeStyle = P.ground.grid(x);
      g.beginPath();
      g.moveTo(x * T + 0.5, 0);
      g.lineTo(x * T + 0.5, H * T);
      g.stroke();
    }
    for (let y = 0; y <= H; y++) {
      g.strokeStyle = P.ground.grid(y);
      g.beginPath();
      g.moveTo(0, y * T + 0.5);
      g.lineTo(W * T, y * T + 0.5);
      g.stroke();
    }
  }

  // Build-bar icons for the two tools that aren't buildings.
  function drawToolIcon(g, k) {
    if (k === 'sel') {
      g.fillStyle = P.icons.cursor;
      g.beginPath();
      g.moveTo(10, 6);
      g.lineTo(10, 26);
      g.lineTo(15, 21);
      g.lineTo(19, 29);
      g.lineTo(22, 27);
      g.lineTo(18, 20);
      g.lineTo(25, 20);
      g.fill();
    } else {
      g.fillStyle = P.icons.dozer;
      g.fillRect(6, 12, 18, 10);
      g.fillStyle = P.icons.tread;
      g.fillRect(4, 22, 24, 5);
      g.fillStyle = P.icons.blade;
      g.fillRect(2, 8, 4, 16);
    }
  }

  return { drawItem, drawB, drawPerson, paintTile, paintShore, paintGrid, drawToolIcon };
}
