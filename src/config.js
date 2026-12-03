// Tunables, items, buildings, tools and objectives.
import { game } from './state.js';

export const T = 32,
  W = 64,
  H = 44,
  DX = [1, 0, -1, 0],
  DY = [0, 1, 0, -1],
  BELT_SPD = 1.6,
  RATE = 2;

export const ITEMS = {
  si: { n: 'Silicon ore', c: '#a9bccf', v: 1 },
  cu: { n: 'Copper ore', c: '#d9823b', v: 1 },
  wafer: { n: 'Wafer', c: '#7ad7ff', v: 4 },
  wire: { n: 'Copper wire', c: '#ffb35c', v: 2 },
  gpu: { n: 'GPU', c: '#3ddc84', v: 25 },
};
export const DEFS = {
  sel: { n: 'Select', d: 'Tap a building to inspect it. Drag to pan.' },
  belt: {
    n: 'Conveyor',
    c: 3,
    d: 'Drag to lay belts. Items flow along the chevrons.',
  },
  miner: {
    n: 'Ore Drill',
    c: 60,
    p: 2,
    dir: 1,
    d: 'Place on silicon (blue) or copper (orange) ore.',
  },
  fab: {
    n: 'Wafer Fab',
    c: 100,
    p: 3,
    dir: 1,
    d: 'Silicon → Wafer · Copper → 2 Wire',
  },
  asm: {
    n: 'GPU Assembler',
    c: 180,
    p: 5,
    dir: 1,
    d: '1 Wafer + 2 Wire → GPU',
  },
  rack: {
    n: 'Server Rack',
    c: 250,
    p: 1,
    dir: 1,
    d: 'Holds 8 GPUs, earns $2/s each. Passes extras forward.',
  },
  dock: {
    n: 'Export Dock',
    c: 80,
    d: 'Sells anything delivered to it. GPUs fetch $25.',
  },
  solar: { n: 'Solar Array', c: 80, s: 4, d: '+4 MW of power.' },
  plant: { n: 'Gas Turbine', c: 600, s: 40, d: '+40 MW of power. The town hates the fumes.' },
  ac: {
    n: 'CRAC Unit',
    c: 70,
    cool: 3,
    d: '+3 cooling. Each racked GPU makes 1 heat.',
  },
  pump: {
    n: 'Lake Chiller',
    c: 300,
    cool: 18,
    d: '+18 cooling. Must touch water. The town worries about its lake.',
  },
  park: {
    n: 'Community Park',
    c: 150,
    d: 'Calms the town. Each park offsets about one and a half gas turbines of unrest.',
  },
  del: {
    n: 'Bulldoze',
    d: 'Tap or drag to remove. Refunds half (belts fully).',
  },
};
export const TOOLS = [
  'sel',
  'belt',
  'miner',
  'fab',
  'asm',
  'rack',
  'dock',
  'solar',
  'plant',
  'ac',
  'pump',
  'park',
  'del',
];
export const GOALS = [
  {
    t: 'Build a Solar Array — machines need power',
    ok: () => game.S.sup > 0,
    r: 80,
  },
  {
    t: 'Place an Ore Drill on ore, facing a belt',
    ok: () => game.S.bld.some((b) => b.t === 'miner'),
    r: 100,
  },
  {
    t: 'Belt ore into a Wafer Fab and make a Wafer',
    ok: () => game.S.made.wafer > 0,
    r: 150,
  },
  {
    t: 'Feed 1 Wafer + 2 Wire into a GPU Assembler',
    ok: () => game.S.made.gpu > 0,
    r: 250,
  },
  {
    t: 'Install a GPU in a Server Rack',
    ok: () => game.S.installed > 0,
    r: 300,
  },
  {
    t: 'Reach 8 PF of compute (power + cooling!)',
    ok: () => game.S.comp >= 8,
    r: 800,
  },
  { t: 'Reach 40 PF of compute', ok: () => game.S.comp >= 40, r: 3000 },
  {
    t: 'Keep the peace: hear out protestors or build a Community Park',
    ok: () => game.S.appeased > 0 || game.S.bld.some((b) => b.t === 'park'),
    r: 1000,
  },
  {
    t: 'Earn $100,000 total — become a hyperscaler',
    ok: () => game.S.earned >= 1e5,
    r: 0,
  },
];
