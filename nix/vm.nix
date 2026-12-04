{
  pkgs,
  lib,
  inputs,
  ...
}:
{
  boot.loader.systemd-boot.enable = true;
  boot.loader.efi.canTouchEfiVariables = true;
  users.users.test = {
    isNormalUser = true;
    extraGroups = [ "wheel" ];
    initialPassword = "test";
  };

  programs.regreet.enable = true;
  services.greetd = {
    enable = true;
    settings = {
      initial_session = {
        command = "${lib.getExe pkgs.uwsm} start hyprland-uwsm.desktop";
        user = "test";
      };
    };
  };
  services.qemuGuest.enable = true;
  services.spice-vdagentd.enable = true;

  virtualisation.vmVariant.virtualisation = {
    memorySize = 2048;
    cores = 3;
  };

  environment.systemPackages = with pkgs; [
    firefox
    moonlight-qt
    ghostty
    btop
  ];

  programs.shade.enable = true;

  home-manager = {
    useGlobalPkgs = true;
    useUserPackages = true;
    users.test = {
      imports = [ inputs.self.homeModules.default ];
      home.stateVersion = "25.05";
    };
  };

  system.stateVersion = "25.05";
}
