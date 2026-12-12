{
  description = "Shade - Skill's Hyprland Adwaita Desktop Environment";

  inputs = {
    nixpkgs.url = "github:nixos/nixpkgs?ref=nixos-unstable";
    astal.url = "github:aylur/astal";
    home-manager = {
      url = "github:nix-community/home-manager";
      inputs.nixpkgs.follows = "nixpkgs";
    };
  };

  outputs =
    {
      self,
      nixpkgs,
      astal,
      ...
    }@inputs:
    let
      system = "x86_64-linux";
      pkgs = nixpkgs.legacyPackages.${system};

      astalPackages = with astal.packages.${system}; [
        apps
        auth
        battery
        bluetooth
        astal.packages.${system}.hyprland
        mpris
        network
        notifd
        powerprofiles
        tray
        wireplumber
        astal4
      ];

      nativeBuildInputs = with pkgs; [
        wrapGAppsHook4
        gobject-introspection
        meson
        pkg-config
        ninja
        desktop-file-utils
        libxml2
      ];

      buildInputs =
        with pkgs;
        [
          gsettings-desktop-schemas
          glib
          libadwaita
          libgtop
          libgweather
          libglycin-gtk4
          glycin-loaders
          glib-networking
          gtk4
          gtk4-layer-shell
          gjs
          nodejs
        ]
        ++ astalPackages;

      wrapperPackages = with pkgs; [
        brightnessctl
        bash
      ];
    in
    {
      packages.${system} = {
        default = import ./nix/desktop-shell.nix {
          inherit
            pkgs
            buildInputs
            nativeBuildInputs
            wrapperPackages
            ;
        };
      };

      nixosModules.default = import ./nix/module.nix inputs;

      homeModules.default = ./nix/home.nix;

      devShells.${system} = import ./nix/devshell.nix {
        inherit
          pkgs
          buildInputs
          nativeBuildInputs
          wrapperPackages
          ;
      };
      nixosConfigurations.vm = nixpkgs.lib.nixosSystem {
        inherit system;
        specialArgs = { inherit inputs; };
        modules = [
          ./nix/vm.nix
          self.nixosModules.default
          inputs.home-manager.nixosModules.home-manager
        ];
      };

      checks.${system} = {
        shade-vm = pkgs.testers.runNixOSTest (import ./nix/vm-test.nix inputs);
      };
    };
}
