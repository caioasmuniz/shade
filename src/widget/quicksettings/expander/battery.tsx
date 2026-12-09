import AstalBattery from "gi://AstalBattery";
import GLib from "gi://GLib";
import Gtk from "gi://Gtk?version=4.0";
import { bind, computed } from "gnim";

const battery = AstalBattery.get_default()

const charging = bind(battery, "charging")
const timeToEmpty = bind(battery, "time-to-empty")
const timeToFull = bind(battery, "time-to-full")

const timeTo = computed(() =>
  charging() ? timeToFull() : -timeToEmpty())

export const BatteryIcon = () =>
  <Gtk.Box
    spacing={4}
    hexpand
    halign={Gtk.Align.CENTER}
    visible={bind(battery, "is-present")}>
    <Gtk.Image
      iconName={bind(battery, "icon-name")}
      pixelSize={20}
    />
    <Gtk.Box orientation={Gtk.Orientation.VERTICAL}>
      <Gtk.Label
        label={bind(battery, "percentage")
          .as(p => (p * 100).toString() + "%")}
      />
      <Gtk.Label
        label={timeTo.as(timeTo =>
          timeTo === 0 ? "Full" :
            (GLib.DateTime
              .new_from_unix_utc(timeTo)!
              .format("%T")) +
            (timeTo < 0 ? " to empty" : " to full")
        )}
      />
    </Gtk.Box>
  </Gtk.Box>

export const Battery = () => <Gtk.Box
  orientation={Gtk.Orientation.VERTICAL}
  class={["card"]}
  spacing={4}
  visible={bind(battery, "is-present")}
>
  <Gtk.Label
    class={["title-3"]}
    label={"Battery Info"}
    halign={Gtk.Align.CENTER}
  />
  <Gtk.Label
    halign={Gtk.Align.START}
    label={timeTo.as(timeTo =>
      `${timeTo < 0 ?
        "Discharged" : "Charged"
      } in: ${GLib.DateTime
        .new_from_unix_utc(timeTo)!
        .format("%kh %Mm %Ss")}`
    )}
  />
  <Gtk.Label
    halign={Gtk.Align.START}
    label={bind(battery, "energy-rate").as(rate =>
      `Rate of ${battery.get_charging() ?
        "Charge" : "discharge"}: ${rate.toFixed(2)}W`)}
  />
  <Gtk.Label
    halign={Gtk.Align.START}
    label={bind(battery, "energy").as(energy =>
      `Energy: ${energy.toFixed(2)}/${battery.energyFull.toFixed(0)}Wh`)}
  />
  <Gtk.LevelBar
    value={bind(battery, "percentage")}
    widthRequest={100}
    heightRequest={50}>
    <Gtk.Label label={bind(battery, "percentage")
      .as(p => `${(p * 100).toFixed(0)}%`)} />
  </Gtk.LevelBar>
</Gtk.Box>
