{
  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs";
    flakelight.url = "github:nix-community/flakelight";

    # Pin Playwright browser binaries so the dev shell uses NixOS-patched
    # executables instead of the incompatible upstream downloads.
    playwright.url = "github:pietdevries94/playwright-web-flake/1.58.2";
  };

  outputs =
    { flakelight, playwright, ... }@inputs:
    flakelight ./. ({
      inherit inputs;

      # Expose the Playwright packages through pkgs so the dev shell can use a
      # single package set for both the regular toolchain and the patched browsers.
      withOverlays = [
        (final: prev: {
          inherit (playwright.packages.${prev.system}) playwright-test playwright-driver;
        })
      ];

      devShell = pkgs: {
        packages = [
          pkgs.git
          pkgs.openssl
          pkgs.pnpm
          pkgs.bun
          pkgs.nodejs_22
          pkgs.nodePackages.prettier
          pkgs.jdk
          pkgs.kotlin
          pkgs.gradle

          # Provide a working Playwright CLI plus the Nix-store browser bundle so
          # tests and ad-hoc launches avoid the generic-linux binaries.
          pkgs.playwright-test
          pkgs.playwright-driver.browsers
        ];

        shellHook = ''
          export PKG_CONFIG_PATH="${pkgs.openssl.dev}/lib/pkgconfig"

          # Keep Playwright fully Nix-managed. This avoids runtime browser
          # downloads and forces consumers onto the patched store binaries.
          export PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
          export PLAYWRIGHT_BROWSERS_PATH=${pkgs.playwright-driver.browsers}
          export PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=true
          export PLAYWRIGHT_NODEJS_PATH=${pkgs.nodejs_22}/bin/node

          # Point directly at the patched Chromium binary so callers that accept
          # an explicit executable path do not fall back to an incompatible cache.
          export PLAYWRIGHT_LAUNCH_OPTIONS_EXECUTABLE_PATH=${pkgs.playwright-driver.browsers}/chromium-${pkgs.playwright-driver.browsersJSON.chromium.revision}/chrome-linux64/chrome

          # Surface version drift early when the repo later adds a local
          # Playwright dependency. We do not fail the shell because the browser
          # binaries are still usable even before package.json includes Playwright.
          playwrightPackageVersion="$(${pkgs.nodejs_22}/bin/node -e 'const fs = require("fs"); const pkg = JSON.parse(fs.readFileSync("./package.json", "utf8")); const deps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) }; console.log(deps["@playwright/test"] ?? "not-installed");' 2>/dev/null || echo "unknown")"
          echo "❄️  Playwright nix version: ${pkgs.playwright-driver.version}"
          echo "📦 Playwright package.json version: $playwrightPackageVersion"
          if [ "$playwrightPackageVersion" = "not-installed" ]; then
            echo "ℹ️  @playwright/test is not in package.json; the shell still exposes patched Playwright tooling."
          elif [ "${pkgs.playwright-driver.version}" != "$playwrightPackageVersion" ]; then
            echo "⚠️  Playwright versions differ — update the flake pin or package.json dependency to match."
          else
            echo "✅ Playwright versions match"
          fi
        '';
      };
    });
}
