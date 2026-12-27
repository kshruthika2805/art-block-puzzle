ART BLOCK PUZZLE — WEBSITE EDITION
==================================

This folder contains a browser-based recreation of ART BLOCK PUZZLE.
It is not a direct conversion of the Kotlin/Jetpack Compose source. Android
screens and APIs have been recreated using HTML, CSS and JavaScript.

FILES
-----
index.html   Main page
style.css    Neon Galaxy responsive styling
script.js    Puzzle game, menus, challenges, rewards and local save logic

RUN ON YOUR WINDOWS COMPUTER
----------------------------
Option A — Python (recommended)
1. Extract ArtBlockPuzzle_Website.zip to a folder, for example Desktop\ArtBlockPuzzle_Website.
2. Open that folder in File Explorer.
3. Click the address bar, type powershell, and press Enter.
4. Run this command:
      py -m http.server 8000
5. Open Chrome and visit:
      http://localhost:8000
6. Keep the PowerShell window open while testing. Press Ctrl+C to stop the server.

Option B — VS Code Live Server
1. Open the extracted folder in VS Code.
2. Install the "Live Server" extension if it is not installed.
3. Right-click index.html and choose "Open with Live Server".

FEATURES IN THIS WEB VERSION
----------------------------
- Responsive Neon Galaxy home screen
- 10x10 block puzzle board with click/tap placement and drag placement
- Row/column clearing, score, combo, best score, coins and XP
- Bomb, row-clear and shuffle power-ups
- Pause, resume, restart and return-to-home flow
- Daily challenge with Easy/Medium/Hard, countdown, rewards and streak
- Daily treasure, level map, themes, block skins, missions and profile
- Local leaderboard and achievements
- Sound effects using browser audio and vibration on supported mobile browsers
- Saves progress in this browser using localStorage

IMPORTANT DIFFERENCES / LIMITATIONS
-----------------------------------
- This is a browser version, not an Android APK. It runs in Chrome, Edge,
  Firefox and mobile browsers.
- Progress is saved separately in each browser/device. It does not sync
  automatically with the Android app.
- The leaderboard is local to this browser; it is not an online global
  leaderboard. A server/database and accounts would be needed for that.
- Vibration is available only on browsers/devices that support the Vibration API.
- The Android raw music file is not included. To add background music, create
  an "assets" folder, copy your game_music.mp3 into it, then add an audio
  player in the website code (or ask for that integration).

PUBLISH ONLINE (GITHUB PAGES)
-----------------------------
1. Sign in to GitHub and create a new public repository, for example:
      art-block-puzzle
2. Upload index.html, style.css, script.js and README.txt to the repository root.
3. Open the repository's Settings → Pages.
4. Under Build and deployment, choose "Deploy from a branch".
5. Select the main branch and /(root), then Save.
6. Wait for GitHub Pages to publish and open the website URL shown there.

Keep all three website files in the same folder. Do not upload only index.html.
