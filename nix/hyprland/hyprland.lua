-- Shade Hyprland configuration.
-- See https://wiki.hypr.land/Configuring/

------------------
---- MONITORS ----
------------------

hl.monitor({
  output = "",
  mode = "preferred",
  position = "auto-left",
  scale = "auto",
})

---------------------
---- WORKSPACES -----
---------------------

hl.workspace_rule({
  workspace = "special:scratchpad",
  on_created_empty = "[pseudo; size 1920 1080] ghostty",
})

----------------------
---- LOOK AND FEEL ---
----------------------

hl.config({
  general = {
    gaps_in = 2,
    gaps_out = 4,
    float_gaps = 4,
    border_size = 2,
    col = {
      active_border = "0xffa6e3a1",
      inactive_border = "0xFF313244",
    },
    resize_on_border = true,
    hover_icon_on_border = true,
    snap = {
      enabled = true,
      respect_gaps = true,
    },
  },
  group = {
    col = {
      border_active = "0xff1e1e2e",
      border_inactive = "0xffcba6f7",
    },
  },
  decoration = {
    rounding = 12,
    blur = {
      enabled = true,
      passes = 2,
      special = true,
      popups = true,
    },
    shadow = {
      enabled = true,
      range = 4,
      render_power = 4,
    },
  },
  animations = {
    enabled = true,
    workspace_wraparound = true,
  },
  binds = {
    hide_special_on_workspace_change = true,
  },
  misc = {
    animate_manual_resizes = true,
    animate_mouse_windowdragging = false,
    vrr = 1,
    enable_swallow = true,
    swallow_regex = "ghostty",
    layers_hog_keyboard_focus = true,
    focus_on_activate = true,
    disable_splash_rendering = true,
    disable_hyprland_logo = true,
  },
  xwayland = {
    force_zero_scaling = true,
    create_abstract_socket = true,
  },
  dwindle = {
    preserve_split = true,
  },
})

----------------
---- INPUT ----
----------------

hl.config({
  input = {
    kb_layout = "br,us",
    follow_mouse = 1,
    accel_profile = "flat",
    touchpad = {
      natural_scroll = true,
      scroll_factor = 0.5,
    },
  },
})

----------------------
---- ANIMATIONS ------
----------------------

hl.animation({ leaf = "windows", enabled = true, speed = 5, bezier = "default", style = "slide" })
hl.animation({ leaf = "layers", enabled = true, speed = 5, bezier = "default", style = "slide" })
hl.animation({ leaf = "border", enabled = true, speed = 10, bezier = "default" })
hl.animation({ leaf = "fadePopups", enabled = true, speed = 5, bezier = "default" })
hl.animation({ leaf = "workspaces", enabled = true, speed = 5, bezier = "default", style = "slidevert" })
hl.animation({ leaf = "monitorAdded", enabled = true, speed = 5, bezier = "default" })

----------------
---- GESTURES --
----------------

hl.gesture({ fingers = 3, direction = "vertical", action = "workspace" })
hl.gesture({ fingers = 3, direction = "swipe", mods = "SUPER", action = "move" })
hl.gesture({ fingers = 3, direction = "swipe", mods = "SUPERCONTROL", action = "resize" })
hl.gesture({ fingers = 4, direction = "vertical", action = "special", workspace_name = "scratchpad" })

----------------
---- LAYERS ----
----------------

hl.layer_rule({
  match = { namespace = "selection" },
  no_anim = true,
})

-- Blur the shade shell's gtk4-layer-shell surfaces.
hl.layer_rule({
  match = { namespace = "gtk4-layer-shell" },
  blur = true,
  ignore_alpha = 0,
})

-----------------
---- AUTOSTART ---
-----------------

hl.on("hyprland.start", function()
  hl.exec_cmd("hyprctl setcursor Adwaita 24")
end)

-----------------
---- KEYBINDS ---
-----------------

