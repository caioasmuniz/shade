inputs:
{
  config,
  lib,
  pkgs,
  ...
}:
let
  cfg = config.programs.shade;
  pkg = inputs.self.packages.${pkgs.system}.default;
in
{
  imports = [
    inputs.hyprland.nixosModules.default
    ./hyprland
  ];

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
    };
  };
  config = lib.mkIf cfg.enable (
    lib.mkMerge [
      # (lib.mkIf cfg.shell.enable {
        # environment.systemPackages = [
          # pkg
          # pkgs.adwaita-icon-theme
        # ];
        # security.pam.services.astal-auth = {};
        # programs.hyprland.settings.exec-once = [ "uwsm-app -t service -- shade-shell" ];
      # })
      # (lib.mkIf cfg.shell.blur.enable {
        # programs.hyprland.extraConfig = ''
          # layerrule=  blur on, match:namespace gtk4-layer-shell
          # layerrule= ignore_alpha 0, match:namespace gtk4-layer-shell
        # '';
      # })
    ]
  );
}
