# Spider Swarm VR

A small WebXR spider-survival game designed for GitHub Pages.

## Play / deploy
1. Put `index.html`, `game.js`, and `style.css` in the root of a GitHub repository.
2. In GitHub, open **Settings → Pages**.
3. Choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
4. Open the published HTTPS GitHub Pages URL in a WebXR-capable browser (for example, Quest Browser).
5. Press **Enter Game**, then press **Enter VR**.

## Controls
- **VR:** Aim a controller and press its trigger to fire.
- **Monkey movement:** Move a controller-hand against the floor or a nearby wall; pushing your hand away propels your viewpoint in the opposite direction (Gorilla-Tag-style arm locomotion).
- **Desktop fallback:** WASD to move, Space to hop, click to shoot.
- Buy weapon upgrades from the shop panel using points earned by defeating spiders.

## Game loop
Each defeated spider awards points and splits into two smaller spiders. Offspring become smaller and tougher-looking; splitting is capped after several generations to keep the swarm playable.

## Notes
- WebXR requires HTTPS; GitHub Pages provides HTTPS automatically.
- Three.js is loaded from jsDelivr, so the first load requires an internet connection.
- This is a starter prototype. Tune locomotion strength, weapon prices, and spider balance in `game.js`.
