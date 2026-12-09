import Astal from "gi://Astal?version=4.0"
import Gtk from "gi://Gtk?version=4.0"
import type { Accessor } from "gnim"

type SliderProps = {
  icon: Accessor<string> | string,
  visible?: Accessor<boolean> | boolean,
  min: number,
  max: number,
  value: Accessor<number>,
  setValue: (value: number) => void,
}
export const Slider = (props: SliderProps) =>
  <Gtk.Box
    class={["slider"]}
    spacing={4}
    visible={props.visible}>
    <Gtk.Image iconName={props.icon} />
    <Astal.Slider
      hexpand
      min={props.min}
      max={props.max}
      onChangeValue={(_, _scroll, value) => {
        props.setValue(value)
        return false
      }}
      value={props.value} />
    <Gtk.Label
      class={["heading"]}
      label={props.value.as(v => v
        .toFixed(0)
        .toString()
        .concat("%"))
      } />
  </Gtk.Box>
