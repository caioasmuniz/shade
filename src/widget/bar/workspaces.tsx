import Hyprland from "gi://AstalHyprland"
import Apps from "gi://AstalApps"
import Adw from "gi://Adw?version=1"
import Gtk from "gi://Gtk?version=4.0"
import { bind, For, Accessor, With } from "gnim"

const hyprland = Hyprland.get_default()

const apps = new Apps.Apps({
  nameMultiplier: 4,
  entryMultiplier: 1,
  executableMultiplier: 1,
  descriptionMultiplier: 1,
})

const getIcon = (client: Hyprland.Client) => {
  switch (client.class) {
    case "code-url-handler":
      return "vscode"
    default:
      return apps.fuzzy_query(client.class)[0]?.iconName ||
        apps.fuzzy_query(client.title)[0]?.iconName ||
        apps.fuzzy_query(client.initialTitle)[0]?.iconName ||
        "image-missing-symbolic"
  }
}

export default ({ monitor, vertical, slot }:
  { monitor: Hyprland.Monitor, vertical: Accessor<boolean>, slot?: string }) =>
  <Gtk.Box
    slot={slot}
    orientation={vertical.as(v => v ?
      Gtk.Orientation.VERTICAL :
      Gtk.Orientation.HORIZONTAL)}
    spacing={8}>
    <For each={bind(hyprland, "workspaces")
      .as(ws => ws
        .filter(ws => ws.get_monitor() === monitor)
        .sort((a, b) => a.id - b.id)
      )
    }>
      {(ws: Hyprland.Workspace) => <Adw.ToggleGroup
        orientation={vertical.as(v => v ?
          Gtk.Orientation.VERTICAL :
          Gtk.Orientation.HORIZONTAL)}
        class={[ws.id < 0 ? "success" : ""]}
        activeName={bind(hyprland, "focused-client")
          .as(client => client && client.workspace === ws ?
            client.address : null as unknown as string
          )
        }
      >
        <For each={bind(ws, "clients")}>
          {(client: Hyprland.Client) =>
            <Adw.Toggle
              name={client.address}
              iconName={getIcon(client)}
              child={<Gtk.Image
                iconName={getIcon(client)}
                pixelSize={24}
              >
                <Gtk.GestureClick
                  onPressed={() => client.focus()}
                />
              </Gtk.Image> as Gtk.Widget} />}
        </For>
        {/* create toggle when ws is empty */}
        <With value={bind(ws, "clients").as(c => c.length < 1)}>
          {(c: boolean) => c ?
            <Adw.Toggle /> : null}
        </With>
      </Adw.ToggleGroup>}
    </For>
  </Gtk.Box> as Gtk.Box