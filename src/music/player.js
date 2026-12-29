import * as Tone from 'tone'
import { STEPS } from '../components/Sequencer/pattern.js'
import { createScore, locate, voices } from './composition.js'
import { Timeline, effectPosition } from './arrangement.js'
import { createMixer, defaults, masterDefaults } from './audio.js'

export class Player {
  score = createScore()
  master = { ...masterDefaults }
  tracks = Object.fromEntries(voices.map(name => [name, { ...defaults[name] }]))
  timeline = new Timeline()
  hands = {}
  mixer = null
  status = 'ready'

  elapsed(time) {
    if (!this.mixer) return 0
    const transport = Tone.getTransport()
    return Math.max(0, transport.getTicksAtTime(time ?? Tone.immediate()) / (transport.PPQ / 4))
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

  setVoice(name, key, value) {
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
      channel.automate(this.point(name, elapsed), time)
      channel.play(this.score[bar][name], bar, step, time)
    }
  }

  async play() {
    await Tone.start()
    if (!this.mixer) {
      const transport = Tone.getTransport()
      this.mixer = createMixer(this.tracks, this.master)
      this.repeat = transport.scheduleRepeat(time => this.tick(time), '16n')
      transport.start(Tone.now(), 0)
    }
    this.status = 'playing'
  }

  async toggle() {
    if (this.status !== 'playing') return this.play()
    // Freeze the audio clock as well as held notes, LFOs and delay tails.
    await Tone.getContext().rawContext.suspend()
    this.status = 'paused'
  }

  seek(section) {
    if (this.status === 'playing') {
      this.timeline.queue(section, this.elapsed(Tone.now()))
    } else {
      this.reset(section)
    }
  }

  reset(section = 0) {
    if (this.mixer) {
      const transport = Tone.getTransport()
      transport.clear(this.repeat)
      transport.stop(Tone.immediate())
      this.mixer.dispose()
      this.mixer = null
    }
    this.timeline = new Timeline(section)
    this.hands = {}
  }

  restart() {
    this.reset()
    return this.play()
  }
}
