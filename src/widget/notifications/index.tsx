import Notifd from "gi://AstalNotifd";
import Hyprland from "gi://AstalHyprland";
import Astal from "gi://Astal?version=4.0";
import Gtk from "gi://Gtk?version=4.0";
import { For, bind, createState, computed } from "gnim";
import Notification from "../common/notification";
import { app } from "#/App";

export default () => {
  const notifd = Notifd.get_default();
  const hyprland = Hyprland.get_default();

  const [notifs, setNotifs] = createState<Notifd.Notification[]>([])
  const dontDisturb = bind(notifd, "dont-disturb")

  return <Astal.Window
    ref={self => app.notifications = self}
    name={"notifications"}
    margin={12}
    class={["notifications"]}
    visible={computed(() =>
      notifs().length > 0 && !dontDisturb())
    }
    anchor={
      Astal.WindowAnchor.RIGHT |
      Astal.WindowAnchor.TOP |
      Astal.WindowAnchor.BOTTOM}
    monitor={bind(hyprland, "focused-monitor").as(m => m.id)}
    application={app}>
    <Gtk.Box
      orientation={Gtk.Orientation.VERTICAL}
      spacing={4}
      ref={() => notifd.connect("notified",
        (_self, id) => {
          setTimeout(() =>
            setNotifs(notifs.peek().filter(n => id !== n.id)), 5000)
          const notif = notifd.get_notification(id)
          if (notif)
            setNotifs(notifs.peek().concat(notif))
        })}>
      <For each={notifs.as(n => n.reverse())}>
        {(n: Notifd.Notification) =>
          <Notification
            closeAction={() => setNotifs(
              notifs.peek().filter(notif => n !== notif))}
            notif={n} />
        }
      </For>
    </Gtk.Box>
  </Astal.Window > as Astal.Window
}
