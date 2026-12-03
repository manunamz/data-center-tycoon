// HUD, build bar, inspector card, toasts and menus.
import { RATE, ITEMS, DEFS, TOOLS, GOALS } from './config.js';
import { $ } from './dom.js';
import { game } from './state.js';
import { remove } from './sim.js';
import { newGame } from './world.js';
import { load } from './save.js';
import { theme } from './theme.js';
import { crowdAt, fee, picketed, appease } from './protest.js';

export const fmt = (n) =>
  n >= 1e6
    ? '$' + (n / 1e6).toFixed(2) + 'M'
    : n >= 1e4
      ? '$' + (n / 1e3).toFixed(1) + 'k'
      : '$' + Math.floor(n).toLocaleString();
let toastT;
export function toast(m, good) {
  const e = $('toast');
  e.textContent = m;
  e.className = good ? 'good' : '';
  e.style.opacity = 1;
  clearTimeout(toastT);
  toastT = setTimeout(() => (e.style.opacity = 0), 1800);
}
export function updGoal() {
  const G = GOALS[game.S.goal];
  $('gtxt').textContent = G
    ? G.t + (G.r ? ` (+$${G.r})` : '')
    : 'All objectives done — build the biggest cluster you can!';
}
const bar = $('bar');
export function setTool(k) {
  game.tool = k;
  if (k !== 'sel') selectB(null);
  for (const b of bar.children) b.classList.toggle('on', b.dataset.k === k);
  $('rot').style.display = DEFS[k].dir || k === 'belt' ? 'block' : 'none';
  const tp = $('tip');
  tp.textContent = DEFS[k].d;
  tp.style.opacity = 1;
  clearTimeout(tp._t);
  tp._t = setTimeout(() => (tp.style.opacity = 0), 2600);
}
export function selectB(b) {
  game.sel = b;
  $('insp')._k = null;
  renderInsp();
}
export function renderInsp() {
  const el = $('insp');
  if (!game.sel) {
    el.style.display = 'none';
    return;
  }
  el.style.display = 'block';
  const b = game.sel,
    D = DEFS[b.t];
  const rows = [],
    crowd = crowdAt(b);
  const st = picketed(b)
    ? 'Picketed: shut down'
    : D.p && game.S.sup === 0
      ? 'No power — build Solar'
      : b.blk && b.out.length
        ? 'Output blocked — face a belt'
        : b.t === 'rack'
          ? b.gpus
            ? game.S.pwr < 0.99
              ? 'Underpowered'
              : game.S.cool < 0.99
                ? 'Overheating'
                : 'Online'
            : 'Empty'
          : D.p
            ? (b.work ? 'Working' : 'Idle') + (game.S.pwr < 0.99 && b.work ? ' (low power)' : '')
            : '';
  if (st) rows.push(['Status', st]);
  if (crowd.length) rows.push(['Protestors', crowd.length], ['Their sign', crowd[0].say]);
  if (b.t === 'miner') rows.push(['Mining', ITEMS[b.ore].n]);
  if (b.t === 'fab') rows.push(['Silicon in', b.buf.si || 0], ['Copper in', b.buf.cu || 0]);
  if (b.t === 'asm') rows.push(['Wafers', b.buf.wafer || 0], ['Wire', b.buf.wire || 0]);
  if (b.t === 'rack')
    rows.push(
      ['GPUs', b.gpus + ' / 8'],
      ['Earning', fmt(b.gpus * game.S.pwr * game.S.cool * RATE) + '/s'],
    );
  if ((b.prog && b.cur) || b.t === 'miner') rows.push(['Progress', Math.round(b.prog * 100) + '%']);
  if (b.out.length) rows.push(['Output', b.out.length]);
  if (b.t === 'belt') rows.push(['Carrying', b.item ? ITEMS[b.item.k].n : '—']);
  if (D.s) rows.push(['Power', '+' + D.s + ' MW']);
  if (D.cool) rows.push(['Cooling', '+' + D.cool]);
  const key = b.t + b.x + ',' + b.y + rows.map((r) => r[0]).join() + crowd.length;
  if (el._k === key) {
    el.querySelectorAll('.row').forEach((r, i) => {
      r.children[1].textContent = rows[i][1];
    });
    return;
  }
  el._k = key;
  el.innerHTML = `<h3></h3><div style="color:var(--dim);font-size:13px;margin-bottom:6px"></div>${rows.map(() => '<div class="row"><span></span><b></b></div>').join('')}${crowd.length ? `<div class="btns"><button id="iA" style="color:var(--green)">Hear them out (${fmt(fee(crowd.length))})</button></div>` : ''}<div class="btns">${D.dir || b.t === 'belt' ? '<button id="iR">Rotate ↻</button>' : ''}<button id="iD" style="color:var(--red)">Remove</button></div>`;
  el.querySelector('h3').textContent = D.n;
  el.querySelector('div').textContent = D.d;
  el.querySelectorAll('.row').forEach((r, i) => {
    r.children[0].textContent = rows[i][0];
    r.children[1].textContent = rows[i][1];
  });
  if ($('iR'))
    $('iR').onclick = () => {
      b.d = (b.d + 1) % 4;
    };
  $('iD').onclick = () => remove(b);
  if ($('iA'))
    $('iA').onclick = () => {
      const err = appease(b);
      if (err) toast(err);
      else toast('They feel heard. For now.', true);
      el._k = null;
      renderInsp();
    };
}
export function updHUD() {
  $('hMoney').textContent = fmt(game.S.money);
  $('hRate').textContent = '+' + fmt(game.S.rate) + '/s';
  $('hComp').textContent = game.S.comp.toFixed(1) + ' PF';
  $('hPow').textContent =
    game.S.sup === 0 && game.S.dem > 0
      ? 'NO POWER'
      : `Power ${game.S.dem.toFixed(0)}/${game.S.sup} MW`;
  $('hPow').style.color = game.S.sup === 0 && game.S.dem > 0 ? 'var(--red)' : '';
  const pm = $('mPow');
  pm.style.width =
    (game.S.sup ? Math.min(100, (game.S.dem / game.S.sup) * 100) : game.S.dem ? 100 : 0) + '%';
  pm.style.background =
    game.S.pwr < 1
      ? 'var(--red)'
      : game.S.dem / game.S.sup > 0.85
        ? 'var(--amber)'
        : 'var(--green)';
  const good = Math.round(100 - game.S.unrest),
    gm = $('mGood');
  $('hGood').textContent =
    game.pick && game.pick.size ? `PICKETED ×${game.pick.size}` : `Goodwill ${good}%`;
  $('hGood').style.color = game.pick && game.pick.size ? 'var(--red)' : '';
  gm.style.width = good + '%';
  gm.style.background = good > 70 ? 'var(--green)' : good > 45 ? 'var(--amber)' : 'var(--red)';
  $('hCool').textContent = `Cooling ${game.S.heat}/${game.S.cap}`;
  const cm = $('mCool');
  cm.style.width =
    (game.S.cap ? Math.min(100, (game.S.heat / game.S.cap) * 100) : game.S.heat ? 100 : 0) + '%';
  cm.style.background = game.S.cool < 1 ? 'var(--red)' : 'var(--blue)';
  for (const b of bar.children) {
    const c = DEFS[b.dataset.k].c;
    b.classList.toggle('poor', !!c && game.S.money < c);
  }
}
// Draws each build-bar icon in the current theme.
export function paintToolIcons() {
  for (const b of bar.children) {
    const k = b.dataset.k,
      c = b.querySelector('canvas'),
      g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    g.scale(2, 2);
    g.translate(1, 1);
    if (k === 'sel' || k === 'del') theme.drawToolIcon(g, k);
    else theme.drawB(g, { t: k, d: 0, gpus: 6, ore: 'si', work: false }, 0, 0);
  }
}
function start() {
  $('splash').style.display = 'none';
  game.paused = false;
  updGoal();
  setTool('sel');
}

