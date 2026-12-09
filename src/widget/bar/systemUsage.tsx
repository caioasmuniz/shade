import GTop from "gi://GTop";
import { useSettings } from "../../lib/settings";
import Gtk from "gi://Gtk?version=4.0";
import Gdk from "gi://Gdk?version=4.0";
import AstalIO from "gi://AstalIO?version=0.1";
import { Accessor, createState } from "gnim";

// GirGen misses GTop's out-param getter functions, they exist at runtime
const gtop = GTop as unknown as {
  glibtop_get_cpu(cpu: GTop.glibtop_cpu): void
  glibtop_get_mem(mem: GTop.glibtop_mem): void
  glibtop_get_fsusage(usage: GTop.glibtop_fsusage, path: string): void
}


export default ({ vertical }: { vertical: Accessor<boolean> }) => {
  const settings = useSettings()

  const [lastCpuTop, setLastCpuTop] = createState(new GTop.glibtop_cpu())
  const [cpu, setCpu] = createState(0)
  const [memory, setMemory] = createState(0)
  const [disk, setDisk] = createState(0)
  const [temp, setTemp] = createState(0)
  const INTERVAL = 1000;

  setInterval(() => {
    const cpuTop = new GTop.glibtop_cpu()
    gtop.glibtop_get_cpu(cpuTop);
    const total = cpuTop.total - lastCpuTop.peek().total;
    const user = cpuTop.user - lastCpuTop.peek().user;
    const sys = cpuTop.sys - lastCpuTop.peek().sys;
    const nice = cpuTop.nice - lastCpuTop.peek().nice;
    setLastCpuTop(cpuTop)
    setCpu((user + sys + nice) / total);

    const memTop = new GTop.glibtop_mem()
    gtop.glibtop_get_mem(memTop);
    setMemory(memTop.user / memTop.total);

    const diskTop = new GTop.glibtop_fsusage()
    gtop.glibtop_get_fsusage(diskTop, "/");
    setDisk(diskTop.bavail / diskTop.bfree);

    if (settings.bar.tempPath.peek())
      setTemp(parseInt(
        AstalIO.Process.exec(`cat ${settings.bar.tempPath}`)
      ) / 100000)
    else
      setTemp(-1)
  }, INTERVAL)

  const Indicator = ({ value, label, unit, vertical, visible = true }:
    {
      value: Accessor<number>,
      label: string,
      unit: string,
      vertical: Accessor<boolean>,
      visible?: Accessor<boolean> | boolean
    }) => <Gtk.Box
      visible={visible}
      spacing={2}
      orientation={Gtk.Orientation.VERTICAL}
    >
      <Gtk.Box
        spacing={vertical.as(v => v ? 0 : 4)}
        orientation={vertical.as(v => v ?
          Gtk.Orientation.VERTICAL :
          Gtk.Orientation.HORIZONTAL)}
      >
        <Gtk.Label
          label={label}
          class={["caption-heading", "numeral"]} />
        <Gtk.Label
          class={["caption", "numeral"]}
          label={value.as(v => (v * 100)
            .toFixed(0)
            .concat(unit))} />
      </Gtk.Box>
      <Gtk.LevelBar
        orientation={vertical.as(v => v ?
          Gtk.Orientation.VERTICAL :
          Gtk.Orientation.HORIZONTAL)}
        halign={Gtk.Align.CENTER}
        valign={Gtk.Align.CENTER}
        inverted={vertical}
        value={value}
        widthRequest={vertical.as(v => v ? -1 : 50)}
        heightRequest={vertical.as(v => v ? 50 : -1)}
      />
    </Gtk.Box>

  return <Gtk.Button
    cursor={Gdk.Cursor.new_from_name("pointer", null)}
    onClicked={() =>
      settings.bar.systemMonitor.peek() ?
        AstalIO.Process.exec_async(
          settings.bar.systemMonitor.peek(), null) : null}>
    <Gtk.Box
      orientation={vertical.as(v => v ?
        Gtk.Orientation.VERTICAL :
        Gtk.Orientation.HORIZONTAL)}
      spacing={12}>
      <Indicator
        vertical={vertical}
        value={cpu}
        label="CPU"
        unit="%" />
      <Indicator
        vertical={vertical}
        value={memory}
        label="RAM"
        unit="%" />
      <Indicator
        visible={temp.as(t => t >= 0)}
        vertical={vertical}
        value={temp}
        label="TEMP"
        unit="°C" />
      <Indicator
        vertical={vertical}
        visible={settings.bar.showDiskUsage}
        value={disk}
        label="DISK"
        unit="%" />
    </Gtk.Box>
  </Gtk.Button >
}