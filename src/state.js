// Everything that changes while the game runs. Modules read and write through `game`.
export const game = {
  S: null, // the saved run: money, buildings, goals, power and cooling totals
  grid: null, // W*H tiles -> building or null
  terrain: null, // W*H tiles: 0 ground, 1 water, 2 silicon, 3 copper, 4 rock
  terrSeed: 0, // seed of the current map, for repainting it
  terrCv: null, // pre-rendered terrain
  cam: { x: 0, y: 0, z: 1 },
  tool: 'sel',
  rot: 0,
  speed: 1,
  paused: true,
  sel: null,
  hover: null,
  parts: [],
  floats: [],
  time: 0,
};
