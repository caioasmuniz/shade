inputs:
{
  name = "shade-vm";
  meta.maintainers = [ ];

  # Python is kept simple; the type checker cannot see the test-driver helpers.
  skipTypeCheck = true;

  nodes.machine =
    { pkgs, ... }:
    {
      imports = [
        ./vm-base.nix
        (import ./module.nix inputs)
        inputs.home-manager.nixosModules.home-manager
      ];

      # greetd still requires a default session even when initial_session
      # auto-logs in; this one is only a fallback.
      services.greetd.settings.default_session = {
        command = "${pkgs.greetd}/bin/agreety --cmd ${pkgs.bash}/bin/bash";
      };

      virtualisation = {
        cores = 4;
        memorySize = 4096;
        resolution = {
          x = 1920;
          y = 1080;
        };
        # virtio-gpu gives Hyprland a DRM device; Mesa falls back to llvmpipe.
        qemu.options = [
          "-vga"
          "none"
          "-device"
          "virtio-gpu-pci"
        ];
      };

      hardware.graphics.enable = true;

      environment.sessionVariables = {
        LIBGL_ALWAYS_SOFTWARE = "1";
        WLR_NO_HARDWARE_CURSORS = "1";
      };

      # Fixtures the shell expects from a desktop session.
      services.pipewire = {
        enable = true;
        alsa.enable = true;
        pulse.enable = true;
        wireplumber.enable = true;
      };
      security.rtkit.enable = true;
      services.upower.enable = true;
      hardware.bluetooth.enable = true;
      networking.networkmanager.enable = true;

      # Keep a default sink around so `AstalWp` never exposes a null
      # `defaultSpeaker` (the bar and OSD bind to it unconditionally).
      services.pipewire.extraConfig.pipewire."99-test-sink" = {
        "context.objects" = [
          {
            factory = "adapter";
            args = {
              "factory.name" = "support.null-audio-sink";
              "node.name" = "test-sink";
              "node.description" = "Test Sink";
              "media.class" = "Audio/Sink";
              "object.linger" = true;
              "audio.position" = [
                "FL"
                "FR"
              ];
            };
          }
        ];
      };

      systemd.user.services.shade-shell = {
        wants = [
          "pipewire.service"
          "wireplumber.service"
        ];
        after = [
          "pipewire.service"
          "wireplumber.service"
        ];
      };

      environment.systemPackages = with pkgs; [
        glib
        grim
        imagemagick
        jq
        libnotify
        wl-clipboard
        wireplumber
        wtype
      ];
    };

  testScript = ''
    import json
    import shlex
    import time

    UID = 1000
    RUNTIME = f"/run/user/{UID}"
    BUS = f"unix:path={RUNTIME}/bus"
    HOME = "/home/test"
    USER_PATH = "/etc/profiles/per-user/test/bin:/run/current-system/sw/bin:/run/wrappers/bin"

    sig = ""
    wl = ""

    def user(cmd, check=True, timeout=None):
        env = (
            f"XDG_RUNTIME_DIR={RUNTIME} "
            f"DBUS_SESSION_BUS_ADDRESS={BUS} "
            f"HOME={HOME} PATH={USER_PATH} "
            f"HYPRLAND_INSTANCE_SIGNATURE={sig} "
            f"WAYLAND_DISPLAY={wl}"
        )
        run = "su -s /bin/sh test -c " + shlex.quote(env + " " + cmd)
        if check:
            return machine.succeed(run, timeout=timeout)
        return machine.execute(run, timeout=timeout)

    def layers():
        data = json.loads(user("hyprctl layers -j"))
        return [
            surface
            for monitor in data.values()
            for level in monitor["levels"].values()
            for surface in level
        ]

    def clients():
        return json.loads(user("hyprctl clients -j"))

    def locked():
        return json.loads(user("hyprctl -j locked"))["locked"]

    def dbus_owner():
        status, out = user(
            "gdbus call --session --dest org.freedesktop.DBus "
            "--object-path /org/freedesktop/DBus "
            "--method org.freedesktop.DBus.NameHasOwner "
            "com.caioasmuniz.shade_shell",
            check=False,
        )
        return status == 0 and "true" in out

    def wait_for(predicate, message, timeout=20):
        deadline = time.time() + timeout
        while time.time() < deadline:
            if predicate():
                return
            time.sleep(0.25)
        raise AssertionError(message)

    def wait_for_layers(above=True, baseline=0, message="layer count", timeout=15):
        def predicate():
            count = len(layers())
            return count > baseline if above else count <= baseline

        wait_for(predicate, message, timeout)

    start_all()
    machine.wait_for_unit("multi-user.target")
    machine.wait_for_unit("greetd.service")

    # The user manager and its bus come up slightly after greetd's PAM session.
    machine.wait_until_succeeds(f"test -S {RUNTIME}/bus", timeout=60)
    machine.wait_until_succeeds(
        f"test -S {RUNTIME}/hypr/*/.socket.sock", timeout=180)

    # UWSM only declares the session target once WAYLAND_DISPLAY and the
    # compositor are up. Poll instead of wait_for_unit, which fails early when
    # the target has not been queued yet.
    wait_for(
        lambda: user(
            "systemctl --user is-active --quiet graphical-session.target",
            check=False)[0] == 0,
        "graphical-session.target did not become active", timeout=60)

    # hyprctl and grim need the instance signature and Wayland socket.
    sig = machine.succeed(
        f"basename $(ls -d {RUNTIME}/hypr/* | head -1)").strip()
    wl = machine.succeed(
        f"basename $(ls {RUNTIME}/wayland-[0-9]* | head -1)").strip()

    wait_for(
        lambda: user(
            "systemctl --user is-active --quiet shade-shell.service",
            check=False)[0] == 0,
        "shade-shell did not become active", timeout=180)
    wait_for(dbus_owner, "shade-shell did not own its D-Bus name")

    restarts = machine.get_unit_property(
        "shade-shell.service", "NRestarts", user="test")
    assert restarts == "0", f"shade-shell restarted {restarts} times"

    # Let the initial render settle, then check the base surfaces.
    wait_for(
        lambda: len(layers()) >= 2,
        "wallpaper and bar surfaces did not appear", timeout=60)
    time.sleep(2)
    assert machine.get_unit_property(
        "shade-shell.service", "ActiveState", user="test") == "active"
    base = len(layers())
    assert base >= 2, f"expected wallpaper + bar layer surfaces, got {base}"
    machine.log(f"base layer surfaces: {[s['namespace'] for s in layers()]}")

    # Quicksettings exercises the ButtonGrid that used to crash at startup.
    user("shade-shell toggle quicksettings")
    wait_for_layers(
        above=True, baseline=base,
        message="quicksettings layer surface did not appear")

    status, _ = user("grim /tmp/shade-quicksettings.png", check=False)
    if status == 0:
        machine.copy_from_machine("/tmp/shade-quicksettings.png", ".")
    else:
        machine.log("grim failed; falling back to a QEMU screendump")
        machine.screenshot("shade-quicksettings")

    user("shade-shell toggle quicksettings")
    wait_for_layers(
        above=False, baseline=base,
        message="quicksettings layer surface did not disappear")

    # Settings is a regular toplevel window, not a layer surface.
    user("shade-shell toggle settings")
    wait_for(
        lambda: any(c.get("title") == "Shade Settings" for c in clients()),
        "settings window did not appear")

    # The bar can be toggled and restored.
    user("shade-shell toggle bar")
    wait_for_layers(
        above=False, baseline=base - 1,
        message="bar did not hide")
    user("shade-shell toggle bar")
    wait_for_layers(
        above=True, baseline=base - 1,
        message="bar did not come back")

    # Volume change must reveal the OSD and then hide it again.
    user("wpctl set-volume @DEFAULT_AUDIO_SINK@ 5%+")
    wait_for_layers(
        above=True, baseline=base,
        message="OSD layer surface did not appear", timeout=10)
    wait_for_layers(
        above=False, baseline=base,
        message="OSD layer surface did not hide", timeout=15)

    # A notification is another Astal window bound to the notification list.
    user("notify-send -a Shade 'Shade VM test' 'hello from the VM'")
    wait_for_layers(
        above=True, baseline=base,
        message="notification layer surface did not appear")
    wait_for_layers(
        above=False, baseline=base,
        message="notification layer surface did not disappear", timeout=15)

    # Restarting must re-acquire the D-Bus name and rebuild the surfaces.
    user("systemctl --user restart shade-shell.service")
    machine.wait_for_unit("shade-shell.service", user="test", timeout=90)
    wait_for(dbus_owner, "shade-shell did not recover its D-Bus name", timeout=60)
    wait_for_layers(
        above=True, baseline=1,
        message="layer surfaces did not return after restart", timeout=60)
    restarts = machine.get_unit_property(
        "shade-shell.service", "NRestarts", user="test")
    assert restarts == "0", f"shade-shell restarted {restarts} times"

    # Locking is the last interactive state change; try to unlock with the
    # test password, but do not fail the run if virtual input is unavailable.
    user("shade-shell lockscreen")
    wait_for(locked, "session did not lock", timeout=20)
    machine.log("session locked")

    user("wtype 'test'", check=False)
    user("wtype -k Return", check=False)
    try:
        wait_for(lambda: not locked(), "session did not unlock", timeout=20)
        machine.log("session unlocked via wtype")
    except AssertionError:
        machine.log("WARN: unlock via wtype failed; leaving the session locked")

    logs = machine.succeed("journalctl --no-pager -b _UID=1000")
    for pattern in (
        "JS ERROR",
        "Gjs-CRITICAL",
        "TypeError",
        "not a subclass",
        "MissingMethodError",
    ):
        assert pattern not in logs, f"found {pattern!r} in the user journal"

    machine.log("shade VM smoke test passed")
  '';
}
