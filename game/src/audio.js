// Lantern Cup — all sound is synthesized with Web Audio: no audio files,
// no network. The context starts on the first gesture (browsers suspend
// audio until then) and every sound is guarded, so a missing AudioContext
// can never break the game.

var audioCtx = null;

function ensureAudio() {
  try {
    if (!audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  } catch (err) {
    return null;
  }
}

// A short tone: frequency, duration, waveform, volume.
function tone(freq, dur, type, vol, when) {
  var ctx = audioCtx;
  if (!ctx) return;
  try {
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    var t = ctx.currentTime + (when || 0);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol || 0.15, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  } catch (err) { /* sound is decoration, never a failure */ }
}

// Filtered noise: the crowd, a kick thump, a save.
function noise(dur, vol, filterFreq, when) {
  var ctx = audioCtx;
  if (!ctx) return;
  try {
    var len = Math.floor(ctx.sampleRate * dur);
    var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 800;
    var gain = ctx.createGain();
    var t = ctx.currentTime + (when || 0);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol || 0.2, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t);
  } catch (err) { /* sound is decoration, never a failure */ }
}

// The sounds the match asks for, by name.
function playSound(name) {
  if (!ensureAudio()) return;
  if (name === 'whistle') {
    tone(2350, 0.28, 'square', 0.08);
    tone(2350, 0.5, 'square', 0.08, 0.32);
  } else if (name === 'fulltime') {
    tone(2350, 0.25, 'square', 0.08);
    tone(2350, 0.25, 'square', 0.08, 0.3);
    tone(2350, 0.7, 'square', 0.09, 0.6);
  } else if (name === 'kick') {
    noise(0.09, 0.25, 300);
    tone(110, 0.09, 'sine', 0.2);
  } else if (name === 'save') {
    noise(0.12, 0.2, 500);
    tone(180, 0.12, 'sine', 0.15);
  } else if (name === 'cheer') {
    noise(1.8, 0.22, 900);
    noise(1.4, 0.14, 1400, 0.15);
  } else if (name === 'goal') {
    tone(523, 0.18, 'triangle', 0.16);
    tone(659, 0.18, 'triangle', 0.16, 0.16);
    tone(784, 0.4, 'triangle', 0.18, 0.32);
  }
}

// Play every queued sound name, then empty the queue.
function drainSounds(state) {
  for (var i = 0; i < state.sounds.length; i++) playSound(state.sounds[i]);
  state.sounds.length = 0;
}
