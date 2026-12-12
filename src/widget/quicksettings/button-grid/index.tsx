import Gtk from "gi://Gtk?version=4.0"
import Powerprofiles from "./powerprofiles"
import ColorScheme from "./colorScheme"
import Bluetooth from "./bluetooth"
import Caffeinated from "./caffeinated"

export const ButtonGrid = ({ cols = 2 }:
  { cols?: number }) => {
  const items = [
    <Powerprofiles />,
    <ColorScheme />,
    <Bluetooth />,
    <Caffeinated />
  ];
  const columns = Math.max(1, cols)
  const rows = Array.from(
    { length: Math.ceil(items.length / columns) },
    (_, row) => (
      <Gtk.Box spacing={4}>
        {items.slice(row * columns, row * columns + columns)}
      </Gtk.Box>
    )
  )

  return <Gtk.Box orientation={Gtk.Orientation.VERTICAL} spacing={4}>
    {rows}
  </Gtk.Box>
}
