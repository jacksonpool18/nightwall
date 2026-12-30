# Nightwall

A dark fantasy RTS for iPhone and Samsung/Android phones. Up to four players hold one keep for seven nights online; solo free play is endless.

    npm install
    npm start          # http://localhost:8080, solo and online
    npm test

| Where | What |
|---|---|
| `www/js/sim.js` | All rules: map, units, buildings, monsters, balance numbers |
| `www/js/render.js`, `art.js` | Drawing |
| `www/js/main.js` | Touch controls, menus, buttons |
| `www/js/tutorial.js` | The optional tutorial, step by step |
| `www/js/lessons.js` | The tutorial menu and its illustrated guides |
| `www/js/daily.js` | Login rewards, the daily challenge, stars and the streak |
| `www/js/skins.js` | Looks for the keep, walls and towers |
| `www/js/visuals.js` | The Visuals settings: presets and sliders |
| `www/js/net.js`, `server/server.js` | Online play. The server runs the match; phones only send orders |
| `test/balance.js` | `node test/balance.js 3 2`: a bot match on map 3 with 2 players |

## Web page

Every push to `main` puts `www/` on GitHub Pages (`.github/workflows/pages.yml`). `tools/pages.mjs` adds the worker that lets it run offline from a phone's home screen. In the repository's settings, Pages must have GitHub Actions as its source.

## Phone apps

1. Host `server/server.js` somewhere with HTTPS (it reads `PORT`) and put its address in `www/js/config.js`, for example `wss://your-server.example/play`. Solo works without this.
2. Choose your own app id in place of `com.example.nightwall` (`capacitor.config.json`, `android/`, `ios/`).
3. `npm run sync`, then `npx cap open android` (Android Studio) or `npx cap open ios` (Xcode, on a Mac).

## Copyright

Copyright (c) 2026 jacksonpool18. All rights reserved. Please do not reuse or republish this game without permission; see [LICENSE](LICENSE).
