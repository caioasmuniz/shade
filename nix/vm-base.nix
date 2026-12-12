{
  lib,
  pkgs,
  ...
}:
{
  users.users.test = {
    isNormalUser = true;
    extraGroups = [
      "wheel"
      "audio"
      "video"
      "render"
      "input"
    ];
    initialPassword = "test";
  };

  programs.shade.enable = true;

  # Auto-login into the same UWSM/Hyprland entry point used on a real install.
  services.greetd = {
    enable = true;
    settings.initial_session = {
      command = "${lib.getExe pkgs.uwsm} start hyprland-uwsm.desktop";
      user = "test";
    };
  };

  services.qemuGuest.enable = true;
  services.spice-vdagentd.enable = true;

  home-manager = {
    useGlobalPkgs = true;
    useUserPackages = true;
    users.test = {
      imports = [ ./home.nix ];
      home.stateVersion = "25.05";
    };
  };

  system.stateVersion = "25.05";
}
