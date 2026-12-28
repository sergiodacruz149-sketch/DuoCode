let audioCtx = null;

function obterContextoAudio() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tocarTom(freq, duracao, tipo = 'sine', atraso = 0, ganho = 0.12) {
  const ctx = obterContextoAudio();
  if (!ctx) return;

  const agora = ctx.currentTime + atraso;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = tipo;
  osc.frequency.setValueAtTime(freq, agora);

  gain.gain.setValueAtTime(0.0001, agora);
  gain.gain.exponentialRampToValueAtTime(ganho, agora + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, agora + duracao);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(agora);
  osc.stop(agora + duracao + 0.02);
}

export function somClique() {
  tocarTom(520, 0.05, 'triangle', 0, 0.05);
}

export function somAcerto(combo = 1) {
  const boost = Math.min(combo, 5) * 35;
  tocarTom(587.33 + boost, 0.11, 'triangle', 0, 0.12);
  tocarTom(880 + boost, 0.18, 'triangle', 0.08, 0.14);
}

export function somErro() {
  tocarTom(240, 0.16, 'sawtooth', 0, 0.09);
  tocarTom(175, 0.24, 'sawtooth', 0.11, 0.09);
}

export function somVitoria() {
  tocarTom(523.25, 0.12, 'triangle', 0, 0.12);
  tocarTom(659.25, 0.12, 'triangle', 0.1, 0.12);
  tocarTom(783.99, 0.14, 'triangle', 0.2, 0.13);
  tocarTom(1046.5, 0.3, 'triangle', 0.32, 0.15);
}
