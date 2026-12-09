import GWeather from "gi://GWeather?version=4.0"
import GObject from "gi://GObject?version=2.0"
import { gtype, property, register, type Annotations } from "gnim/gobject"
import { APP_ID } from "./config"
import { useSettings } from "./settings"

// the pspec GType is Location, but the TS property is nullable so that
// callers can assign the result of an optional-chain lookup directly
const NullableLocation = gtype<GWeather.Location | null>(GWeather.Location)

@register({ GTypeName: "Weather" })
export default class Weather extends GObject.Object {
  static instance: Weather

  static get_default() {
    if (!this.instance)
      this.instance = new Weather()
    return this.instance
  }

  #weather: GWeather.Info
  #location: GWeather.Location | null

  declare readonly $readableProperties:
    GObject.Object.ReadableProperties & Annotations<Weather, "info">
  declare readonly $writableProperties:
    GObject.Object.WritableProperties & Annotations<Weather, "location">

  @property(GWeather.Info)
  get info() {
    return this.#weather
  }

  @property(NullableLocation)
  set location(location: GWeather.Location | null) {
    if (!location) return
    this.#location = location
    this.#weather.set_location(location)
    this.#weather.update()
    this.notify("location")
  }

  constructor() {
    super()
    const settings = useSettings().weather

    this.#location = GWeather.Location.get_world()
      ?.find_nearest_city(
        settings.latitude.peek(),
        settings.longitude.peek()) ?? null

    this.#weather = GWeather.Info.new(this.#location)

    this.#weather.set_application_id(APP_ID)
    this.#weather.set_enabled_providers(GWeather.Provider.MET_NO)
    this.#weather.set_contact_info("caiomuniz888@gmail.com")

    this.#weather.connect("updated",
      () => this.notify("info"))

    this.#weather.update()

    setInterval(() =>
      this.#weather.update(),
      0.25 * 3600000)
  }
}