-- Applications
hl.bind("SUPER + Return", hl.dsp.exec_cmd("uwsm-app -t service -- com.mitchellh.ghostty.desktop"))
hl.bind("SUPER + B", hl.dsp.exec_cmd("uwsm-app -t service -- firefox.desktop"))
hl.bind("SUPER + V", hl.dsp.exec_cmd("pkill pwvucontrol || pwvucontrol"))
hl.bind("SUPER + E", hl.dsp.exec_cmd("uwsm-app -t service -- org.gnome.Nautilus.desktop"))
hl.bind("SUPER + SHIFT + V", hl.dsp.exec_cmd("pkill wvkbd || wvkbd-mobintl"))

-- Screenshots
hl.bind("SUPER + Print", hl.dsp.exec_cmd("hyprshot -m window"))
hl.bind("Print", hl.dsp.exec_cmd("hyprshot -m output"))
hl.bind("SUPER + SHIFT + Print", hl.dsp.exec_cmd("hyprshot -m region"))

-- Session
hl.bind("SUPER + SHIFT + R", hl.dsp.exec_cmd("hyprctl reload; notify-send 'Hyprland had just reloaded!'"))
hl.bind("SUPER + SHIFT + Q", hl.dsp.exec_cmd("pkill Hyprland"))

-- Window management
hl.bind("SUPER + SHIFT + F", hl.dsp.window.float({ action = "toggle" }))
hl.bind("SUPER + SHIFT + G", hl.dsp.group.toggle())
hl.bind("SUPER + G", hl.dsp.group.next())
hl.bind("SUPER + Q", hl.dsp.window.close())
hl.bind("SUPER + P", hl.dsp.window.pseudo())
hl.bind("SUPER + SHIFT + P", function()
  hl.dispatch(hl.dsp.window.float({ action = "enable" }))
  hl.dispatch(hl.dsp.window.resize({ x = 1920, y = 1080 }))
  hl.dispatch(hl.dsp.window.float({ action = "disable" }))
  hl.dispatch(hl.dsp.window.pseudo())
end)
hl.bind("SUPER + F", hl.dsp.window.fullscreen())

-- Scratchpad
hl.bind("Pause", hl.dsp.workspace.toggle_special("scratchpad"))
hl.bind("Insert", hl.dsp.workspace.toggle_special("scratchpad"))
hl.bind("SUPER + Insert", hl.dsp.window.move({ workspace = "special:scratchpad" }))
hl.bind("SUPER + Pause", hl.dsp.window.move({ workspace = "special:scratchpad" }))

-- Media
hl.bind("XF86AudioMedia", hl.dsp.exec_cmd("playerctl play-pause"))
hl.bind("XF86AudioPlay", hl.dsp.exec_cmd("playerctl play-pause"))
hl.bind("XF86AudioStop", hl.dsp.exec_cmd("playerctl stop"))
hl.bind("XF86AudioPrev", hl.dsp.exec_cmd("playerctl previous"))
hl.bind("XF86AudioNext", hl.dsp.exec_cmd("playerctl next"))

-- Focus
hl.bind("SUPER + left", hl.dsp.focus({ direction = "left" }))
hl.bind("SUPER + right", hl.dsp.focus({ direction = "right" }))
hl.bind("SUPER + up", hl.dsp.focus({ direction = "up" }))
hl.bind("SUPER + down", hl.dsp.focus({ direction = "down" }))
hl.bind("SUPER + j", hl.dsp.focus({ direction = "left" }))
hl.bind("SUPER + l", hl.dsp.focus({ direction = "right" }))
hl.bind("SUPER + i", hl.dsp.focus({ direction = "up" }))
hl.bind("SUPER + k", hl.dsp.focus({ direction = "down" }))

-- Move windows
hl.bind("SUPER + SHIFT + left", hl.dsp.window.move({ direction = "left" }))
hl.bind("SUPER + SHIFT + right", hl.dsp.window.move({ direction = "right" }))
hl.bind("SUPER + SHIFT + up", hl.dsp.window.move({ direction = "up" }))
hl.bind("SUPER + SHIFT + down", hl.dsp.window.move({ direction = "down" }))
hl.bind("SUPER + SHIFT + j", hl.dsp.window.move({ direction = "left" }))
hl.bind("SUPER + SHIFT + l", hl.dsp.window.move({ direction = "right" }))
hl.bind("SUPER + SHIFT + i", hl.dsp.window.move({ direction = "up" }))
hl.bind("SUPER + SHIFT + k", hl.dsp.window.move({ direction = "down" }))

