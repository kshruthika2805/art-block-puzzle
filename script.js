/* ART BLOCK PUZZLE — browser edition
   A web recreation of the user's Kotlin/Jetpack Compose game.
   Progress is saved locally in the browser with localStorage. */
'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const STORAGE_KEY = 'art_block_puzzle_web_v1';

const themes = [
  { name: 'Galaxy', emoji: '🌌', bg: '#100d2b', panel: '#211b48', block: '#9b7cff', accent: '#e1c7ff' },
  { name: 'Neon', emoji: '⚡', bg: '#090f18', panel: '#152333', block: '#00e5ff', accent: '#b7ff5b' },
  { name: 'Ocean', emoji: '🌊', bg: '#082b40', panel: '#124c67', block: '#43c6e8', accent: '#9af2ff' },
  { name: 'Sunset', emoji: '🌅', bg: '#381c3b', panel: '#5a2b48', block: '#ff9b75', accent: '#ffd18a' },
  { name: 'Nature', emoji: '🌿', bg: '#102d25', panel: '#1c4936', block: '#7ed69b', accent: '#d2ffad' }
];
const blockSkins = [
  { name: 'Cosmic', color: '#9b7cff', cost: 0 },
  { name: 'Candy', color: '#ff5c8a', cost: 80 },
  { name: 'Mint', color: '#00d4b8', cost: 120 },
  { name: 'Gold', color: '#ffb347', cost: 160 },
  { name: 'Ice', color: '#72b7ff', cost: 200 },
  { name: 'Silver', color: '#e6e6e6', cost: 250 }
];
const shapes = [
  [0, 1, 2, 3], [0, 10, 20, 30], [0, 1, 10, 11], [0, 1, 2, 11],
  [0, 10, 11, 12], [0, 1, 2, 10, 11], [0, 1, 11, 12], [0, 10, 20, 21],
  [0, 1, 2, 12, 22], [0, 1, 10, 20, 21]
];

function readSaved() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); }
  catch { return {}; }
}
const saved = readSaved();
const state = {
  screen: 'home', modal: '', menuOpen: false,
  themeIndex: clampInt(saved.themeIndex, 0, themes.length - 1, 0),
  skinIndex: clampInt(saved.skinIndex, 0, blockSkins.length - 1, 0),
  unlockedSkins: Array.isArray(saved.unlockedSkins) ? saved.unlockedSkins : [0],
  coins: num(saved.coins, 100), xp: num(saved.xp, 0), best: num(saved.best, 0), level: Math.max(1, num(saved.level, 1)),
  score: 0, board: Array(100).fill(0), pieces: [], selectedPiece: 0,
  combo: 0, blocksPlaced: num(saved.blocksPlaced, 0), linesCleared: num(saved.linesCleared, 0), gamesPlayed: num(saved.gamesPlayed, 0),
  leaderboard: Array.isArray(saved.leaderboard) ? saved.leaderboard : [],
  soundOn: saved.soundOn !== false, vibrationOn: saved.vibrationOn !== false,
  musicOn: saved.musicOn === true, missionClaimed: saved.missionClaimed === true,
  challengeDifficulty: saved.challengeDifficulty || 'Easy', challengeActive: false, challengeSecondsLeft: 0,
  challengeDeadline: 0, challengeStartBlocks: 0, challengeStartLines: 0, challengeStartScore: 0,
  challengeHistory: Array.isArray(saved.challengeHistory) ? saved.challengeHistory : [],
  challengeStreak: num(saved.challengeStreak, 0), lastChallengeDay: num(saved.lastChallengeDay, -1),
  dailyClaimDay: num(saved.dailyClaimDay, -1),
  gameOver: false, paused: false, message: '', gameStartedAt: 0, finishedDuration: 0,
  roundNewBest: false, linesAtGameStart: 0, dragPiece: -1, dragGhost: null
};

function num(value, fallback) { const n = Number(value); return Number.isFinite(n) ? n : fallback; }
function clampInt(value, min, max, fallback) { const n = Number(value); return Number.isInteger(n) ? Math.max(min, Math.min(max, n)) : fallback; }
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
function dayKey() { return Math.floor(Date.now() / 86400000); }
function save() {
  const payload = {
    themeIndex: state.themeIndex, skinIndex: state.skinIndex, unlockedSkins: state.unlockedSkins,
    coins: state.coins, xp: state.xp, best: state.best, level: state.level,
    blocksPlaced: state.blocksPlaced, linesCleared: state.linesCleared, gamesPlayed: state.gamesPlayed,
    leaderboard: state.leaderboard, soundOn: state.soundOn, vibrationOn: state.vibrationOn, musicOn: state.musicOn,
    missionClaimed: state.missionClaimed, challengeDifficulty: state.challengeDifficulty,
    challengeHistory: state.challengeHistory, challengeStreak: state.challengeStreak,
    lastChallengeDay: state.lastChallengeDay, dailyClaimDay: state.dailyClaimDay
  };
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(payload)); } catch (err) { console.warn('Could not save game progress', err); }
}
function currentTheme() { return themes[state.themeIndex] || themes[0]; }
function currentBlockColor() { return blockSkins[state.skinIndex]?.color || currentTheme().block; }
function themeCss() {
  const t = currentTheme();
  document.documentElement.style.setProperty('--block', currentBlockColor());
  document.documentElement.style.setProperty('--accent', t.accent);
}
function setMessage(text) { state.message = text; }

