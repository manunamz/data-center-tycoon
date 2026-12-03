// Autosave to localStorage (key dct-save).
import { W, H } from './config.js';
import { $ } from './dom.js';
import { game } from './state.js';
import { gen } from './world.js';

function save() {
  try {
    localStorage.setItem(
      'dct-save',
      JSON.stringify({
        S: { ...game.S, bld: game.S.bld.map((b) => ({ ...b })) },
        cam: game.cam,
      }),
    );
  } catch (e) {}
}
export function load() {
  try {
    const d = JSON.parse(localStorage.getItem('dct-save'));
    if (!d) return false;
    gen(d.S.seed);
    // Saves from before protests have no crowd or unrest.
    game.S = { unrest: 0, crowd: [], spawnT: 0, appeased: 0, ...d.S };
    game.grid = new Array(W * H).fill(null);
    for (const b of game.S.bld) game.grid[b.y * W + b.x] = b;
    Object.assign(game.cam, d.cam);
    return true;
  } catch (e) {
    return false;
  }
}

export function initSave() {
  try {
    if (localStorage.getItem('dct-save')) $('bCont').style.display = 'inline-block';
  } catch (e) {}
  setInterval(() => {
    if (!game.paused && game.S) save();
  }, 8000);
  addEventListener('pagehide', () => {
    if (game.S) save();
  });
}