-- Workspaces
hl.bind("SUPER + ALT + up", hl.dsp.focus({ workspace = "-1" }))
hl.bind("SUPER + ALT + down", hl.dsp.focus({ workspace = "+1" }))
hl.bind("SUPER + ALT + i", hl.dsp.focus({ workspace = "-1" }))
hl.bind("SUPER + ALT + k", hl.dsp.focus({ workspace = "+1" }))

-- Move windows between monitors and workspaces
hl.bind("SUPER + SHIFT + ALT + left", hl.dsp.window.move({ monitor = "-1" }))
hl.bind("SUPER + SHIFT + ALT + right", hl.dsp.window.move({ monitor = "+1" }))
hl.bind("SUPER + SHIFT + ALT + up", hl.dsp.window.move({ workspace = "-1" }))
hl.bind("SUPER + SHIFT + ALT + down", hl.dsp.window.move({ workspace = "+1" }))
hl.bind("SUPER + SHIFT + ALT + i", hl.dsp.window.move({ workspace = "-1" }))
hl.bind("SUPER + SHIFT + ALT + k", hl.dsp.window.move({ workspace = "+1" }))

-- Audio
hl.bind("XF86AudioMute", hl.dsp.exec_cmd("wpctl set-mute @DEFAULT_AUDIO_SINK@ toggle"))
hl.bind("XF86AudioMicMute", hl.dsp.exec_cmd("wpctl set-mute @DEFAULT_AUDIO_SOURCE@ toggle"))
hl.bind("XF86AudioRaiseVolume", hl.dsp.exec_cmd("wpctl set-volume -l '1.0' @DEFAULT_AUDIO_SINK@ 5%+"), { locked = true, repeating = true })
hl.bind("XF86AudioLowerVolume", hl.dsp.exec_cmd("wpctl set-volume -l '1.0' @DEFAULT_AUDIO_SINK@ 5%-"), { locked = true, repeating = true })

-- Mouse
hl.bind("SUPER + mouse:272", hl.dsp.window.drag(), { mouse = true })
hl.bind("SUPER + mouse:273", hl.dsp.window.resize(), { mouse = true })

-- Resize with the keyboard
hl.bind("SUPER + CONTROL + left", hl.dsp.window.resize({ x = -64, y = 0, relative = true }), { repeating = true })
hl.bind("SUPER + CONTROL + right", hl.dsp.window.resize({ x = 64, y = 0, relative = true }), { repeating = true })
hl.bind("SUPER + CONTROL + up", hl.dsp.window.resize({ x = 0, y = -64, relative = true }), { repeating = true })
hl.bind("SUPER + CONTROL + down", hl.dsp.window.resize({ x = 0, y = 64, relative = true }), { repeating = true })
hl.bind("SUPER + CONTROL + j", hl.dsp.window.resize({ x = -64, y = 0, relative = true }), { repeating = true })
hl.bind("SUPER + CONTROL + l", hl.dsp.window.resize({ x = 64, y = 0, relative = true }), { repeating = true })
hl.bind("SUPER + CONTROL + i", hl.dsp.window.resize({ x = 0, y = -64, relative = true }), { repeating = true })
hl.bind("SUPER + CONTROL + k", hl.dsp.window.resize({ x = 0, y = 64, relative = true }), { repeating = true })

-- Brightness
hl.bind("XF86MonBrightnessUp", hl.dsp.exec_cmd("brightnessctl set +5%"), { repeating = true })
hl.bind("XF86MonBrightnessDown", hl.dsp.exec_cmd("brightnessctl set -5%"), { repeating = true })

--------------------
---- PLUGINS ------
--------------------

-- The dynamic-cursors plugin is optional. Only configure it when it is
-- actually loaded, otherwise `hl.config` reports unknown keys.
if hl.get_config("plugin.dynamic_cursors.enabled") ~= nil then
  hl.config({
    plugin = {
      dynamic_cursors = {
        enabled = true,
        mode = "none",
        shake = {
          enabled = true,
          threshold = 3.0,
          timeout = 1000,
          limit = 4.0,
          speed = 0.0,
        },
        hyprcursor = {
          enabled = true,
          nearest = false,
          fallback = "default",
        },
      },
    },
  })
end
