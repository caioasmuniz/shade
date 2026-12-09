import {
  createContext,
  getContext,
  setContext,
  type GnimNode,
} from "gnim"
import { createSettings } from "gnim/schema"
import { barSchema, generalSchema, weatherSchema } from "./shade.gschema"

function createAppSettings() {
  return {
    bar: createSettings(barSchema),
    general: createSettings(generalSchema),
    weather: createSettings(weatherSchema),
  }
}

type Settings = ReturnType<typeof createAppSettings>

const SettingsContext = createContext<Settings | null>(null)

export function SettingsProvider({ children }: { children: GnimNode }) {
  setContext(SettingsContext, createAppSettings())
  return children
}

export function useSettings() {
  const settings = getContext(SettingsContext)
  if (!settings) throw Error("settings not in scope")
  return settings
}
