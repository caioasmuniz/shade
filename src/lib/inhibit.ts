import { app } from "#/App"
import Gtk from "gi://Gtk?version=4.0"
import GObject from "gi://GObject?version=2.0"
import { property, register, type Annotations } from "gnim/gobject"

@register({ GTypeName: "IdleInhibit" })
export default class Inhibit extends GObject.Object {
  static instance: Inhibit
  static get_default() {
    if (!this.instance) this.instance = new Inhibit()
    return this.instance
  }

  #idle: boolean
  #cookie: number

  declare readonly $readableProperties:
    GObject.Object.ReadableProperties & Annotations<Inhibit, "idle">
  declare readonly $writableProperties:
    GObject.Object.WritableProperties & Annotations<Inhibit, "idle">

  @property(Boolean)
  get idle() {
    return this.#idle
  }

  set idle(state) {
    if (state === this.#idle)
      return
    if (state)
      this.#cookie = app.inhibit(null,
        Gtk.ApplicationInhibitFlags.IDLE,
        "toggled by shade-shell")
    else
      app.uninhibit(this.#cookie)
    this.#idle = state
    this.notify("idle")
  }

  constructor() {
    super()
    this.#idle = false
    this.#cookie = 0
  }
}
