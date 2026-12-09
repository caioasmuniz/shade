import Bluetooth from "gi://AstalBluetooth"
import Notifd from "gi://AstalNotifd"
import Network from "gi://AstalNetwork"
import Batery from "gi://AstalBattery"
import Wireplumber from "gi://AstalWp"
import PowerProf from "gi://AstalPowerProfiles"
import Gdk from "gi://Gdk?version=4.0"
import Gtk from "gi://Gtk?version=4.0"
import { Accessor, bind, computed } from "gnim"
import { qsOpen, setQsOpen } from ".."

export default ({ vertical }: { vertical: Accessor<boolean> }) => {
  const audio = Wireplumber.get_default()!.audio
  const battery = Batery.get_default()
  const network = Network.get_default()
  const powerprof = PowerProf.get_default()
  const notifd = Notifd.get_default()
  const bluetooth = Bluetooth.get_default()

  const ProfileIndicator = () => <Gtk.Image
    visible={bind(powerprof, "active-profile")
      .as(p => p !== "balanced")}
    iconName={bind(powerprof, "icon-name")}
    tooltipMarkup={bind(powerprof, "active-profile")}
    pixelSize={18} />

  const DNDIndicator = () => <Gtk.Image
    visible={bind(notifd, "dont-disturb")}
    iconName="notifications-disabled-symbolic"
    pixelSize={18} />

  const BluetoothIndicator = () => <Gtk.Image
    iconName="bluetooth-active-symbolic"
    visible={bind(bluetooth, "adapter")
      .as(adapter => adapter && adapter.powered)}
    pixelSize={18} />

  const NetworkIndicator = () => {
    const primary = bind(network, "primary")
    const wifi = bind(network, "wifi")
    const wired = bind(network, "wired")

    const icon = computed(() =>
      primary() === Network.Primary.WIFI ?
        wifi().iconName :
        primary() === Network.Primary.WIRED ?
          wired().iconName :
          "network-no-route-symbolic")
    return <Gtk.Image
      iconName={icon}
      visible={primary
        .as(p => p !== Network.Primary.UNKNOWN)}
      pixelSize={18} />
  }

  const AudioIndicator = () => <Gtk.Image
    visible={bind(audio, "speakers")
      .as(rec => (rec?.length ?? 0) > 0)}
    iconName={bind(audio.defaultSpeaker, "volume-icon")}
    tooltipMarkup={bind(audio.defaultSpeaker, "volume")
      .as(v => "Volume: " + (v * 100).toFixed(0).toString() + "%")}
    pixelSize={18} />

  const MicrophoneIndicator = () => <Gtk.Image
    visible={bind(audio, "recorders")
      .as(rec => (rec?.length ?? 0) > 0)}
    iconName={bind(audio.defaultMicrophone, "volume-icon")}
    tooltipMarkup={bind(audio.defaultMicrophone, "volume")
      .as(v => (v * 100).toFixed(0).toString() + "%")}
    pixelSize={18} />

  const BatteryIndicator = () => <Gtk.Image
    visible={bind(battery, "is-present")}
    iconName={bind(battery, "battery-icon-name")}
    tooltipMarkup={bind(battery, "percentage")
      .as((p) => (p * 100).toFixed(0).toString() + "%")}
    pixelSize={18} />

  return <Gtk.ToggleButton
    cursor={Gdk.Cursor.new_from_name("pointer", null)}
    active={qsOpen}
    onClicked={() => setQsOpen(!qsOpen.peek())}
    ref={self => {
      const scroll = new Gtk.EventControllerScroll({
        flags: Gtk.EventControllerScrollFlags.VERTICAL,
      })
      scroll.connect("scroll", (_ctrl, _dx, dy) => {
        if (dy > 0)
          audio.defaultSpeaker.volume -= 0.025
        else
          audio.defaultSpeaker.volume += 0.025
        return false
      })
      self.add_controller(scroll)
    }}>
    <Gtk.Box
      spacing={4}
      orientation={vertical.as(v => v ?
        Gtk.Orientation.VERTICAL :
        Gtk.Orientation.HORIZONTAL)}>
      <ProfileIndicator />
      <BluetoothIndicator />
      <NetworkIndicator />
      <BatteryIndicator />
      <MicrophoneIndicator />
      <AudioIndicator />
      <DNDIndicator />
    </Gtk.Box>
  </Gtk.ToggleButton>
}
