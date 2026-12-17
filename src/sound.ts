// Original stereo cues. Each slice includes its own room reflections and decay.
// [offset, duration, gain, minimum time before another light sound]
const cues = {
  enter:    [0,    2.30, .30, .75],
  focus:    [2.40, 1.15, .32, .26],
  back:     [3.65,  .85, .30, .20],
  near:     [4.60,  .80, .23, .26],
  tap:      [5.50,  .26, .20, .09],
  complete: [5.85, 1.60, .28, .57],
  carpet:   [7.55,  .34, .15, .23],
  wood:     [7.98,  .34, .14, .23],
} as const
export type Cue = keyof typeof cues

// Created only by the sound button, so silent visits need no audio downloads.
export function createHotelAudio(onError: () => void) {
  const ctx = new AudioContext()
  const master = ctx.createGain()
  const music = ctx.createGain()
  const level = .135
  master.gain.value = music.gain.value = 0
  master.connect(ctx.destination)
  music.connect(master)
  let enabled = false
  let effects: AudioBuffer | undefined
  let pending: Cue | undefined
  let lastStep = -1, lastPing = -2, quietUntil = 0, side = 1
  let suspendTimer = 0
  let release: (() => void) | undefined

  async function load(file: string) {
    const response = await fetch('/' + file + '.mp3')
    if (!response.ok) throw new Error('Audio unavailable')
    return ctx.decodeAudioData(await response.arrayBuffer())
  }

  function play(name: Cue) {
    if (!enabled || document.hidden) return
    const step = name === 'carpet' || name === 'wood'
    if (!effects) {
      if (!step) pending = name
      return
    }
    const now = ctx.currentTime
    if (step && (now - lastStep < .23 || now < quietUntil)) return
    if (name === 'tap' && now < quietUntil) return
    if (name === 'near') {
      if (now - lastPing < 1.25) return
      lastPing = now
    }
    const [start, duration, volume, hold] = cues[name]
    const voice = ctx.createBufferSource()
    const gain = ctx.createGain()
    voice.buffer = effects
    voice.connect(gain)
    gain.gain.value = volume
    if (step) {
      lastStep = now
      const pan = ctx.createStereoPanner()
      side *= -1
      pan.pan.value = side * .13
      voice.playbackRate.value = .91 + Math.random() * .17
      gain.gain.value *= .8 + Math.random() * .32
      gain.connect(pan).connect(master)
    } else {
      // One foreground voice. Crossfade out the old cue on rapid navigation.
      release?.()
      release = () => {
        gain.gain.setTargetAtTime(0, ctx.currentTime, .012)
        voice.stop(ctx.currentTime + .065)
      }
      gain.connect(master)
      quietUntil = now + hold
      if (name !== 'tap') {
        music.gain.cancelScheduledValues(now)
        music.gain.setTargetAtTime(level * .54, now, .055)
        music.gain.setTargetAtTime(level, now + duration * .52, .34)
      }
    }
    voice.start(now, start, duration)
  }

  function fail() {
    if (ctx.state !== 'closed') onError()
  }
  load('cues').then(buffer => {
    effects = buffer
    if (pending) play(pending)
    pending = undefined
  }).catch(fail)
  load('lounge').then(buffer => {
    if (ctx.state === 'closed') return
    const track = ctx.createBufferSource()
    track.buffer = buffer
    // The 16 bars at 76.8 BPM have matching tails on both sides of the seam.
    track.loop = true
    track.loopStart = .2153
    track.loopEnd = track.loopStart + 50
    track.connect(music)
    track.start(0, track.loopStart)
    music.gain.setTargetAtTime(level, ctx.currentTime, .48)
  }).catch(fail)

  function update() {
    const audible = enabled && !document.hidden
    window.clearTimeout(suspendTimer)
    master.gain.setTargetAtTime(audible ? 1 : 0, ctx.currentTime, .012)
    if (audible) void ctx.resume().catch(fail)
    else {
      pending = undefined
      release?.()
      release = undefined
      quietUntil = 0
      suspendTimer = window.setTimeout(() => void ctx.suspend(), 95)
    }
  }
  document.addEventListener('visibilitychange', update)
  return {
    play,
    toggle() {
      enabled = !enabled
      update()
      if (enabled) play('tap')
      return enabled
    },
    dispose() {
      enabled = false
      window.clearTimeout(suspendTimer)
      document.removeEventListener('visibilitychange', update)
      void ctx.close()
    },
  }
}
