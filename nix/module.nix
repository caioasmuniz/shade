inputs:
{
  config,
  lib,
  pkgs,
  ...
}:
let
  cfg = config.programs.shade;
  pkg = inputs.self.packages.${pkgs.stdenv.hostPlatform.system}.default;
in
{
  options.programs.shade = {
    enable = lib.mkEnableOption "Enables the shade desktop environment";
    shell = {
      enable = lib.mkOption {
        type = lib.types.bool;
        default = true;
        description = "Enable shade shell";
      };
      blur.enable = lib.mkOption {
        type = lib.types.bool;
        default = true;
        description = ''
          Enable layer rules to blur the widget's background in hyprland.
        '';
      };
      systemd.enable = lib.mkOption {
        type = lib.types.bool;
        default = true;
        description = ''
          Enable systemd integration for the shade shell.
        '';
      };
    };
  };
  config = lib.mkIf cfg.enable (
    lib.mkMerge [
      {
        programs.hyprland = {
          enable = true;
          withUWSM = true;
          package = pkgs.hyprland;
          portalPackage = pkgs.xdg-desktop-portal-hyprland;
        };

        services.power-profiles-daemon.enable = true;

        environment.sessionVariables = {
          MOZ_ENABLE_WAYLAND = "1";
          NIXOS_OZONE_WL = "1";
          SDL_VIDEODRIVER = "wayland";
        };
      }
      (lib.mkIf cfg.shell.enable {
        environment.systemPackages = [
          pkg
          pkgs.adwaita-icon-theme
          pkgs.gsettings-desktop-schemas
        ];

        # The lock screen authenticates with AstalAuth, which reads the
        # `astal-auth` PAM service. Without it unlocking always fails.
        security.pam.services.astal-auth = { };
      })
      (lib.mkIf (cfg.shell.enable && cfg.shell.systemd.enable) {
        systemd.user.services.shade-shell = {
          enable = true;
          description = "shade Desktop Shell";

          after = [
            "graphical-session-pre.target"
            "graphical-session.target"
          ];

          wantedBy = [
            "graphical-session.target"
            "tray.target"
          ];

          partOf = [
            "graphical-session.target"
            "tray.target"
          ];

          serviceConfig = {
            Type = "dbus";
            ExecStart = "${lib.getExe pkg}";
            BusName = "com.caioasmuniz.shade_shell";
            Restart = "on-failure";
            KillMode = "mixed";
          };
        };
      })
    ]
  );
}
