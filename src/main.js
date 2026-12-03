// Entry point: wires the modules up and runs the frame loop (sim at 30 steps/s, scaled by game speed).
import './style.css';
import { game } from './state.js';
import { step } from './sim.js';
import { render, resize } from './draw.js';
import { initUI, renderInsp, setTool, updHUD } from './ui.js';
import { initSave } from './save.js';
import { initInput } from './input.js';
import { newGame } from './world.js';
import { initTheme } from './theme.js';

let last = performance.now(),
  acc = 0,
  hudT = 0;
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (game.S && !game.paused) {
    acc += dt * game.speed;
    while (acc >= 1 / 30) {
      step(1 / 30);
      acc -= 1 / 30;
    }
  }
  for (const p of game.parts) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.s += dt * 5;
    p.a -= dt * 0.35;
  }
  game.parts = game.parts.filter((p) => p.a > 0);
  if (game.parts.length > 300) game.parts.splice(0, game.parts.length - 300);
  for (const f of game.floats) {
    f.y -= dt * 14;
    f.a -= dt * 0.9;
  }
  game.floats = game.floats.filter((f) => f.a > 0);
  if (game.S) {
    render();
    hudT += dt;
    if (hudT > 0.15) {
      hudT = 0;
      updHUD();
      if (game.sel) renderInsp();
    }
  }
  requestAnimationFrame(loop);
}
initUI();
initTheme();
initSave();
initInput();
resize();
newGame(1337);
setTool('sel');
requestAnimationFrame(loop);
