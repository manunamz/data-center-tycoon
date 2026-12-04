# <img src="logo/logo.svg" width="32" height="32" alt="" align="top"> Data Center Tycoon

[![underhood: no magic](https://underhood-badge.netlify.app/badges/code-only.svg)](https://underhood-badge.netlify.app)

[![Cover art: a sprawling industrial data center at night, with rows of server racks glowing green and blue, cooling towers venting steam, blue coolant pipes, robot arms, a freight train, and a lake with outflow pipes](media/data-center-tycoon.jpeg)](https://unitedcompute.ai)

(image [src](https://x.com/yachty66/status/2128097877909999855); also see: [unitedcompute.ai](https://unitedcompute.ai))

Mine silicon and copper, fab wafers and wire, assemble GPUs, and rack them up. Keep the lights on and the chips cool.

A top-down factory sim on one canvas, playable with touch or mouse. It started as a single-file Claude artifact.

[![Trailer: from the title screen, a gas turbine goes down, drills on silicon and copper feed merging belts into a wafer fab and GPU assembler, and a server rack fills under cooling units. A hyperscale hall of racks, chillers and turbines runs at 4× as the camera pulls back over the lake. Then protestors with signs picket the turbines; one tap and Hear them out sends them home, and two Community Parks go down. A switch from the Industrial theme to Neon Grid, and the logo.](media/demo.webp)](media/demo.mp4)

## Run it

```sh
yarn
yarn dev            # http://localhost:5420
```

`yarn build` writes a static site to `dist/`, and `yarn preview` serves it on 5421.

## Deploying

`netlify.toml` deploys it to Netlify as a static site: Netlify runs `yarn build` and publishes `dist/` (about 50 KB) with security headers. There are no functions and no environment variables to set. Connect the repo in Netlify and it picks up the rest.

## Playing

- Pick a building in the bar, then tap the map to place it. Machines push their output the way the arrow points.
- Drag with **Conveyor** to lay belts. Drag with **Select** (or two fingers) to pan; pinch or wheel to zoom.
- The chain: **Ore Drill** on ore → **Wafer Fab** (silicon → wafer, copper → 2 wire) → **GPU Assembler** (1 wafer + 2 wire → GPU) → **Server Rack** (8 GPUs, $2/s each). An **Export Dock** sells anything you send it.
- Racks only earn at full speed with enough **power** (Solar, Gas Turbine) and **cooling** (CRAC, Lake Chiller, which has to touch the lake).
- The town has opinions. Gas turbines upset it most, lake chillers some, racks a little; solar not at all. The **Goodwill** meter shows how it feels, and when it sours, protestors walk in with signs and picket those buildings. A picketed building (two or more people around it) shuts down until you tap a protestor and **hear them out**, which costs $60 a head and buys you some time. **Community Parks** calm the town for good.
- Keys: R rotate, Q / Esc back to Select, T switch theme, 1–9 pick a tool, right-drag pan.
- Two looks: **Industrial**, a night-shift factory floor, and **Neon Grid**, the same machines after dark: graphite bodies with cyan trim and glowing windows on a black floor ruled with faint light lines. Switch with ◐ in the top bar, the Theme button on the title screen, or T.

The game saves to this browser's localStorage every 8 seconds and when the page closes, and remembers the theme.

## How it's put together

Plain JavaScript modules, built with Vite. No framework.

- `src/config.js`: tile size, map size, items, building stats (`DEFS`), the tool bar order and the objectives.
- `src/state.js`: the one mutable `game` object. `game.S` is the run that gets saved.
- `src/world.js`: seeded map generation and the pre-rendered terrain.
- `src/sim.js`: placing and removing buildings, and `step(dt)`, the fixed-step simulation.
- `src/protest.js`: the town's unrest, protestors arriving and picketing, and hearing them out.
- `src/draw.js`: the per-frame map render: buildings, belt items, status icons, the placement ghost.
- `src/theme.js` picks the theme. `src/themes/sprites.js` draws every building, item, terrain tile and tool icon from a palette; `src/themes/industrial.js` and `src/themes/grid.js` are those palettes plus the overlay colours. The page chrome follows through CSS variables on `<html data-theme>`.
- `src/ui.js`, `src/input.js`, `src/save.js`: HUD and menus, pointer and keyboard input, autosave.
- `src/main.js`: wires it up and runs the loop.
- `logo/logo.svg` is the logo and favicon. `media/` holds the cover art, the demo video and its looping preview.

## License

[MIT](LICENSE)