function dailyChallengeInfo() {
  const day = dayKey();
  const seed = day % 2000000000;
  const type = ['BLOCKS', 'LINES', 'SCORE'][((seed % 3) + 3) % 3];
  const variation = Math.floor(seed / 3) % 4;
  let target;
  if (state.challengeDifficulty === 'Medium') target = type === 'BLOCKS' ? 12 + variation : type === 'LINES' ? 4 + variation % 2 : 300 + variation * 25;
  else if (state.challengeDifficulty === 'Hard') target = type === 'BLOCKS' ? 20 + variation * 2 : type === 'LINES' ? 6 + variation % 2 : 600 + variation * 40;
  else target = type === 'BLOCKS' ? 5 + variation : type === 'LINES' ? 2 + variation % 2 : 120 + variation * 15;
  return { day, type, target, duration: state.challengeDifficulty === 'Medium' ? 150 : state.challengeDifficulty === 'Hard' ? 120 : 180 };
}
function challengeProgress() {
  const info = dailyChallengeInfo();
  if (info.type === 'BLOCKS') return state.blocksPlaced - state.challengeStartBlocks;
  if (info.type === 'LINES') return state.linesCleared - state.challengeStartLines;
  return state.score - state.challengeStartScore;
}
function challengeCompletedToday() {
  const d = dayKey();
  return state.challengeHistory.some(item => item.day === d && item.result === 'COMPLETED');
}
function rewardForDifficulty(difficulty = state.challengeDifficulty) {
  return difficulty === 'Hard' ? { coins: 150, xp: 60 } : difficulty === 'Medium' ? { coins: 100, xp: 40 } : { coins: 60, xp: 25 };
}

function playTone(kind = 'place') {
  if (!state.soundOn) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const tones = kind === 'bad' ? [170, 110] : kind === 'clear' ? [560, 760, 950] : [420, 520];
    oscillator.type = kind === 'bad' ? 'sawtooth' : 'sine';
    oscillator.frequency.setValueAtTime(tones[0], ctx.currentTime);
    if (tones[1]) oscillator.frequency.linearRampToValueAtTime(tones[1], ctx.currentTime + .09);
    gain.gain.setValueAtTime(.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(.08, ctx.currentTime + .015);
    gain.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + .18);
    oscillator.connect(gain); gain.connect(ctx.destination);
    oscillator.start(); oscillator.stop(ctx.currentTime + .19);
    oscillator.onended = () => ctx.close();
  } catch { /* Browser audio may require user interaction; gameplay still works. */ }
}
function vibrate(ms = 35) { if (state.vibrationOn && 'vibrate' in navigator) { try { navigator.vibrate(ms); } catch { /* unsupported browser */ } } }

