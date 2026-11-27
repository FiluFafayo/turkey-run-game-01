// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and over (caught or
// escaped). Sound unlocks on the first gesture.
//
// ?seed=N fixes the farm. ?shot=start|play|kitchen|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot.

import { BEST_KEY, FIELD, STEP } from './config.js';
import { createWorldWithSeed } from './world.js';
import { EVENT_CAUGHT, EVENT_CORN, EVENT_ESCAPED, EVENT_HIT, EVENT_SPOTTED, EVENT_ZONE } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { drawHud } from './hud.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorldWithSeed(seed);
const renderer = createRenderer(canvas);
const audio = createAudio();

/** Fit the 1280x720 canvas into the window, keeping its shape, letterboxed. */
function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    const time = performance.now() / 1000;
    renderer.draw(world.state, scene.screen, scene.best, time);
    if (scene.screen === SCREEN_PLAY) {
      const ctx = canvas.getContext('2d');
      drawHud(ctx, world.state, false);
    }
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  const bootTime = last;

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    audio.click();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Three lives. Reach the gate.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    if (world.state.outcome === 'escaped') audio.escape();
    else audio.caught();
    announce(
      world.state.outcome === 'escaped'
        ? `Escaped! Score ${world.state.score}. Best ${best}.`
        : `Caught. Score ${world.state.score}. Best ${best}.`,
    );
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      audio.unlock();
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (actions & ACTION_CONFIRM) audio.unlock();
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // The title's backdrop: the farm idles, the turkey wanders, nothing scores.
      const t = performance.now() / 1000;
      const move = { x: Math.sin(t * 0.35) * 0.6, y: Math.cos(t * 0.27) * 0.6 };
      world.step(STEP, move, null, true);
      return;
    }
    const events = world.step(STEP, input.moveVector(), input.takeDashTarget(), false);
    if (events & EVENT_CORN) audio.corn();
    if (events & EVENT_SPOTTED) {
      audio.alarm();
      announce('Spotted! Run!');
    }
    if (events & EVENT_HIT) {
      audio.hit();
      audio.gobble();
      if (events & EVENT_CAUGHT) {
        endGame();
        return;
      }
      announce(world.state.lives === 1 ? 'Hit. One life left.' : `Hit. ${world.state.lives} lives left.`);
    }
    if (events & EVENT_ZONE) audio.zoneClear();
    if (events & EVENT_ESCAPED) {
      endGame();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    const time = (now - bootTime) / 1000;
    renderer.draw(world.state, screen, best, time);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawHud(canvas.getContext('2d'), world.state, audio.muted);
    }
  }

  // Leaving the tab pauses a running game rather than letting a farmer catch the
  // turkey unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Cranberry Hollow. Press Enter or click to run.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
