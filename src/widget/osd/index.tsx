import Wireplumber from "gi://AstalWp"
import AstalHyprland from "gi://AstalHyprland"
import Astal from "gi://Astal?version=4.0"
import Gtk from "gi://Gtk?version=4.0"
import { bind, computed, createState } from "gnim"
import Brightness from "../../lib/brightness"
import Slider from "./slider"
import Popup from "./popup"
import { app } from "#/App"

export default () => {
  const brightness = Brightness.get_default()
  const audio = Wireplumber.get_default()!.audio
  const hyprland = AstalHyprland.get_default()

  const [volumeRevealed, setVolumeRevealed] = createState(false)
  const [screenRevealed, setScreenRevealed] = createState(false)

  return <Astal.Window
    ref={self => app.osd = self}
    name={"osd"}
    widthRequest={250}
    application={app}
    margin={24}
    layer={Astal.Layer.OVERLAY}
    monitor={bind(hyprland, "focused-monitor").as(m => m.id && 1)}
    class={[]}
    anchor={Astal.WindowAnchor.BOTTOM}
    visible={computed(() =>
      volumeRevealed() || screenRevealed())}>
    <Gtk.Box
      class={["linked", "card", "background"]}
      css={"box-shadow: none; padding: 12px;"}
      orientation={Gtk.Orientation.VERTICAL}
      valign={Gtk.Align.END}
      spacing={12}
    >
      <Popup
        connectable={audio.defaultSpeaker}
        signal={"notify::volume"}
        onRevealChange={setVolumeRevealed}
        widget={
          <Slider
            iconName={bind(audio.defaultSpeaker, "volume-icon")}
            value={bind(audio.defaultSpeaker, "volume")}
          />
        } />

      <Popup
        connectable={brightness}
        signal={"notify::screen"}
        onRevealChange={setScreenRevealed}
        widget={
          <Slider
            iconName="display-brightness-symbolic"
            value={bind(brightness, "screen")}
          />
        } />
    </Gtk.Box>
  </Astal.Window>
}
