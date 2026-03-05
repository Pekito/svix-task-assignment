{ pkgs, lib, config, ... }:

{
  # Node.js
  languages.javascript = {
    enable = true;
    package = pkgs.nodejs_24;
    corepack.enable = true;  
  };

  # PostgreSQL
  services.postgres = {
    enable = true;
    package = pkgs.postgresql_18;
    listen_addresses = "127.0.0.1";
    port = 5432;

    initialDatabases = [
      { name = "app_dev"; }
    ];

    # Trust local connections so dev scripts just work
    initialScript = ''
      CREATE USER postgres WITH SUPERUSER PASSWORD 'postgres';
    '';
  };

  # Environment variables
  env = {
    DATABASE_URL = "postgresql://postgres:postgres@127.0.0.1:5432/app_dev";
    NODE_ENV = "development";
    LANG = "en_US.UTF-8";
  };

  # Run once when entering the shell
  enterShell = ''
    echo "──────────────────────────────────────"
    echo " Node $(node --version)  •  PostgreSQL ${config.services.postgres.package.version}"
    echo " DB: 127.0.0.1:5432  user=postgres  databases: app_dev"
    echo "──────────────────────────────────────"
    npm --version
  '';

  # Processes managed by `devenv up`
  processes = {
    dev.exec = "npm run dev"; 
  };
}
