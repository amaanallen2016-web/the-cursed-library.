# The Cursed Library

A first-person horror game that runs in the browser. You are alone in a wrecked school library on a stormy night. Open the forbidden book, find three keys, and get out before Zozo reaches you.

## Play

Open `index.html` in a browser. There is nothing to install or build.

| | Computer | Phone |
|---|---|---|
| Move | WASD, or up/down arrows | Left stick |
| Run | Hold Shift | Hold the Run button |
| Look | Mouse, or left/right arrows | Drag the screen |
| Interact | E | Interact button |
| Flashlight | F | Flashlight button |
| Sound on or off | M | Button on the menu |

## Play with friends

Press **Create room** and share the code shown at the top right. Friends type it and press **Join**. Everyone shares the same book, keys and Zozo. The player who made the room has to stay in it. Rooms need internet: they connect directly between players and use the free public PeerJS service to find each other, so some school or office networks may block them.

## Put it online with GitHub Pages

1. Open **Settings → Pages** in this repository.
2. Under **Source** choose **Deploy from a branch**, then **main** and **/ (root)**, and save.
3. GitHub shows the address on the same page.

## Files

- `index.html`: the page, menus and on-screen text
- `world.js`: the library itself (room, bookcases, books, light)
- `sound.js`: rain, thunder, footsteps and Zozo's breathing, all generated in code
- `game.js`: rules, controls, Zozo, online rooms
- `vendor/`: [three.js](https://threejs.org) and [PeerJS](https://peerjs.com), both MIT licensed
