/**
 * Background music, synthesized live with Web Audio: no sound files and no libraries.
 * Loaded before script.js; reads its CONFIG and state at run time.
 * The menu plays only pads and plucks. Driving brings in the bass, drums, and melody.
 */

const music = {
  ctx: null, // created on the first click or key press, as browsers require
  timer: 0,
  step: 0,
  nextTime: 0,
};

const noteHz = (midi) => 440 * 2 ** ((midi - 69) / 12);

/**
 * Build the mixer once: plucks and lead share an echo, and the band bus fades with the game state.
 */
function createMusicGraph() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return false;
  const ac = new AudioCtx();
  const bus = (gain, to) => {
    const node = ac.createGain();
    node.gain.value = gain;
    node.connect(to);
    return node;
  };
  const limiter = ac.createDynamicsCompressor();
  limiter.connect(ac.destination);
  const master = bus(0, limiter);
  const soft = bus(1, master);
  const band = bus(0, master);

  const beatSec = 60 / CONFIG.MUSIC.BPM;
  const echo = ac.createDelay(2);
  echo.delayTime.value = beatSec * 0.75;
  const damp = ac.createBiquadFilter();
  damp.type = "lowpass";
  damp.frequency.value = 2200;
  const feedback = bus(CONFIG.MUSIC.ECHO_FEEDBACK, echo);
  echo.connect(damp);
  damp.connect(feedback);
  damp.connect(soft);

  const noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  Object.assign(music, { ctx: ac, master, soft, band, echo, noise });
  return true;
}

/** One enveloped oscillator note through a low-pass filter. */
function playTone({ time, midi, length, gain, type = "sawtooth", cutoff = 1200, attack = 0.01, detune = 0, to, echo = 0 }) {
  const ac = music.ctx;
  const osc = ac.createOscillator();
  osc.type = type;
  osc.frequency.value = noteHz(midi);
  osc.detune.value = detune;
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(cutoff, time);
  filter.frequency.exponentialRampToValueAtTime(Math.max(120, cutoff * 0.35), time + length);
  const env = ac.createGain();
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(gain, time + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, time + length);
  osc.connect(filter);
  filter.connect(env);
  env.connect(to);
  if (echo) {
    const send = ac.createGain();
    send.gain.value = echo;
    env.connect(send);
    send.connect(music.echo);
    osc.onended = () => send.disconnect();
  }
  osc.start(time);
  osc.stop(time + length + 0.05);
}

function playKick(time) {
  const ac = music.ctx;
  const osc = ac.createOscillator();
  osc.frequency.setValueAtTime(130, time);
  osc.frequency.exponentialRampToValueAtTime(42, time + 0.12);
  const env = ac.createGain();
  env.gain.setValueAtTime(0.75, time);
  env.gain.exponentialRampToValueAtTime(0.0001, time + 0.28);
  osc.connect(env);
  env.connect(music.band);
  osc.start(time);
  osc.stop(time + 0.3);
}

/** Snare and hi-hats: a burst of filtered noise. */
function playNoise(time, length, gain, filterType, frequency) {
  const ac = music.ctx;
  const source = ac.createBufferSource();
  source.buffer = music.noise;
  const filter = ac.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.value = frequency;
  const env = ac.createGain();
  env.gain.setValueAtTime(gain, time);
  env.gain.exponentialRampToValueAtTime(0.0001, time + length);
  source.connect(filter);
  filter.connect(env);
  env.connect(music.band);
  source.start(time, Math.random() * 0.5, length + 0.02);
}

/**
 * Queue everything that sounds on one sixteenth note.
 */
function playMusicStep(step, time) {
  const { CHORDS, ARP, BASS, LEAD, BPM } = CONFIG.MUSIC;
  const sixteenth = 60 / BPM / 4;
  const inBar = step % 16;
  const bar = Math.floor(step / 16);
  const chord = CHORDS[bar % CHORDS.length];

  if (inBar === 0) {
    for (const note of chord) {
      for (const detune of [-7, 7]) {
        playTone({ time, midi: note, length: sixteenth * 17, gain: 0.035, cutoff: 900, attack: 0.5, detune, to: music.soft });
      }
    }
  }
  const arp = ARP[inBar];
  if (arp !== null) {
    const note = chord[arp % chord.length] + 12 * (1 + Math.floor(arp / chord.length));
    playTone({ time, midi: note, length: 0.32, gain: 0.07, type: "triangle", cutoff: 2600, to: music.soft, echo: 0.35 });
  }

  // The band is silent in menus, so skip building notes nobody hears
  if (state.mode !== "playing") return;
  if (BASS[inBar] !== null) {
    playTone({ time, midi: chord[0] - 24 + BASS[inBar], length: sixteenth * 1.8, gain: 0.26, cutoff: 520, to: music.band });
  }
  if (inBar % 8 === 0 || inBar === 10) playKick(time);
  if (inBar % 8 === 4) playNoise(time, 0.17, 0.2, "bandpass", 1900);
  if (inBar % 2 === 0) playNoise(time, inBar % 8 === 6 ? 0.13 : 0.04, 0.055, "highpass", 7500);

  // The melody rests every other time round the chords
  const phrase = Math.floor(bar / CHORDS.length) % 2;
  const lead = phrase === 1 ? LEAD[step % LEAD.length] : null;
  if (lead) {
    playTone({ time, midi: lead, length: 0.6, gain: 0.07, type: "square", cutoff: 1700, attack: 0.02, to: music.band, echo: 0.4 });
  }
}

/** Keep a short queue of notes ahead of the clock, so slow frames never cause gaps. */
function scheduleMusic() {
  const ac = music.ctx;
  if (ac.state !== "running") return;
  const sixteenth = 60 / CONFIG.MUSIC.BPM / 4;
  if (music.nextTime < ac.currentTime) music.nextTime = ac.currentTime + 0.05;
  while (music.nextTime < ac.currentTime + CONFIG.MUSIC.LOOKAHEAD_SEC) {
    playMusicStep(music.step, music.nextTime);
    music.step += 1;
    music.nextTime += sixteenth;
  }
}

/**
 * Start, stop, or rebalance the music to match the settings and the game state.
 * Safe to call at any time; it does nothing until the player has clicked or pressed a key.
 */
function updateMusic() {
  const ac = music.ctx;
  if (!ac) return;
  const { music: choice, volume } = state.settings;
  if (choice !== "on" || volume <= 0 || document.hidden) {
    clearInterval(music.timer);
    music.timer = 0;
    if (ac.state === "running") ac.suspend();
    return;
  }
  if (ac.state !== "running") ac.resume().catch(() => {}); // when refused, the next click tries again
  if (!music.timer) music.timer = setInterval(scheduleMusic, CONFIG.MUSIC.TICK_MS);
  const duck = state.mode === "paused" ? CONFIG.MUSIC.PAUSED_LEVEL : 1;
  const fade = CONFIG.MUSIC.FADE_SEC;
  music.master.gain.setTargetAtTime((volume / 100) ** 2 * CONFIG.MUSIC.MASTER_GAIN * duck, ac.currentTime, fade);
  music.band.gain.setTargetAtTime(state.mode === "playing" ? 1 : 0, ac.currentTime, fade);
}

/** Browsers only allow sound after a click or key press. */
function unlockMusic() {
  if (music.ctx ? music.ctx.state !== "running" : createMusicGraph()) updateMusic();
}

/** Follow game-state changes without every menu function having to announce them. */
let musicMode = "";
function followGameMusic() {
  if (state.mode === musicMode) return;
  musicMode = state.mode;
  updateMusic();
}
