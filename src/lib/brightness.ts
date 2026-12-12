import AstalIO from "gi://AstalIO?version=0.1"
import GObject from "gi://GObject?version=2.0"
import { property, register, type Annotations } from "gnim/gobject"

// `AstalIO.Process.exec` throws when the command fails (e.g. no backlight in
// a VM), so treat a missing device as "no brightness control" instead of
// letting the constructor abort the whole render tree.
const exec = (command: string) => {
  try {
    return AstalIO.Process.exec(command)
  } catch {
    return ""
  }
}

const get = (args: string) => {
  const value = Number(exec(`brightnessctl ${args}`))
  return Number.isFinite(value) ? value : 0
}

const screen = exec(
  `bash -c "ls -w1 /sys/class/backlight | head -1"`).trim()
const kbd = exec(
  `bash -c "ls -w1 /sys/class/leds | head -1"`).trim()
const hasScreen = screen.length > 0
const hasKbd = kbd.length > 0

@register({ GTypeName: "Brightness" })
export default class Brightness extends GObject.Object {
  static instance: Brightness
  static get_default() {
    if (!this.instance) this.instance = new Brightness()

    return this.instance
  }

  #kbdMax = hasKbd ? get(`--device ${kbd} max`) : 0
  #kbd = hasKbd ? get(`--device ${kbd} get`) : 0
  #screenMax = hasScreen ? get("max") : 0
  #screen = hasScreen ? get("get") / (this.#screenMax || 1) : 0

  declare readonly $readableProperties:
    GObject.Object.ReadableProperties & Annotations<Brightness, "kbd" | "screen">
  declare readonly $writableProperties:
    GObject.Object.WritableProperties & Annotations<Brightness, "kbd" | "screen">

  @property(Number)
  get kbd() {
    return this.#kbd
  }

  set kbd(value) {
    if (!hasKbd) return
    if (value < 0 || value > this.#kbdMax) return

    AstalIO.Process.exec_async(
      `brightnessctl -d ${kbd} s ${value} -q`,
      () => {
        this.#kbd = value
        this.notify("kbd")
      }
    )
  }

  @property(Number)
  get screen() {
    return this.#screen
  }

  set screen(percent) {
    if (!hasScreen) return
    if (percent < 0) percent = 0

    if (percent > 1) percent = 1

    AstalIO.Process.exec_async(
      `brightnessctl set ${Math.floor(percent * 100)}% -q`,
      () => {
        this.#screen = percent
        this.notify("screen")
      }
    )
  }

  constructor() {
    super()

    if (!hasScreen && !hasKbd) return

    const screenPath = `/sys/class/backlight/${screen}/brightness`
    const kbdPath = `/sys/class/leds/${kbd}/brightness`

    if (hasScreen)
      AstalIO.monitor_file(screenPath, (path) => {
        AstalIO.read_file_async(path as string, (_, res) => {
          try {
            this.#screen = Number(AstalIO.read_file_finish(res)) / this.#screenMax
            this.notify("screen")
          } catch {
            // the file can vanish between the monitor event and the read
          }
        })
      })

    if (hasKbd)
      AstalIO.monitor_file(kbdPath, (path) => {
        AstalIO.read_file_async(path as string, (_, res) => {
          try {
            this.#kbd = Number(AstalIO.read_file_finish(res)) / this.#kbdMax
            this.notify("kbd")
          } catch {
            // the file can vanish between the monitor event and the read
          }
        })
      })
  }
}
