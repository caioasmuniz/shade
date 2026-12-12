import { monitors } from "#/lib/monitors"
import Adw from "gi://Adw?version=1"
import Astal from "gi://Astal?version=4.0"
import AstalAuth from "gi://AstalAuth?version=0.1"
import Gdk from "gi://Gdk?version=4.0"
import SessionLock from "gi://Gtk4SessionLock"
import GLib from "gi://GLib?version=2.0"
import Gtk from "gi://Gtk?version=4.0"
import { createState, effect, For, onCleanup, onMount } from "gnim"
import { render } from "@gnim-js/gtk4"
import { app } from "#/App"
import { screenlocked, setScreelocked } from ".."

const createLocks = (onUnlock: () => void) => {
  const { LEFT, RIGHT, TOP, BOTTOM } = Astal.WindowAnchor
  const lock = SessionLock.Instance.new()
  const [time, setTime] = createState(GLib.DateTime.new_now_local()!)

  setInterval(() => {
    setTime(GLib.DateTime.new_now_local()!)
  }, 1000);

  const unlock = (self: Gtk.PasswordEntry) => {
    AstalAuth.Pam.authenticate(self.get_text(), (_, res) => {
      try {
        AstalAuth.Pam.authenticate_finish(res)
        lock.unlock()
        app.lockscreen.forEach(w => w.destroy())
        setScreelocked(false)
        onUnlock()
      } catch (e) { console.log(e) }
    })
  }

  return <For each={monitors()}>
    {(monitor: Gdk.Monitor) =>
      <Astal.Window
        ref={self => {
          app.lockscreen.push(self)
          onCleanup(() => {
            app.lockscreen = app.lockscreen.filter(l => l !== self)
          })
        }}
        onRealize={() => {
          for (const window of app.lockscreen) {
            if (!window.get_realized()) return
          }
          lock.lock()
          for (const window of app.lockscreen) {
            lock.assign_window_to_monitor(
              window, window.get_current_monitor()
            )
          }
        }}
        gdkmonitor={monitor}
        anchor={TOP | BOTTOM | LEFT | RIGHT}
        visible
        exclusivity={Astal.Exclusivity.IGNORE}
        keymode={Astal.Keymode.EXCLUSIVE}
      >
        <Gtk.CenterBox
          halign={Gtk.Align.CENTER}
          valign={Gtk.Align.CENTER}
          orientation={Gtk.Orientation.VERTICAL}
        >
          <Gtk.Box
            slot="start"
            orientation={Gtk.Orientation.VERTICAL}
            marginBottom={12}
          >
            <Gtk.Label
              class={["title-1", "numeric"]}
              label={time.as(t => t.format("%R")!)}
              css={"font-size: 4em;"}
            />
            <Gtk.Label
              marginBottom={12}
              class={["title-3", "numeric"]}
              label={time.as(t => t.format("%A, %x")!)}
            />
          </Gtk.Box>
          <Gtk.Box
            slot="center"
            valign={Gtk.Align.CENTER}
            halign={Gtk.Align.CENTER}
            spacing={4}
            css={"padding:8px;"}
            orientation={Gtk.Orientation.VERTICAL}
            class={["card"]}>
            <Adw.Avatar size={64} />
            <Gtk.Label
              label={GLib.get_real_name()}
              class={["title-3"]} />
            <Gtk.PasswordEntry
              ref={(self) => onMount(() => self.grab_focus())}
              placeholderText={"password"}
              showPeekIcon
              onActivate={unlock} />
          </Gtk.Box>
        </Gtk.CenterBox>
      </Astal.Window>}
  </For>
}

export const LockScreen = () => {
  let locked = false

  // v1 registered `screenlocked.subscribe` immediately and handed the
  // unsubscribe to onCleanup; the v2 effect must likewise run right away
  // (not on cleanup) and only be stopped when the scope is destroyed.
  const stop = effect(() => {
    if (screenlocked() && !locked) {
      locked = true
      const dispose = render(
        () => createLocks(() => {
          locked = false
          dispose()
        }),
        app,
      )
    }
  })
  onCleanup(stop)
  return <></>
}