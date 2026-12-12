# Route 217 · 雨の峠

[**Play in English**](https://art-vish.github.io/route-217/?lang=en) · [**Играть на русском**](https://art-vish.github.io/route-217/?lang=ru) · [**Download the offline HTML**](https://github.com/art-vish/route-217/releases/download/v1.0.0/Route-217-Play.html)

[![A patrol drone hovers above a rain-soaked mountain road under an amber streetlight.](docs/preview.jpg)](https://art-vish.github.io/route-217/)

It's 2:17 a.m. on a fictional mountain pass in Gunma, Japan. A storm has knocked out communications with five patrol drones. Get through three sectors with four shield cells. Each checkpoint restores your shield. If you run out, retry the current sector.

Route 217 started as a 20-second rain scene. In **Free roam**, the drones are gone. Switch off the flashlight, hide the HUD and listen to the rain in stereo.

## Controls

| Action | Keyboard and mouse |
| --- | --- |
| Move and look | WASD and mouse, or arrow keys to look |
| Run | Hold Shift while moving |
| Jump or crouch | Space or hold C |
| Aim | Hold right click or toggle with Q |
| Pulse | Left click or E |
| Flashlight | F |
| Sound | M |
| Toggle HUD | H |
| Pause | P or Esc |

If the cursor stays visible, drag to look around. Q and E work well on a trackpad. On touch screens, move with the left stick, push it to the edge to run and swipe to look. The reticle toggles aim and the bolt sends a pulse.

Use a browser with hardware acceleration and WebGL 2. The renderer needs floating-point color buffers. On a slower GPU, try **Settings → Graphics → Low**. Head bob and lightning flashes can be disabled separately. Brief flashes from impacts remain. Progress lasts for the current session.

## Run locally

Use a recent version of Node.js with npm. From the root of the checkout, run the following commands.

```sh
npm ci
npm start
```

Open [localhost](http://127.0.0.1:4217/). The development server bundles the modules on refresh. Set `PORT` to override the port.

| Command | Output |
| --- | --- |
| `npm run build` | A static site in `docs/`, with the runtime bundled into `index.html` |
| `npm run pack` | A standalone `Route-217-Play.html` containing the game, textures and audio |

GitHub Pages serves the **main** branch from **/docs**. After editing the source, run `npm run build` and commit the updated site alongside your changes. The WebP maps and rain loop in `docs/assets/` are used by both builds. No external asset host is needed.

## Inside the game

- `main.js`, `menu.js`, `locale.js`, `index.html` handle game state, the HUD and English/Russian menus.
- `motor.js` and `input.js` handle free movement, road boundaries, the camera and touch controls.
- `combat.js` contains the sector definitions, patrol behavior, checkpoint state and visual effects. `field.js` and `patrol.js` build the Kiri emitter and drones from geometry.
- `world.js`, `terrain.js` and `sign.js` build the road, guardrail, plants, signs and barriers.
- `renderer.js`, `shaders.js`, `shadows.js` and `weather.js` draw the wet road reflection, shadows, rain, fog and bloom. The distant mountains use a panorama and the roadside mirror uses a baked environment.
- `audio.js` combines a loop of synthesized rain with Web Audio cues. To regenerate the supplied rain loop, install the packages in `requirements.txt` and FFmpeg, then run `python3 rain.py`.

## Credits

Created by Artem Vishnya with Codex. The panorama and foliage textures were generated with ImageGen. Their prompts are in [images.json](images.json).

Surface textures from [Poly Haven](https://polyhaven.com/license) are CC0. The scene uses [Worn Asphalt](https://polyhaven.com/a/worn_asphalt), [Mossy Stone Wall](https://polyhaven.com/a/mossy_stone_wall), [Mossy Rock](https://polyhaven.com/a/mossy_rock), [Japanese Cedar Bark](https://polyhaven.com/a/japanese_cedar_bark) and [Leaves Forest Ground](https://polyhaven.com/a/leaves_forest_ground).

[Three.js](https://threejs.org/) r180 is distributed under the [MIT license](THREE-LICENSE.txt). The license is included in both builds.
