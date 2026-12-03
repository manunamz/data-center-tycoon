// Visual themes. Each theme module draws the same game its own way: sprites, terrain, overlay
// colours and tool icons. The page chrome follows through CSS on <html data-theme>.
import * as industrial from './themes/industrial.js';
import * as grid from './themes/grid.js';
import { $ } from './dom.js';
import { game } from './state.js';
import { paintTerrain } from './world.js';
import { paintToolIcons } from './ui.js';

export const THEMES = {
  industrial: { id: 'industrial', name: 'Industrial', ...industrial },
  grid: { id: 'grid', name: 'Neon Grid', ...grid },
};
const ORDER = Object.keys(THEMES);
export let theme = THEMES.industrial;

export function setTheme(id) {
  theme = THEMES[id] || THEMES.industrial;
  document.documentElement.dataset.theme = theme.id;
  try {
    localStorage.setItem('dct-theme', theme.id);
  } catch (e) {}
  if (game.terrain) paintTerrain();
  paintToolIcons();
  const next = THEMES[ORDER[(ORDER.indexOf(theme.id) + 1) % ORDER.length]];
  for (const b of [$('thm'), $('bThm')]) b.title = b.ariaLabel = `Switch to ${next.name} theme`;
  $('bThm').textContent = `Theme: ${theme.name}`;
}
export function nextTheme() {
  setTheme(ORDER[(ORDER.indexOf(theme.id) + 1) % ORDER.length]);
}
export function initTheme() {
  let id = null;
  try {
    id = localStorage.getItem('dct-theme');
  } catch (e) {}
  setTheme(id);
  $('thm').onclick = nextTheme;
  $('bThm').onclick = nextTheme;
}