function renderHeader() {
  $('#top-level').textContent = state.level;
  $('#top-coins').textContent = state.coins;
  themeCss();
}
function render() {
  renderHeader();
  const view = $('#view');
  const screens = {
    home: renderHome, game: renderGame, daily: renderDaily, levels: renderLevels,
    skins: renderSkins, missions: renderMissions, profile: renderProfile,
    themes: renderThemes, settings: renderSettings, leaderboard: renderLeaderboard,
    achievements: renderAchievements
  };
  view.innerHTML = (screens[state.screen] || renderHome)();
  renderModal();
}
function renderHome() {
  return `
    <section class="home-layout">
      <div class="shortcut-rail">
        <button class="shortcut" data-screen="profile">👤<small>PROFILE</small></button>
        <button class="shortcut" data-screen="levels">🗺️<small>LEVELS</small></button>
        <button class="shortcut" data-screen="settings">⚙️<small>SETTINGS</small></button>
      </div>
      <div class="home-center">
        <div class="logo-glyph">🧩</div>
        <h1 class="game-logo">ART <span>BLOCK</span></h1>
        <div class="logo-subtitle">PREMIUM PUZZLE</div>
        <div class="panel level-card">
          <div style="text-align:left"><div class="level-number">LEVEL ${state.level}</div><div class="sub">PERSONAL BEST · ${state.best} POINTS</div><div class="sub">⭐ ${state.xp} XP &nbsp; · &nbsp; 🪙 ${state.coins}</div></div>
          <div class="chest">🎁</div>
        </div>
        <div class="home-buttons">
          <button class="neon-button" data-action="play">▶ PLAY NOW</button>
          <button class="neon-button pink" data-action="daily">🎯 DAILY CHALLENGE</button>
        </div>
        <p class="muted" style="margin-top:18px">Place blocks • Clear lines • Build your galaxy</p>
      </div>
      <div class="shortcut-rail">
        <button class="shortcut" data-action="treasure">🎁<small>FREE GIFT</small></button>
        <button class="shortcut" data-screen="skins">🧱<small>SKINS</small></button>
        <button class="shortcut" data-screen="achievements">🏅<small>AWARDS</small></button>
        <button class="shortcut" data-action="menu">☰<small>MORE</small></button>
      </div>
    </section>`;
}
function pageHeader(title, subtitle = '') {
  return `<div class="page-toolbar"><button class="back-link" data-action="back">← BACK</button><span class="muted">🪙 ${state.coins}</span></div><h1 class="page-heading">${title}</h1>${subtitle ? `<p class="page-subtitle">${subtitle}</p>` : ''}`;
}
function renderGame() {
  const info = dailyChallengeInfo();
  const timeText = `${Math.floor(state.challengeSecondsLeft / 60)}:${String(state.challengeSecondsLeft % 60).padStart(2, '0')}`;
  const challengeLine = state.challengeActive ? `⏱ ${timeText} &nbsp; • &nbsp; ${challengeProgress()} / ${info.target} ${info.type}` : (state.message || 'DRAG A BLOCK TO THE BOARD');
  const cells = state.board.map((filled, index) => `<button class="cell ${filled ? 'filled' : ''}" data-cell="${index}" aria-label="Board cell ${index + 1}"></button>`).join('');
  const pieces = state.pieces.map((shape, index) => `<button class="piece-card ${state.selectedPiece === index ? 'selected' : ''}" data-piece="${index}" aria-label="Select block ${index + 1}">${piecePreview(shape)}</button>`).join('');
  return `<section class="game-layout">
    <div class="game-topline"><button class="back-link" data-action="pause">Ⅱ PAUSE</button><div class="game-title">ART <span style="color:var(--cyan)">BLOCK</span></div><div class="muted">🏆 ${state.best}</div></div>
    <div class="score-row"><div class="score-box"><small>SCORE</small><b>${state.score}</b></div><div class="score-box"><small>BEST</small><b>${state.best}</b></div><div class="score-box"><small>COMBO</small><b>${state.combo > 1 ? `×${state.combo}` : '—'}</b></div></div>
    <div class="challenge-strip" id="challenge-strip">${challengeLine}</div>
    <div class="board" id="game-board" role="grid" aria-label="Puzzle board">${cells}</div>
    <div class="game-tools">
      <button class="tool-button" data-power="bomb">💣 BOMB <small>50 🪙</small></button>
      <button class="tool-button" data-power="row">〰 ROW <small>35 🪙</small></button>
      <button class="tool-button" data-power="shuffle">🔀 MIX <small>40 🪙</small></button>
    </div>
    <div class="row-between" style="width:min(100%,510px);margin:12px auto 4px"><b style="font:700 11px Orbitron;letter-spacing:1px">YOUR BLOCKS</b><span class="muted">🪙 ${state.coins}</span></div>
    <div class="pieces-row">${pieces}</div>
    <p class="helper-text">Tap a piece, then tap the board — or drag a piece onto a cell.</p>
  </section>`;
}
function piecePreview(shape) {
  const maxRow = Math.max(...shape.map(v => Math.floor(v / 10)));
  const maxCol = Math.max(...shape.map(v => v % 10));
  let html = `<div class="piece-mini" style="grid-template-columns:repeat(${maxCol + 1},15px)">`;
  for (let r = 0; r <= maxRow; r++) for (let c = 0; c <= maxCol; c++) html += `<span class="piece-mini-cell ${shape.includes(r * 10 + c) ? '' : 'empty'}"></span>`;
  return html + '</div>';
}
function renderDaily() {
  const info = dailyChallengeInfo(); const reward = rewardForDifficulty();
  const history = state.challengeHistory.slice().sort((a,b) => b.day - a.day).slice(0,7);
  return `<section class="page-wrap">${pageHeader('🎁 DAILY CHALLENGE', 'A fresh puzzle objective every day.')}
    <div class="panel info-card" style="text-align:center">
      <div style="font-size:42px">🌟</div><h3>TODAY'S MISSION</h3>
      <div class="big-number">${info.target} ${info.type}</div>
      <p>${info.type === 'BLOCKS' ? 'Place blocks on the board' : info.type === 'LINES' ? 'Clear rows or columns' : 'Reach the target score'} before time runs out.</p>
      <div class="chips">${['Easy','Medium','Hard'].map(d => `<button class="chip ${state.challengeDifficulty === d ? 'active' : ''}" data-difficulty="${d}">${d}</button>`).join('')}</div>
      <div class="card-grid"><div class="panel info-card"><div class="big-number">${Math.floor(info.duration / 60)}:${String(info.duration % 60).padStart(2,'0')}</div><p>TIME LIMIT</p></div><div class="panel info-card"><div class="big-number">${reward.coins} 🪙</div><p>+ ${reward.xp} XP REWARD</p></div></div>
      <p>🔥 Challenge streak: <b>${state.challengeStreak} days</b></p>
      <div class="home-buttons"><button class="neon-button green" data-action="start-challenge" ${challengeCompletedToday() ? 'disabled' : ''}>${challengeCompletedToday() ? '✓ COMPLETED TODAY' : '▶ START CHALLENGE'}</button><button class="neon-button pink" data-action="treasure">🎁 DAILY TREASURE</button></div>
    </div>
    <div class="panel info-card" style="margin-top:14px"><h3>RECENT CHALLENGES</h3><div class="history-list">${history.length ? history.map(h => `<div class="history-row"><span>${new Date(h.day * 86400000).toLocaleDateString()} · ${escapeHtml(h.difficulty)} · ${escapeHtml(h.type)}</span><b class="${h.result === 'COMPLETED' ? 'good' : 'danger'}">${h.result}</b></div>`).join('') : '<p class="muted">No challenge history yet. Start today\'s mission!</p>'}</div></div>
  </section>`;
}
function renderLevels() {
  return `<section class="page-wrap">${pageHeader('🗺 LEVEL MAP', 'Complete puzzles to unlock new levels.')}<div class="level-grid">${Array.from({length:30},(_,i)=>i+1).map(n => `<button class="level-tile ${n <= state.level ? '' : 'locked'} ${n === state.level ? 'current' : ''}" data-level="${n}" ${n > state.level ? 'disabled' : ''}>${n <= state.level ? '⭐' : '🔒'}<br>${n}</button>`).join('')}</div></section>`;
}
function renderSkins() {
  return `<section class="page-wrap">${pageHeader('🧱 BLOCK SKINS', 'Choose a colour for your puzzle blocks.')}<div class="skin-grid">${blockSkins.map((s,i)=>{const unlocked=state.unlockedSkins.includes(i); return `<button class="panel skin-card" data-skin="${i}" style="border-color:${i===state.skinIndex ? s.color : 'rgba(168,121,255,.25)'}"><div class="skin-swatch" style="background:${s.color};color:${s.color}"></div><b>${s.name}</b><p class="muted">${i===state.skinIndex?'✓ EQUIPPED':unlocked?'TAP TO USE':`🔒 ${s.cost} 🪙`}</p></button>`;}).join('')}</div></section>`;
}
function renderMissions() {
  const progress = Math.min(state.blocksPlaced,10); const done = state.blocksPlaced >= 10 && state.linesCleared >= 1;
  return `<section class="page-wrap">${pageHeader('🏆 MISSIONS', 'Complete objectives and collect rewards.')}<div class="panel info-card"><div class="row-between"><h3>FIRST PUZZLE MASTER</h3><span>🪙 75 + ⭐ 25 XP</span></div><p>Place 10 blocks and clear at least 1 line.</p><div class="progress-track"><div class="progress-fill" style="width:${progress*10}%"></div></div><p class="muted">Blocks placed: ${progress}/10 &nbsp; · &nbsp; Lines cleared: ${state.linesCleared}/1</p><button class="neon-button green small" data-action="claim-mission" ${(!done || state.missionClaimed) ? 'disabled' : ''}>${state.missionClaimed?'✓ CLAIMED':done?'CLAIM REWARD':'IN PROGRESS'}</button></div>
    <div class="panel info-card" style="margin-top:12px"><h3>CAREER STATS</h3><p>🧱 ${state.blocksPlaced} blocks placed</p><p>〰 ${state.linesCleared} lines cleared</p><p>🎮 ${state.gamesPlayed} games played</p><p>🏆 ${state.best} best score</p></div></section>`;
}
function renderProfile() {
  return `<section class="page-wrap">${pageHeader('👤 PLAYER PROFILE', 'Your puzzle journey at a glance.')}<div class="panel info-card" style="text-align:center"><div style="font-size:60px">🧑‍🚀</div><h2 class="game-title">PUZZLE MASTER</h2><p class="muted">Level ${state.level} player</p><div class="card-grid"><div class="panel info-card"><div class="big-number">${state.xp}</div><p>EXPERIENCE XP</p></div><div class="panel info-card"><div class="big-number">${state.best}</div><p>BEST SCORE</p></div><div class="panel info-card"><div class="big-number">${state.coins}</div><p>COINS</p></div><div class="panel info-card"><div class="big-number">${state.level}</div><p>LEVEL</p></div></div></div></section>`;
}
function renderThemes() {
  return `<section class="page-wrap">${pageHeader('🎨 THEMES', 'Choose your favourite puzzle world.')}<div class="theme-grid">${themes.map((t,i)=>`<button class="panel theme-card" data-theme="${i}" style="background:${t.bg};border-color:${i===state.themeIndex?t.accent:'rgba(168,121,255,.25)'}"><div style="font-size:32px">${t.emoji}</div><h3>${t.name}</h3><p class="muted">${i===state.themeIndex?'✓ SELECTED':'TAP TO SELECT'}</p></button>`).join('')}</div></section>`;
}
function renderSettings() {
  return `<section class="page-wrap">${pageHeader('⚙ SETTINGS', 'Adjust your game experience.')}<div class="panel info-card">
    ${settingRow('🔊 Sound effects','soundOn',state.soundOn)}
    ${settingRow('📳 Vibration','vibrationOn',state.vibrationOn)}
    ${settingRow('🎵 Background music','musicOn',state.musicOn)}
    <p class="muted">Sound uses browser audio tones. Vibration is available only on supported mobile browsers.</p>
  </div></section>`;
}
function settingRow(label,key,value) { return `<div class="settings-row"><label for="setting-${key}">${label}</label><input class="toggle" type="checkbox" id="setting-${key}" data-setting="${key}" ${value?'checked':''}></div>`; }
function renderLeaderboard() {
  const scores = state.leaderboard.slice().sort((a,b)=>b-a).slice(0,10);
  return `<section class="page-wrap">${pageHeader('🥇 LEADERBOARD', 'Your best scores on this browser.')}<div class="panel info-card">${scores.length ? scores.map((s,i)=>`<div class="rank-row"><b class="rank-number">#${i+1}</b><span>${i===0?'👑 PLAYER':'🧩 PLAYER'}</span><b>${s} POINTS</b></div>`).join('') : '<p class="muted">Play a game to add your first score.</p>'}<p class="muted">This is a local leaderboard, not an online global ranking.</p></div></section>`;
}
function renderAchievements() {
  const items = [
    ['🌟','First Steps','Play your first puzzle',state.gamesPlayed>=1],
    ['💎','Score Hunter','Reach 1,000 points',state.best>=1000],
    ['🔥','Line Breaker','Clear 10 lines',state.linesCleared>=10],
    ['🧱','Builder','Place 100 blocks',state.blocksPlaced>=100],
    ['🎮','Dedicated Player','Play 10 games',state.gamesPlayed>=10],
    ['🌅','Daily Devotee','Reach a 3-day challenge streak',state.challengeStreak>=3],
    ['🎨','Collector','Unlock 4 block skins',state.unlockedSkins.length>=4]
  ];
  return `<section class="page-wrap">${pageHeader('🏅 ACHIEVEMENTS', 'Collect badges as you master the puzzle.')}<div class="card-grid">${items.map(([emoji,title,desc,unlocked])=>`<div class="panel info-card" style="opacity:${unlocked?1:.55}"><div style="font-size:32px">${emoji}</div><h3>${title} ${unlocked?'✓':'🔒'}</h3><p>${desc}</p><b class="${unlocked?'good':'muted'}">${unlocked?'UNLOCKED':'LOCKED'}</b></div>`).join('')}</div></section>`;
}

