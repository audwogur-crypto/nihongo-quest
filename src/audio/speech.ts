let jaVoice: SpeechSynthesisVoice | null = null
let voicesLoaded = false
const listeners = new Set<() => void>()

const supported = typeof window !== 'undefined' && 'speechSynthesis' in window

function loadVoices() {
  if (!supported) return
  const voices = speechSynthesis.getVoices()
  jaVoice =
    voices.find((v) => v.lang === 'ja-JP' && v.localService) ??
    voices.find((v) => v.lang === 'ja-JP') ??
    voices.find((v) => v.lang.toLowerCase().startsWith('ja')) ??
    null
  if (voices.length > 0) voicesLoaded = true
  listeners.forEach((fn) => fn())
}

if (supported) {
  loadVoices()
  speechSynthesis.addEventListener?.('voiceschanged', loadVoices)
}

/** 일본어 음성을 쓸 수 있는지 (듣기 문제 출제 여부 결정) */
export function canSpeakJapanese(): boolean {
  return supported && jaVoice !== null
}

export function onVoicesChanged(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function voicesReady(): boolean {
  return voicesLoaded
}

export type Rate = 'normal' | 'slow'

export function speak(text: string, rate: Rate = 'normal') {
  if (!supported) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'ja-JP'
  if (jaVoice) u.voice = jaVoice
  u.rate = rate === 'slow' ? 0.6 : 0.95
  speechSynthesis.speak(u)
}
