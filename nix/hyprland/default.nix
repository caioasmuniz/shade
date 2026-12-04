{
  config,
  lib,
  pkgs,
  ...
}:
let
  cfg = config.programs.shade.hyprland;
in
{
  options.programs.shade.hyprland.enable = lib.mkOption {
    type = lib.types.bool;
    default = true;
    description = "Enable the shade Hyprland configuration";
  };

  config = lib.mkIf cfg.enable {
    # Packages referenced by the Lua configuration.
    home.packages = with pkgs; [
      hyprshot
      playerctl
      wvkbd
      libnotify
      uwsm
    ];

    wayland.windowManager.hyprland = {
      enable = true;

      # Use Hyprland's Lua configuration format.
      configType = "lua";

      # Hyprland and its portal are installed by the NixOS module.
      package = lib.mkDefault null;
      portalPackage = lib.mkDefault null;

      # UWSM already handles the systemd session integration.
      systemd.enable = lib.mkDefault false;

      # The whole configuration lives in `hyprland.lua` and is imported here.
      extraConfig = builtins.readFile ./hyprland.lua;
    };
  };
}