function renderModal() {
  const layer = $('#modal-layer'); let html = '';
  if (state.menuOpen) {
    const entries = [['🎁','Daily Challenge','daily'],['🗺️','Levels','levels'],['🧱','Block Skins','skins'],['🏆','Missions','missions'],['👤','Profile','profile'],['🎨','Themes','themes'],['⚙️','Settings','settings'],['🥇','Leaderboard','leaderboard'],['🏅','Achievements','achievements']];
    html = `<div class="modal-backdrop" data-backdrop="menu"><div class="modal-card"><h2 class="modal-title">🧩 GAME MENU</h2><div class="menu-grid">${entries.map(([e,n,s])=>`<button class="menu-item" data-screen="${s}"><span>${e}</span>${n}</button>`).join('')}</div><div class="modal-actions"><button class="neon-button cyan" data-action="close-menu">CLOSE</button></div></div></div>`;
  } else if (state.modal === 'pause') {
    html = `<div class="modal-backdrop"><div class="modal-card"><div style="font-size:42px">Ⅱ</div><h2 class="modal-title">PAUSED</h2><p class="modal-subtitle">${state.challengeActive?'DAILY CHALLENGE TIMER FROZEN':'YOUR PUZZLE IS SAVED'}</p><div class="modal-stats"><div class="modal-stat"><small>CURRENT SCORE</small><b>${state.score}</b></div><div class="modal-stat"><small>PERSONAL BEST</small><b>${state.best}</b></div></div><div class="modal-actions"><button class="neon-button cyan" data-action="resume">▶ RESUME</button><button class="neon-button" data-action="restart">↻ RESTART</button><button class="neon-button pink" data-action="quit">⌂ MAIN MENU</button></div></div></div>`;
  } else if (state.modal === 'gameover') {
    html = `<div class="modal-backdrop"><div class="modal-card"><div style="font-size:42px">💫</div><h2 class="modal-title">GAME OVER</h2><p class="modal-subtitle">${state.roundNewBest?'🏆 NEW PERSONAL BEST!':'GREAT PUZZLE SESSION'}</p><div class="modal-stats"><div class="modal-stat"><small>FINAL SCORE</small><b>${state.score}</b></div><div class="modal-stat"><small>BEST SCORE</small><b>${state.best}</b></div><div class="modal-stat"><small>LINES CLEARED</small><b>${state.linesCleared-state.linesAtGameStart}</b></div><div class="modal-stat"><small>TIME PLAYED</small><b>${formatTime(state.finishedDuration)}</b></div></div><div class="modal-actions"><button class="neon-button cyan" data-action="play-again">↻ PLAY AGAIN</button><button class="neon-button pink" data-action="quit">⌂ HOME</button></div></div></div>`;
  } else if (state.modal === 'treasure') {
    const claimed = state.dailyClaimDay === dayKey();
    html = `<div class="modal-backdrop"><div class="modal-card"><div style="font-size:45px">🎁</div><h2 class="modal-title">DAILY TREASURE</h2><p class="modal-subtitle">${claimed?'You have already claimed today\'s treasure. Come back tomorrow!':'Claim 30 free coins and 5 XP for your puzzle adventure!'}</p><div class="modal-actions"><button class="neon-button ${claimed?'cyan':'green'}" data-action="claim-treasure" ${claimed?'disabled':''}>${claimed?'✓ ALREADY CLAIMED':'CLAIM +30 🪙'}</button><button class="back-link" data-action="close-modal">LATER</button></div></div></div>`;
  } else if (state.modal === 'notice') {
    html = `<div class="modal-backdrop"><div class="modal-card"><h2 class="modal-title">ART BLOCK</h2><p class="modal-subtitle">${escapeHtml(state.message)}</p><div class="modal-actions"><button class="neon-button cyan" data-action="close-modal">OK</button></div></div></div>`;
  }
  layer.innerHTML = html;
}
function formatTime(seconds) { return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`; }

function randomShape() { return shapes[Math.floor(Math.random() * shapes.length)].slice(); }
function newGame() {
  state.gamesPlayed++;
  state.board = Array(100).fill(0); state.pieces = [randomShape(), randomShape(), randomShape()];
  state.selectedPiece = 0; state.score = 0; state.combo = 0; state.gameOver = false;
  state.gameStartedAt = Date.now(); state.finishedDuration = 0; state.roundNewBest = false;
  state.linesAtGameStart = state.linesCleared; state.message = ''; state.paused = false; state.modal = '';
  state.screen = 'game'; save(); render();
}
function startDailyChallenge() {
  if (challengeCompletedToday()) { state.message = 'You already completed today\'s challenge!'; state.modal = 'notice'; renderModal(); return; }
  const info = dailyChallengeInfo();
  state.challengeActive = true; state.challengeSecondsLeft = info.duration;
  state.challengeDeadline = Date.now() + info.duration * 1000;
  state.challengeStartBlocks = state.blocksPlaced; state.challengeStartLines = state.linesCleared; state.challengeStartScore = 0;
  state.challengeCompleted = false; newGame();
}
function finishDailyChallenge(success) {
  if (!state.challengeActive) return;
  const info = dailyChallengeInfo();
  state.challengeActive = false;
  const result = success ? 'COMPLETED' : 'FAILED';
  const already = state.challengeHistory.some(h => h.day === info.day && h.result === 'COMPLETED');
  state.challengeHistory.push({ day: info.day, difficulty: state.challengeDifficulty, type: info.type, result });
  if (success && !already) {
    const reward = rewardForDifficulty(); state.coins += reward.coins; state.xp += reward.xp;
    if (state.lastChallengeDay === info.day - 1) state.challengeStreak++;
    else if (state.lastChallengeDay !== info.day) state.challengeStreak = 1;
    state.lastChallengeDay = info.day;
    state.message = `🏆 DAILY CHALLENGE COMPLETE! +${reward.coins} coins, +${reward.xp} XP`;
  } else state.message = '⏰ TIME UP! Try again tomorrow.';
  save();
}
function canPlace(shape, position, board = state.board) {
  if (!Number.isInteger(position) || position < 0 || position > 99) return false;
  return shape.every(offset => {
    const row = Math.floor(position / 10) + Math.floor(offset / 10);
    const col = position % 10 + offset % 10;
    return row >= 0 && row < 10 && col >= 0 && col < 10 && board[row * 10 + col] === 0;
  });
}
function hasMove(board = state.board, pieces = state.pieces) {
  return pieces.some(shape => Array.from({length:100},(_,i)=>i).some(pos=>canPlace(shape,pos,board)));
}
function updateBest() {
  if (state.score > state.best) { state.best = state.score; state.roundNewBest = true; }
}
function placePiece(position) {
  if (state.gameOver || state.paused || state.modal === 'pause' || state.selectedPiece < 0 || !state.pieces[state.selectedPiece]) return;
  const shape = state.pieces[state.selectedPiece];
  if (!canPlace(shape, position)) { state.message = 'That block does not fit there!'; playTone('bad'); vibrate(60); render(); return; }
  const updated = state.board.slice(); state.blocksPlaced++;
  shape.forEach(offset => { const row = Math.floor(position/10)+Math.floor(offset/10); const col = position%10+offset%10; updated[row*10+col] = 1; });
  let lines = 0; const removed = new Set();
  for (let r=0;r<10;r++) if (Array.from({length:10},(_,c)=>updated[r*10+c]).every(v=>v!==0)) { for(let c=0;c<10;c++){removed.add(r*10+c);updated[r*10+c]=0;} lines++; }
  for (let c=0;c<10;c++) if (Array.from({length:10},(_,r)=>updated[r*10+c]).every(v=>v!==0)) { for(let r=0;r<10;r++){ if(updated[r*10+c]!==0){removed.add(r*10+c);updated[r*10+c]=0;} } lines++; }
  state.board = updated;
  if (lines > 0) {
    state.linesCleared += lines; state.combo++;
    const multiplier = Math.min(state.combo,5); const bonus = lines * 10 * multiplier;
    state.score += shape.length + bonus; state.coins += lines * 5 * multiplier; state.xp += lines * 10;
    state.message = `🔥 ${lines} LINE${lines>1?'S':''}! COMBO ×${multiplier}  +${bonus}`;
    playTone('clear'); vibrate(75);
  } else { state.combo = 0; state.score += shape.length; state.message = `+${shape.length} points`; playTone('place'); vibrate(30); }
  state.pieces.splice(state.selectedPiece,1);
  if (state.pieces.length === 0) { state.pieces = [randomShape(),randomShape(),randomShape()]; state.selectedPiece = 0; }
  else { state.pieces.push(randomShape()); state.selectedPiece = Math.min(state.selectedPiece,state.pieces.length-1); }
  updateBest();
  if (state.xp >= state.level * 100) { state.level++; state.coins += 25; state.message = '⭐ LEVEL UP! +25 coins'; }
  if (state.challengeActive) {
    const info = dailyChallengeInfo();
    const progress = info.type === 'BLOCKS' ? state.blocksPlaced - state.challengeStartBlocks : info.type === 'LINES' ? state.linesCleared - state.challengeStartLines : state.score - state.challengeStartScore;
    if (progress >= info.target) finishDailyChallenge(true);
  }
  save();
  if (!hasMove()) {
    state.gameOver = true; state.finishedDuration = Math.max(0,Math.floor((Date.now()-state.gameStartedAt)/1000));
    state.leaderboard = [...state.leaderboard,state.score].sort((a,b)=>b-a).slice(0,10);
    if (state.challengeActive) finishDailyChallenge(false);
    state.modal = 'gameover'; save();
  }
  render();
}
function usePowerUp(type) {
  if (state.modal || state.paused) return;
  const cost = type === 'bomb' ? 50 : type === 'row' ? 35 : 40;
  if (state.coins < cost) { state.message='Not enough coins!'; playTone('bad'); render(); return; }
  if (type === 'bomb') { const next=state.board.slice(); for(let r=3;r<=5;r++)for(let c=3;c<=5;c++)next[r*10+c]=0;state.board=next;state.message='💣 Central area cleared!'; }
  else if (type === 'row') { let row=0,best=-1; for(let r=0;r<10;r++){let count=0;for(let c=0;c<10;c++)if(state.board[r*10+c])count++;if(count>best){best=count;row=r;}} const next=state.board.slice();for(let c=0;c<10;c++)next[row*10+c]=0;state.board=next;state.message=`〰 Row ${row+1} cleared!`; }
  else { state.pieces=[randomShape(),randomShape(),randomShape()];state.selectedPiece=0;state.message='🔀 Blocks shuffled!'; }
  state.coins -= cost; save(); playTone('clear'); render();
}
function pauseGame() {
  if (state.screen !== 'game' || state.gameOver || state.modal === 'pause') return;
  if (state.challengeActive) state.challengeSecondsLeft = Math.max(0,Math.ceil((state.challengeDeadline-Date.now())/1000));
  state.paused = true; state.modal = 'pause'; renderModal();
}
function resumeGame() {
  if (state.challengeActive) state.challengeDeadline = Date.now() + state.challengeSecondsLeft * 1000;
  state.paused = false; state.modal = ''; render();
}
function quitToHome() {
  if (state.challengeActive) finishDailyChallenge(false);
  state.modal=''; state.paused=false; state.challengeActive=false; state.screen='home'; save(); render();
}
function restartGame() {
  if (state.challengeActive) { const info=dailyChallengeInfo(); state.challengeSecondsLeft=info.duration;state.challengeDeadline=Date.now()+info.duration*1000;state.challengeStartBlocks=state.blocksPlaced;state.challengeStartLines=state.linesCleared;state.challengeStartScore=0; }
  newGame();
}
function startPlay() { state.challengeActive=false; newGame(); }
function goScreen(screen) { state.menuOpen=false; state.modal=''; state.screen=screen; render(); }

// Global browser timer. The deadline is frozen while the pause dialog is visible.
setInterval(() => {
  if (!state.challengeActive || state.screen !== 'game' || state.paused || state.modal === 'pause') return;
  const remaining = Math.max(0,Math.ceil((state.challengeDeadline-Date.now())/1000));
  if (remaining !== state.challengeSecondsLeft) {
    state.challengeSecondsLeft=remaining;
    const strip=$('#challenge-strip'); if (strip) { const info=dailyChallengeInfo(); strip.textContent=`⏱ ${formatTime(remaining)}  •  ${challengeProgress()} / ${info.target} ${info.type}`; }
  }
  if (remaining<=0) { finishDailyChallenge(false); render(); }
},250);

function action(name) {
  switch(name) {
    case 'play': startPlay(); break;
    case 'daily': goScreen('daily'); break;
    case 'menu': state.menuOpen=true; renderModal(); break;
    case 'close-menu': state.menuOpen=false; renderModal(); break;
    case 'back': if(state.screen==='game') pauseGame(); else goScreen('home'); break;
    case 'pause': pauseGame(); break;
    case 'resume': resumeGame(); break;
    case 'restart': restartGame(); break;
    case 'quit': quitToHome(); break;
    case 'play-again': if(state.challengeActive){const info=dailyChallengeInfo();state.challengeSecondsLeft=info.duration;state.challengeDeadline=Date.now()+info.duration*1000;state.challengeStartBlocks=state.blocksPlaced;state.challengeStartLines=state.linesCleared;state.challengeStartScore=0;} newGame(); break;
    case 'start-challenge': startDailyChallenge(); break;
    case 'treasure': state.modal='treasure'; renderModal(); break;
    case 'close-modal': state.modal=''; renderModal(); break;
    case 'claim-treasure': if(state.dailyClaimDay!==dayKey()){state.coins+=30;state.xp+=5;state.dailyClaimDay=dayKey();save();}state.modal='';render();break;
    case 'claim-mission': if(!state.missionClaimed && state.blocksPlaced>=10 && state.linesCleared>=1){state.coins+=75;state.xp+=25;state.missionClaimed=true;save();state.message='Mission reward claimed!';}render();break;
  }
}

let suppressNextClick = false;
document.addEventListener('click', event => {
  if (suppressNextClick) { suppressNextClick = false; event.preventDefault(); return; }
  const actionEl = event.target.closest('[data-action]');
  if (actionEl) { action(actionEl.dataset.action); return; }
  const screenEl = event.target.closest('[data-screen]');
  if (screenEl) { goScreen(screenEl.dataset.screen); return; }
  const difficultyEl = event.target.closest('[data-difficulty]');
  if (difficultyEl) { state.challengeDifficulty=difficultyEl.dataset.difficulty;save();render();return; }
  const themeEl = event.target.closest('[data-theme]');
  if (themeEl) { state.themeIndex=Number(themeEl.dataset.theme);save();render();return; }
  const skinEl = event.target.closest('[data-skin]');
  if (skinEl) {
    const i=Number(skinEl.dataset.skin); const skin=blockSkins[i];
    if(state.unlockedSkins.includes(i)){state.skinIndex=i;save();render();}
    else if(state.coins>=skin.cost){state.coins-=skin.cost;state.unlockedSkins.push(i);state.skinIndex=i;save();render();}
    else {state.message=`You need ${skin.cost} coins to unlock this skin.`;state.modal='notice';renderModal();}
    return;
  }
  const levelEl=event.target.closest('[data-level]');
  if(levelEl && !levelEl.disabled){state.level=Number(levelEl.dataset.level);save();startPlay();return;}
  const powerEl=event.target.closest('[data-power]'); if(powerEl){usePowerUp(powerEl.dataset.power);return;}
  const pieceEl=event.target.closest('[data-piece]'); if(pieceEl){state.selectedPiece=Number(pieceEl.dataset.piece);render();return;}
  const cellEl=event.target.closest('[data-cell]'); if(cellEl){placePiece(Number(cellEl.dataset.cell));return;}
  if(event.target.matches('[data-backdrop="menu"]')){state.menuOpen=false;renderModal();}
});
$('#app').addEventListener('change', event => {
  const setting=event.target.dataset.setting; if(!setting)return;
  state[setting]=event.target.checked;save();
});

// Pointer-based drag support for mouse, stylus and touch.
let pointerPiece = -1;
document.addEventListener('pointerdown', event => {
  const piece=event.target.closest('[data-piece]');
  if(!piece || state.screen!=='game' || state.modal || state.paused)return;
  event.preventDefault();
  pointerPiece=Number(piece.dataset.piece); state.selectedPiece=pointerPiece;
  try { piece.setPointerCapture(event.pointerId); } catch {}
});
document.addEventListener('pointerup', event => {
  if(pointerPiece<0)return;
  event.preventDefault();
  const target=document.elementFromPoint(event.clientX,event.clientY);
  const cell=target?.closest?.('[data-cell]');
  const wasSelected=pointerPiece; pointerPiece=-1;
  suppressNextClick = true;
  setTimeout(() => { suppressNextClick = false; }, 250);
  if(cell && wasSelected===state.selectedPiece) placePiece(Number(cell.dataset.cell));
  else if(state.screen==='game') render();
});

// Escape and browser Back are routed into the in-game pause menu.
document.addEventListener('keydown', event => {
  if(event.key==='Escape' && state.screen==='game' && !state.modal){event.preventDefault();pauseGame();}
});
window.addEventListener('popstate', () => {
  if(state.screen==='game' && state.modal==='pause'){resumeGame();history.pushState({artBlock:true},'', '#game');}
  else if(state.screen==='game' && !state.modal){pauseGame();history.pushState({artBlock:true},'', '#game');}
  else {goScreen('home');history.pushState({artBlock:true},'', '#home');}
});
history.replaceState({artBlock:true},'', '#home');
history.pushState({artBlock:true},'', '#home-app');

render();
