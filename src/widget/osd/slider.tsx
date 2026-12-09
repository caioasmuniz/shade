import Gtk from "gi://Gtk?version=4.0"
import type { Accessor } from "gnim"

export default ({ value, iconName }: {
  value: Accessor<number>,
  iconName: string | Accessor<string>
}) =>
  <Gtk.Box
    class={["slider"]}
    spacing={8}>
    <Gtk.Image
      iconName={iconName}
      pixelSize={20} />
    <Gtk.LevelBar
      hexpand
      value={value}
    />
    <Gtk.Label
      class={["heading"]}
      label={value.as(v =>
        Math.floor(v * 100)
          .toString()
          .concat("%"))
      }
    />
  </Gtk.Box>
