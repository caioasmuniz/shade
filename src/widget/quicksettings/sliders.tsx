import Wireplumber from "gi://AstalWp"
import { bind } from "gnim"
import Brightness from "#/lib/brightness"
import { AudioEndpointControl } from "../common/audioControl"
import { Slider } from "../common/slider"

const audio = Wireplumber.get_default()!.audio

export const AudioConfig = () =>
  <AudioEndpointControl
    visible={bind(audio, 'speakers')
      .as(s => (s?.length ?? 0) > 0)}
    defaultDevice={audio.defaultSpeaker}
    devices={bind(audio, 'speakers').as(s => s ?? [])}
  />

export const MicConfig = () =>
  <AudioEndpointControl
    visible={bind(audio, 'microphones')
      .as(m => (m?.length ?? 0) > 0)}
    defaultDevice={audio.defaultMicrophone}
    devices={bind(audio, "microphones").as(m => m ?? [])}
  />

export const BrightnessSlider = () => {
  const brightness = Brightness.get_default();
  return <Slider
    visible={bind(brightness, "screen")
      .as((v) => v > 0)}
    icon={"display-brightness-symbolic"}
    min={1}
    max={100}
    value={bind(brightness, "screen")
      .as((v) => v * 100)}
    setValue={(value) => (
      brightness.set({ screen: value / 100 }))}
  />
}
