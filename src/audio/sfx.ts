import { useSave } from '../store/useSave'

let ctx: AudioContext | null = null

function ac(): AudioContext | null {
  if (!useSave.getState().settings.sfx) return null
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.18, slideTo?: number) {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime + start
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur)
  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.02)
}

export const sfx = {
  tap: () => tone(660, 0, 0.06, 'triangle', 0.08),
  correct: () => {
    tone(880, 0, 0.1, 'triangle')
    tone(1318, 0.08, 0.16, 'triangle')
  },
  wrong: () => tone(220, 0, 0.28, 'sawtooth', 0.1, 140),
  hit: () => tone(400, 0, 0.12, 'square', 0.08, 120),
  combo: () => {
    tone(988, 0, 0.08, 'square', 0.07)
    tone(1318, 0.06, 0.08, 'square', 0.07)
    tone(1760, 0.12, 0.12, 'square', 0.07)
  },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.25, 'triangle', 0.15)),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, i * 0.18, 0.3, 'triangle', 0.12)),
}
