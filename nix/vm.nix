{
  pkgs,
  ...
}:
{
  imports = [ ./vm-base.nix ];

  programs.regreet.enable = true;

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
}
