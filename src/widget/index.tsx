import { createState } from "gnim"
import Applauncher from "./applauncher"
import Bar from "./bar"
import { LockScreen } from "./lockscreen"
import Notifications from "./notifications"
import Osd from "./osd"
import Quicksettings from "./quicksettings"
import SettingsWindow from "./settings"
import { Wallpaper } from "./wallpaper"

export const [launcherOpen, setLauncherOpen] = createState(false)
export const [qsOpen, setQsOpen] = createState(false)
export const [screenlocked, setScreelocked] = createState(false)

export const Widgets = () => (
  <>
    <Wallpaper />
    <Bar />
    <Osd />
    <Applauncher />
    <Notifications />
    <Quicksettings />
    <LockScreen />
    <SettingsWindow />
  </>
)
