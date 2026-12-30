import * as Tone from 'tone'
import { STEPS } from '../components/Sequencer/pattern.js'
import { Weaving, captureStep } from './weaving.js'
import { createScore, locate, totalSteps, voices } from './composition.js'
import { Timeline, effectPosition, leafCutoff } from './arrangement.js'
import { createMixer, defaults, masterDefaults } from './audio.js'

export class Player {
  score = createScore()
  weaving = new Weaving()
  master = { ...masterDefaults }
  tracks = Object.fromEntries(voices.map(name => [name, { ...defaults[name] }]))
  timeline = new Timeline()
  hands = {}
  mixer = null
  status = 'ready'

  elapsed(time) {
    if (!this.mixer) return 0
    // All visual indicators share the same audio clock. Scheduled notes use their own time.
    const now = time ?? Tone.immediate()
    if (time == null && this.lastTime === now) return this.lastElapsed
    const transport = Tone.getTransport()
    const elapsed = Math.max(0, transport.getTicksAtTime(now) / (transport.PPQ / 4))
    if (time == null) {
      this.lastTime = now
      this.lastElapsed = elapsed
    }
    return elapsed
  }

  read() {
    const elapsed = this.elapsed()
    return {
      ...locate(this.timeline.position(elapsed)),
      pending: this.timeline.pending(elapsed)
    }
  }

  setMaster(key, value) {
    if (this.master[key] === value) return
    this.master[key] = value
    this.mixer?.set(key, value)
  }

  leafFrequency(bar) {
    const base = this.tracks.leaves.cutoff
    return this.manualCutoff ? base : leafCutoff(base, bar)
  }

  setVoice(name, key, value) {
    if (name === 'leaves' && key === 'cutoff') this.manualCutoff = true
    this.tracks[name][key] = value
    this.mixer?.channels[name].set(key, value)
  }

  point(name, elapsed = this.elapsed()) {
    return effectPosition(name, this.timeline, elapsed, this.hands[name])
  }

  move(name, point) {
    this.hands[name] = { point, released: null }
    this.mixer?.channels[name].automate(point, Tone.now())
  }

  release(name) {
    if (this.hands[name]) this.hands[name].released = this.elapsed()
  }

  tick(time) {
    const elapsed = Math.round(this.elapsed(time))
    const { bar, step } = locate(this.timeline.position(elapsed))
    for (const name of voices) {
      const channel = this.mixer.channels[name]
      if (name === 'leaves' && !this.manualCutoff && step === 0) {
        channel.set('cutoff', this.leafFrequency(bar), time)
      }
      channel.automate(this.point(name, elapsed), time)
      channel.play(this.score[bar][name], bar, step, time)
    }
    // A natural wrap clears the fabric. A manual jump, even to Part I, does not.
    const loop = elapsed > 0 && this.timeline.jump?.at !== elapsed &&
      this.timeline.position(elapsed - 1) === totalSteps - 1
    this.weaving.schedule(time, captureStep(this, bar, step, elapsed), loop)
  }

  async play() {
    // Give the browser enough buffer for overlapping polyphonic FM releases.
    if (!this.context) {
      const context = new AudioContext({ latencyHint: 'playback' })
      this.context = new Tone.Context({ context, lookAhead: 0.15, updateInterval: 0.025 })
      Tone.setContext(this.context, true)
    }
    await Tone.start()
    if (!this.mixer) {
      const transport = Tone.getTransport()
      this.mixer = createMixer(this.tracks, this.master)
      await this.mixer.ready
      this.repeat = transport.scheduleRepeat(time => this.tick(time), '16n')
      transport.start(Tone.now(), 0)
    }
    this.mixer.fadeIn()
    this.status = 'playing'
  }

  async toggle() {
    if (this.status !== 'playing') return this.play()
    // Freeze the audio clock as well as held notes, LFOs and delay tails.
    await this.mixer.fadeOut()
    await Tone.getContext().rawContext.suspend()
    this.status = 'paused'
  }

  seek(section) {
    if (this.status === 'playing') {
      this.timeline.queue(section, this.elapsed(Tone.now()))
    } else {
      this.reset(section, true)
    }
  }

  reset(section = 0, keepHistory = false) {
    if (!keepHistory) this.manualCutoff = false
    this.weaving.reset(keepHistory)
    if (this.mixer) {
      const transport = Tone.getTransport()
      transport.clear(this.repeat)
      transport.stop(Tone.immediate())
      this.mixer.dispose()
      this.mixer = null
    }
    this.lastTime = undefined
    this.timeline = new Timeline(section)
    this.hands = {}
  }

  async restart() {
    if (this.status === 'playing') await this.mixer.fadeOut()
    this.reset()
    return this.play()
  }
}
