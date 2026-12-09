import GLib from "gi://GLib?version=2.0"
import { exit, programArgs, programInvocationName } from "system"
import { app, t } from "./App"
import { APP_NAME } from "./lib/config"

GLib.set_prgname(APP_NAME)
GLib.set_application_name(t("Shade Shell"))
GLib.setenv("LD_PRELOAD", "", true) // don't leak layer-shell into children

exit(await app.runAsync([programInvocationName, ...programArgs]))
