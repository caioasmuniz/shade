import GObject from "gi://GObject?version=2.0"
import Gtk from "gi://Gtk?version=4.0"
import type { GnimNode } from "gnim"

const TIMEOUT_MS = 2000

// `onRevealChange` reports the revealer state to the parent: with deferred
// JSX the parent can no longer bind to the constructed Revealer instance
export default ({ widget, connectable, signal, onRevealChange }: {
  widget: GnimNode,
  connectable: GObject.Object,
  signal: string,
  onRevealChange: (revealed: boolean) => void,
}) =>
  <Gtk.Revealer
    transitionDuration={200}
    revealChild={false}
    visible={false}
    transitionType={Gtk.RevealerTransitionType.SLIDE_UP}
    ref={self =>
      GObject.signal_connect(connectable, signal, () => {
        if (!self.revealChild) {
          self.visible = true
          self.revealChild = true
          onRevealChange(true)
          setTimeout(() => {
            self.revealChild = false
            onRevealChange(false)
            setTimeout(() =>
              self.visible = false
              , 200)
          }, TIMEOUT_MS)
        }
      })
    }>
    {widget}
  </Gtk.Revealer>
