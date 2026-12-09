import Adw from "gi://Adw"
import Astal from "gi://Astal?version=4.0"
import Gio from "gi://Gio?version=2.0"
import { render } from "@gnim-js/gtk4"
import { register } from "gnim/gobject"
import { createDomain } from "gnim/intl"
import { SettingsProvider } from "./lib/settings"
import { APP_ID, VERSION } from "./lib/config"
import { requestHandler } from "./lib/requestHandler"
import { Widgets } from "./widget"
import "./shade.css"

export const t = createDomain(APP_ID)

@register({ GTypeName: "ShadeShell" })
export class ShadeShell extends Adw.Application {
  declare osd: Astal.Window
  declare applauncher: Astal.Window
  declare notifications: Astal.Window
  declare bar: Astal.Window[]
  declare wallpaper: Astal.Window[]
  declare lockscreen: Astal.Window[]
  declare quicksettings: Astal.Window
  declare settings: Adw.Window

  constructor() {
    super({
      applicationId: APP_ID,
      version: VERSION,
      flags: Gio.ApplicationFlags.HANDLES_COMMAND_LINE,
    })
    this.bar = []
    this.wallpaper = []
    this.lockscreen = []
  }

  vfunc_command_line(cmd: Gio.ApplicationCommandLine) {
    // polymorphic `this` defers GObject's conditional signal types; a
    // nominal alias lets `connect("shutdown", ...)` resolve
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const self: Adw.Application = this
    if (cmd.isRemote) requestHandler(cmd)
    else {
      const dispose = render(
        () => (
          <SettingsProvider>
            <Widgets />
          </SettingsProvider>
        ),
        self,
      )
      self.connect("shutdown", dispose)
    }
    cmd.done()
    return 0
  }
}

export const app = new ShadeShell()
