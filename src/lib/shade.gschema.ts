import { defineSchemaList, Schema } from "gnim/schema"
import { APP_ID, SCHEMA_PATH } from "./config"

export const barSchema = new Schema({
  id: `${APP_ID}.bar`,
  path: `${SCHEMA_PATH}bar/`,
})
  .key("position", "i", {
    default: 8,
    summary: "The position of the bar in the screen",
  })
  .key("temp-path", "s", {
    default: "",
    summary: "Path to the temperature sensor file",
  })
  .key("system-monitor", "s", {
    default: "",
    summary: "The System Monitor to be opened when clicking systemUsage widget",
  })
  .key("show-disk-usage", "b", {
    default: false,
    summary: "Wheter to show disk use in systemUsage",
  })

export const weatherSchema = new Schema({
  id: `${APP_ID}.weather`,
  path: `${SCHEMA_PATH}weather/`,
})
  .key("latitude", "d", {
    default: 0.0,
  })
  .key("longitude", "d", {
    default: 0.0,
  })

export const generalSchema = new Schema({
  id: `${APP_ID}.general`,
  path: `${SCHEMA_PATH}general/`,
})
  .key("color-scheme", "i", {
    default: 0,
  })
  .key("wallpaper-day", "s", {
    // Resolved at runtime from the installed datadir; see wallpaper widget.
    default: "",
  })
  .key("wallpaper-night", "s", {
    default: "",
  })

export default defineSchemaList([barSchema, generalSchema, weatherSchema])
