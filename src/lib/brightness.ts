import AstalIO from "gi://AstalIO?version=0.1"
import GObject from "gi://GObject?version=2.0"
import { property, register, type Annotations } from "gnim/gobject"

const get = (args: string) => Number(AstalIO.Process.exec(`brightnessctl ${args}`))
const screen = AstalIO.Process.exec(`bash -c "ls -w1 /sys/class/backlight | head -1"`)
const kbd = AstalIO.Process.exec(`bash -c "ls -w1 /sys/class/leds | head -1"`)

@register({ GTypeName: "Brightness" })
export default class Brightness extends GObject.Object {
  static instance: Brightness
  static get_default() {
    if (!this.instance) this.instance = new Brightness()

    return this.instance
  }

  #kbdMax = get(`--device ${kbd} max`)
  #kbd = get(`--device ${kbd} get`)
  #screenMax = get("max")
  #screen = get("get") / (get("max") || 1)

  declare readonly $readableProperties:
    GObject.Object.ReadableProperties & Annotations<Brightness, "kbd" | "screen">
  declare readonly $writableProperties:
    GObject.Object.WritableProperties & Annotations<Brightness, "kbd" | "screen">

  @property(Number)
  get kbd() {
    return this.#kbd
  }

  set kbd(value) {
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

    const screenPath = `/sys/class/backlight/${screen}/brightness`
    const kbdPath = `/sys/class/leds/${kbd}/brightness`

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
