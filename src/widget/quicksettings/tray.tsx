import { app } from "#/App";
import { useSettings } from "#/lib/settings";
import AstalIO from "gi://AstalIO?version=0.1";
import Tray from "gi://AstalTray";
import Gtk from "gi://Gtk?version=4.0";
import { Accessor, bind, For } from "gnim";
import { setQsOpen } from "..";
import { setScreelocked } from "..";


export const TrayBox = () => {
  const tray = Tray.get_default();

  const LockButton = () => (
    <Gtk.Button
      class={["circular"]}
      onClicked={() => {
        setScreelocked(true)
      }}
    >
      <Gtk.Image iconName={"system-lock-screen-symbolic"} />
    </Gtk.Button>
  );

  const PowerButton = () => (
    <Gtk.Button
      class={["circular", "destructive-action"]}
      onClicked={() => {
        AstalIO.Process.exec_asyncv(
          ["bash", "-c", "systemctl poweroff"], null);
      }}
    >
      <Gtk.Image iconName={"system-shutdown-symbolic"} />
    </Gtk.Button>
  );

  const RotateButton = () => {
    const barCfg = useSettings().bar
    return <Gtk.Button
      class={["circular"]}
      onClicked={() => {
        if (barCfg.position.peek() > 8)
          barCfg.setPosition(2)
        else
          barCfg.setPosition(barCfg.position.peek() * 2)
      }}>
      <Gtk.Image iconName={"object-rotate-right-symbolic"} />
    </Gtk.Button>
  }

  const SettingsButton = () => <Gtk.Button
    class={["circular"]}
    onClicked={() => {
      app.settings.visible = true;
      setQsOpen(false);
    }}>
    <Gtk.Image iconName={"preferences-system-symbolic"} />
  </Gtk.Button>

  return <Gtk.FlowBox
    rowSpacing={4}
    columnSpacing={4}>
    <For each={bind(tray, "items")}>
      {((item: Tray.TrayItem) =>
        <Gtk.MenuButton
          class={["circular"]}
          ref={self => {
            self.insert_action_group("dbusmenu", item.actionGroup)
          }}
          tooltipMarkup={bind(item, "tooltip-markup")}
          popover={undefined}
          //actionGroup={bind(item, "actionGroup").as(ag => ["dbusmenu", ag])}
          menuModel={item.menuModel}>
          <Gtk.Image gicon={item.gicon} />
        </Gtk.MenuButton>
      )}
    </For>
    <SettingsButton />
    <RotateButton />
    <LockButton />
    <PowerButton />
  </Gtk.FlowBox>
}