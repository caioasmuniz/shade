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

  return <Gtk.Grid rowSpacing={4} columnSpacing={4}
    ref={(self) => items.forEach(
      (item, index) =>
        self.attach(
          item as Gtk.Widget,
          index % cols,
          index / cols,
          1, 1
        )
    )}>
  </Gtk.Grid>
}