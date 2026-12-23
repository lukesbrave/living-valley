# The Living Valley

**[Explore the valley](https://lukesbrave.github.io/living-valley/)** · [Walk into Bellwick](https://lukesbrave.github.io/living-valley/?walk=bellwick) · [Fly down the river](https://lukesbrave.github.io/living-valley/?spot=river) · [Field guide](FIELD-GUIDE.md)

[![A bird’s-eye view of the valley, its villages and coast](docs/valley.jpg)](https://lukesbrave.github.io/living-valley/)

A walkable miniature countryside built with Blender and Three.js. Watch a cottage come together room by room, then head out the front gate. You can follow the baker to market, walk the lanes between six villages or take the river from its mountain lake to the fishing boats at Duck Dock.

Everything runs in one WebGL 2 scene. The villagers keep their own schedules, the light changes through the day and a passing shower sends people looking for shelter. The world runs locally in your browser with no account, server-side simulation or API key.

## First visit

Open the **folded map** in the upper left to choose a trip. Try the binoculars for hidden corners. On a phone, pinch to zoom, drag to look around and tap a signpost to follow a lane.

| What you want to do | Controls |
| --- | --- |
| Watch a cottage build | Pick one of the four icons or press 1–4. R replays the local build. Home restarts at the green. |
| See the entire valley | Press M. Tap a village to fly in or a trade marker to ride with a delivery. |
| Move the camera | Drag to pan, scroll to zoom, right-drag to orbit. On touch, twist two fingers to orbit. |
| Land or take off | Press F or use the folded map. |
| Walk | Tap the ground, hold to walk forward or use WASD. Shift moves faster. Q and E turn. |
| Take the scenic route | N follows the next lane. T follows a van. G visits hidden spots. J follows the river. Drag to take over. |
| Change the day | L changes the light. V changes the weather. P pauses and resumes. |

Use a browser with graphics acceleration enabled. The system’s reduced motion setting makes camera changes immediate and pauses ambient animation.

## Run your own copy

The ready-to-serve site is in [docs](docs). Open `docs/index.html` directly or serve it with Python 3.

```sh
git clone https://github.com/lukesbrave/living-valley.git
cd living-valley
python3 -m http.server 4387 --bind 127.0.0.1 --directory docs
```

Visit [localhost on port 4387](http://127.0.0.1:4387/). You can host the contents of `docs/` on any static web server. The checked-in exports let you start without installing Blender.

## Change the world

Use Node.js 22 or newer and npm. The build bundles the editable JavaScript into `docs/green.js`.

```sh
npm ci
npm run build
npm test
npm start
```

Run `npm run build` again after editing scene code and refresh the page. To make a single portable file, run `npm run offline` and open `tmp/roam/Living-Valley.html`.

| To change | Start here |
| --- | --- |
| Cottage parts, interiors and build order | [Cottages](studio/cottages.py), [rooms](studio/rooms.py), [export timing](studio/roam/export.py) |
| Landscape and village positions | [County](studio/roam/county.js), [terrain](studio/roam/landforms.js), [water](studio/roam/watershed.js) |
| Villagers, routes and deliveries | [Daily routines](studio/roam/routines.js), [lanes](studio/roam/lanes.js), [trade](studio/roam/trade.js) |
| Camera, controls and tours | [Movement](studio/roam/move.js), [walking](studio/roam/walk.js), [river flight](studio/roam/river-tour.js) |
| Light and depth of field | [Materials](studio/roam/materials.js), [lighting](studio/roam/light.js), [optics](studio/roam/optics.js) |
| Buttons and guide | [HTML](docs/index.html), [CSS](docs/field.css), [actions](studio/roam/guide.js) |

### Rebuild the models

For geometry edits, run these commands at the repository root with Blender 4.5 on your path and npm dependencies installed. The Blender scripts generate the pose library and miniature geometry. The bake builds the interior and exterior light fields and the paths from the road to doorsteps.

```sh
blender -b --factory-startup --python-exit-code 1 -P studio/roam/carriers.py
blender -b --factory-startup -t 6 --python-exit-code 1 -P studio/hamlet.py -- roam 960 1
npm run bake
npm run build
```

### Check your changes

`npm test` checks walking routes, vehicle clearance, daily routines, windmill rotation and the river. For the browser tests, use a machine with WebGL 2 available.

```sh
npx playwright install chromium webkit
npm run test:browser
npm run test:guide
```

The browser checks cover desktop Chromium and a phone-sized WebKit viewport with touch. Set `FOLD_URL` to test a hosted copy. Screenshots go to `tmp/roam/`.

## Licence

The original code, models and artwork are available under the [MIT licence](LICENSE). The bundled renderer includes [Three.js](docs/three.LICENSE.txt) under its own MIT notice. Keep both notices when redistributing the site.