export function initUI() {
  for (const k of TOOLS) {
    const b = document.createElement('button');
    b.className = 'tool';
    b.dataset.k = k;
    const c = document.createElement('canvas');
    c.width = 68;
    c.height = 68;
    b.append(c);
    const s = document.createElement('span');
    s.textContent = DEFS[k].n;
    b.append(s);
    if (DEFS[k].c) {
      const e = document.createElement('em');
      e.textContent = '$' + DEFS[k].c;
      b.append(e);
    }
    b.onclick = () => setTool(k);
    bar.append(b);
  }
  $('rot').onclick = () => {
    game.rot = (game.rot + 1) % 4;
    $('rot').style.transform = `rotate(${game.rot * 90}deg)`;
  };
  $('spd').onclick = () => {
    game.speed = game.speed === 1 ? 2 : game.speed === 2 ? 4 : 1;
    $('spd').textContent = game.speed + '×';
  };
  $('mbtn').onclick = () => {
    game.paused = true;
    $('mStats').textContent =
      `Earned ${fmt(game.S.earned)} · ${game.S.made.gpu} GPUs built · ${game.S.installed} racked`;
    $('menu').style.display = 'flex';
  };
  $('mRes').onclick = () => {
    $('menu').style.display = 'none';
    game.paused = false;
  };
  $('mNew').onclick = () => {
    newGame();
    updGoal();
    selectB(null);
    $('menu').style.display = 'none';
    game.paused = false;
  };
  $('bNew').onclick = () => {
    newGame();
    start();
  };
  $('bCont').onclick = () => {
    if (load()) start();
  };
}
