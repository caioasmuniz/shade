import GObject from "gi://GObject?version=2.0"
import GLib from "gi://GLib?version=2.0"
import Gio from "gi://Gio?version=2.0"
import { effect } from "gnim"
import { createSettings, Schema } from "gnim/schema"
import { property, register, type Annotations } from "gnim/gobject"
import Weather from "./weather"
import { useSettings } from "./settings"

export enum DarkModes {
  AUTO,
  LIGHT,
  DARK
}

@register({ GTypeName: "ColorScheme" })
export class ColorScheme extends GObject.Object {
  static instance: ColorScheme
  static get_default() {
    if (!this.instance) this.instance = new ColorScheme()
    return this.instance
  }

  #daytime: boolean
  #colorScheme: DarkModes = 0
  #weather: Weather
  #gsettings: {
    setColorScheme(value: string): void
    setGtkTheme(value: string): void
  }

  declare readonly $readableProperties:
    GObject.Object.ReadableProperties &
      Annotations<ColorScheme, "colorScheme" | "daytime" | "colorSchemeName" | "iconName">
  declare readonly $writableProperties:
    GObject.Object.WritableProperties & Annotations<ColorScheme, "colorScheme">

  @property(Number)
  get colorScheme() {
    return this.#colorScheme
  }

  @property(Boolean)
  get daytime() {
    return this.#daytime
  }


  @property(String)
  get colorSchemeName() {
    switch (this.#colorScheme) {
      case DarkModes.AUTO:
        return "Auto"
      case DarkModes.LIGHT:
        return "Auto"
      case DarkModes.DARK:
        return "Auto"
    }
  }

  set colorScheme(c) {
    this.#colorScheme = c
    if (c === DarkModes.AUTO)
      c = this.#daytime ?
        DarkModes.LIGHT :
        DarkModes.DARK
    if (c === DarkModes.LIGHT) {
      this.#gsettings.setColorScheme("prefer-light")
      this.#gsettings.setGtkTheme("Adwaita")
    } else {
      this.#gsettings.setColorScheme("prefer-dark")
      this.#gsettings.setGtkTheme("Adwaita-dark")
    }
    this.notify("color-scheme")
    this.notify("color-scheme-name")
    this.notify("icon-name")
  }

  @property(String)
  get iconName(): string {
    if (this.#colorScheme === DarkModes.AUTO)
      if (this.#daytime) return "weather-clear-symbolic"
      else return "weather-clear-night-symbolic";
    if (this.#colorScheme === DarkModes.LIGHT)
      return "weather-clear-symbolic"
    else return "weather-clear-night-symbolic";
  }

  private timeout() {
    const msUntil = (unixTime: number) =>
      Math.abs(GLib.DateTime.new_from_unix_local(unixTime)!
        .difference(GLib.DateTime.new_now_local()!))

    const interval = this.#daytime ?
      msUntil(this.#weather.info.get_value_sunset()[1])
      : msUntil(this.#weather.info.get_value_sunrise()[1])

    setTimeout(() => {
      this.#daytime = !this.#daytime
      this.timeout()
    }, interval / GLib.TIME_SPAN_MILLISECOND);
  }

  constructor() {
    super()

    this.#gsettings = createSettings(
      new Gio.Settings({
        schemaId: "org.gnome.desktop.interface"
      }),
      new Schema({
        id: "org.gnome.desktop.interface",
        path: "/org/gnome/desktop/interface/"
      })
        .key("color-scheme", "s", { default: "prefer-light" })
        .key("gtk-theme", "s", { default: "Adwaita" }))

    this.#weather = Weather.get_default()
    this.#daytime = this.#weather.info.is_daytime()
    const settings = useSettings().general.colorScheme
    // peek: the singleton is built inside a widget's render scope and a
    // tracked read there would re-render the whole widget on change
    this.colorScheme = settings.peek()

    effect(() =>
      this.colorScheme = settings())

    this.timeout()
  }
}
