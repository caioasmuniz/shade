import AstalHyprland from "gi://AstalHyprland?version=0.1"
import Gdk from "gi://Gdk?version=4.0"
import Gio from "gi://Gio?version=2.0"
import { createState, type Accessor } from "gnim"

const Gdk2HyprMonitor =
  (GMonitor: Gdk.Monitor) => {
    const hyprland = AstalHyprland.get_default()
    const monitor = hyprland.get_monitors()
      .find(m => m.model === GMonitor.model)
    return monitor ?? hyprland.get_monitor(0)
  }

// module-level cache: constructing the state on every call would create a
// new notify connection each time a widget renders
let cached: Accessor<Gdk.Monitor[]> | null = null

const monitors = () => {
  if (cached) return cached

  const display = Gdk.Display.get_default()!
  const monitorList = display.get_monitors()

  const getMonitors = (): Gdk.Monitor[] =>
    Array.from(monitorList as Gio.ListStore) as Gdk.Monitor[]

  const [monitors, setMonitors] = createState(getMonitors())

  monitorList.connect("notify", () => {
    setMonitors([])
    setMonitors(getMonitors())
  })

  cached = monitors
  return monitors
}

export { Gdk2HyprMonitor, monitors }
