import Astal from "gi://Astal?version=4.0";
import Mpris from "gi://AstalMpris";
import Apps from "gi://AstalApps"
import Gtk from "gi://Gtk?version=4.0";
import { For, bind } from "gnim";
import Adw from "gi://Adw?version=1";

const mpris = Mpris.get_default();
const apps = new Apps.Apps()

function lengthStr(length: number) {
  const min = Math.floor(length / 60);
  const sec = Math.floor(length % 60);
  const sec0 = sec < 10 ? "0" : "";
  return `${min}:${sec0}${sec}`;
}

const PlayerApp = ({ player }: { player: Mpris.Player }) =>
  <Gtk.Box
    hexpand
    halign={Gtk.Align.CENTER}
    spacing={4}>
    <Gtk.Image
      class={["icon"]}
      hexpand
      tooltipText={bind(player, "identity")
        .as(id => id || "")}
      iconName={bind(player, "entry")
        .as(entry => apps.exact_query(entry)[0]!.iconName)} />
    <Gtk.Label label={bind(player, "identity")
      .as(id => id || "")} />
  </Gtk.Box>

const CoverArt = ({ player }: { player: Mpris.Player }) =>
  <Gtk.Image
    file={bind(player, "cover-art")}
    class={["thumbnail"]}
    hexpand
  />

const TitleArtist = ({ player }: { player: Mpris.Player }) =>
  <Gtk.Box
    orientation={Gtk.Orientation.VERTICAL}
    hexpand>
    <Gtk.Label
      wrap
      maxWidthChars={10}
      class={["heading"]}
      label={bind(player, "title")}
    />
    <Gtk.Label
      class={["artist"]}
      label={bind(player, "artist")} />
  </Gtk.Box>

const PlaybackButtons = ({ player, slot }: { player: Mpris.Player, slot?: string }) =>
  <Gtk.Box slot={slot}>
    <Gtk.Button
      onClicked={() => player.previous()}
      visible={player.canGoPrevious}>
      <Gtk.Image iconName={"media-skip-backward-symbolic"} />
    </Gtk.Button>

    <Gtk.Button
      onClicked={() =>
        player.playbackStatus === Mpris.PlaybackStatus.PAUSED
          ? player.play() : player.pause()}>
      <Gtk.Image
        iconName={bind(player, "playback-status")
          .as(s => s === Mpris.PlaybackStatus.PLAYING
            ? "media-playback-pause-symbolic"
            : "media-playback-start-symbolic")} />
    </Gtk.Button>
    <Gtk.Button
      onClicked={() => player.next()}
      visible={player.canGoNext}>
      <Gtk.Image iconName={"media-skip-forward-symbolic"} />
    </Gtk.Button>
  </Gtk.Box>

const PlaybackStatus = ({ player }: { player: Mpris.Player }) =>
  <Gtk.Box orientation={Gtk.Orientation.VERTICAL}>
    <Astal.Slider
      class={["position"]}
      drawValue={false}
      onNotifyValue={({ value }) =>
        player.position = value}
      min={0}
      max={bind(player, "length")}
      visible={bind(player, "can-seek")}
      value={bind(player, "position")} />
    <Gtk.CenterBox>
      <Gtk.Label slot="start"
        label={bind(player, "position")
          .as(lengthStr)} />
      <PlaybackButtons slot="center" player={player} />
      <Gtk.Label slot="end"
        label={bind(player, "length")
          .as(lengthStr)} />
    </Gtk.CenterBox>
  </Gtk.Box>

export const MediaIcon = () =>
  <Gtk.Box spacing={4}
    visible={bind(mpris, "players")
      .as(p => p.length > 0)}>
    <Gtk.Image
      iconName={"media-playback-start-symbolic"}
      pixelSize={20}
    />
    <Adw.WindowTitle
      title={bind(mpris, "players")
        .as(p => p[0] ? p[0].title : "")}
      subtitle={bind(mpris, "players")
        .as(p => p[0] ? p[0].identity : "")}
    />
  </Gtk.Box>

export const Media = () => <Gtk.Box
  orientation={Gtk.Orientation.VERTICAL}
  spacing={4}
  visible={bind(mpris, "players")
    .as(p => p.length > 0)}>
  <For each={bind(mpris, "players")}>
    {(player: Mpris.Player) =>
      <Gtk.Box
        class={["card"]}
        orientation={Gtk.Orientation.VERTICAL}
        hexpand>
        <PlayerApp player={player} />
        <Gtk.Box>
          <CoverArt player={player} />
          <TitleArtist player={player} />
        </Gtk.Box>
        <PlaybackStatus player={player} />
      </Gtk.Box>
    }
  </For>
</Gtk.Box >
