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
| `www/js/net.js`, `server/server.js` | Online play. The server runs the match; phones only send orders |
| `test/balance.js` | `node test/balance.js 3 2`: a bot match on map 3 with 2 players |

## Phone apps

1. Host `server/server.js` somewhere with HTTPS (it reads `PORT`) and put its address in `www/js/config.js`, for example `wss://your-server.example/play`. Solo works without this.
2. Choose your own app id in place of `com.example.nightwall` (`capacitor.config.json`, `android/`, `ios/`).
3. `npm run sync`, then `npx cap open android` (Android Studio) or `npx cap open ios` (Xcode, on a Mac).
