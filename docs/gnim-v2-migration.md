# Gnim v1 → v2 migration plan (Shade)

Status: implemented on `gnim-v2-final` (Phases 1–6 done; runtime QA under
Hyprland and the Nix VM test remain). `pnpm check`, `pnpm lint`, `pnpm build`
and `nix build .#` all pass. Schema IDs/paths and key defaults are unchanged,
except the wallpaper defaults, which are now empty and resolved at runtime
from `GLib.get_system_data_dirs()` (meson installs the wallpapers into
`datadir/shade-shell`).
Source baseline: `main` (v1, `gnim@^1.9.0` + `gnim-schemas@^0.2.0`).
Target: `gnim@^2.0.0` + `@gnim-js/gtk4@^2.0.0`.

---

## 1. Strategy

`gnim` v1 and v2 are different packages, so the migration cannot be incremental per
module: upgrading the dependency breaks every reactive/JSX file at once. Do the work
on one branch, in ordered commits, and merge only when the validation gates pass.

- Create branch `gnim-v2-final` from `main`.
- Do **not** merge the existing `gnim-v2` branch. It targets `2.0.0-beta.7` (uses
  `gnim/i18n`, `@getter`/`@setter`, `createAccessor`), deleted settings and Astal
  windows, and has no `src/widget/index.tsx`. Use it only as a reference for the
  `render()` application skeleton.
- Migrate 1:1 first. Do not introduce `createStore`, `prop`, or structural refactors
  in the same pass.
- Repo scope: 48 `.ts`/`.tsx` files, ~2810 lines.

### Skills consulted

- `gnim` — API mapping, tsconfig, decorators, schema, CLI.
- `gjs` — GObject decorators, GI imports, runtime constraints.
- `gschema-settings` — `gnim/schema` pipeline and compiled schemas.
- `shade-build` — pnpm scripts, `gnim dev/types/schemas/bundle/exe`, meson.
- `shade-nix` — `pnpmDeps` hash, prebuilt CLI binary, packaging.
- `libadwaita-hig` — widget-level changes (`class`, `slot`), no HIG redesign.
- `hyprland` — verify AstalHyprland integration; no Lua config changes expected.

---

## 2. API blockers

| v1 | v2 |
|---|---|
| `createBinding` | `bind` |
| `createComputed([a, b], fn)` | `computed(() => fn(a(), b()))` |
| `Accessor.get()` | `accessor()` or `.peek()` |
| `Accessor.subscribe(cb)` | `effect(() => ...)` / `subscribe(track, cb)` |
| `$={...}` | `ref={...}` |
| `$type="..."` | `slot="..."` |
| `cssClasses` | `class` |
| `createContext(...).provide()/.use()` | `createContext` + `setContext` / `getContext` |
| `@getter(T)` / `@setter(T)` | `@property` (decorate one accessor) |
| `gnim-schemas` | `gnim/schema` + `*.gschema.ts` |
| `gettext` module | `createDomain` from `gnim/intl` |
| `createRoot` at app root | `render(() => tree, app)` from `@gnim-js/gtk4` |
| esbuild `import.meta.*` | plain constants / CLI metadata |
| `@girs` typings | `.gnim/types` via `gnim types` |

Additional facts specific to this repo:

- v2 does not provide `import.meta.domain/datadir`. The CLI only defines
  `import.meta.GNIM_DEV`; remove all four `import.meta` uses.
- `@gnim-js/gtk4`'s `render()` mounts `Gtk.Window`/`Astal.Window`/`Adw.Window`
  children onto the root through its `Gtk.Application → Gtk.Window` rule.
  `render(tree, app)` is the correct root.
- v2 `class` adds/removes only its own classes and preserves GTK defaults; v1
  `cssClasses` replaced the class list. This is the main visual-regression risk.
- `@property` requires `useDefineForClassFields: false` and manual `notify()` in
  setters.
- CSS imports (`import "./shade.css"`) are handled by the gnim bundler; the manual
  `CssProvider` in `App.tsx` is no longer needed.
- `getContext` throws outside a reactive scope. Singleton constructors that call
  `useSettings()` must run during render (they currently do).

---

## 3. Phase 1 — dependencies and TypeScript

### `package.json`

```json
{
  "type": "module",
  "scripts": {
    "lint": "eslint . --fix",
    "types": "gnim types --alias -i Gtk-3.0 -i Gdk-3.0",
    "check": "tsc --noEmit",
    "dev": "bash scripts/dev.sh",
    "verify": "bash scripts/verify.sh",
    "build": "meson setup --wipe --prefix \"$(pwd)/dist\" build ; meson install -C build"
  },
  "dependencies": {
    "@gnim-js/gtk4": "^2.0.0",
    "gnim": "^2.0.0"
  },
  "devDependencies": {
    "@eslint/js": "latest",
    "eslint": "latest",
    "typescript": "latest",
    "typescript-eslint": "latest"
  }
}
```

Remove `@girs/adw-1`, `esbuild`, and `gnim-schemas`; drop the
`npx @ts-for-gir/cli` types script.

`scripts/dev.sh` makes `pnpm dev` self-contained outside a Nix shell: it builds
the schemas when missing, exports `GSETTINGS_SCHEMA_DIR` and an
`XDG_DATA_DIRS` entry for `dist/share` (wallpapers), resolves the layer-shell
`LD_PRELOAD` with `pkg-config` when it is not already set, warns when the
installed shell still owns the D-Bus name, and then runs
`gnim dev src/main.tsx`.

Stop the installed service before developing, otherwise the dev instance
conflicts on the D-Bus name:

```sh
systemctl --user stop shade-shell.service \
  'app-Hyprland-shade\x2dshell@*.service'
pnpm dev
```

`gnim dev` snapshots `src` and `node_modules` into
`/run/user/<uid>/gnim_<pid>` at startup; restart it after dependency or branch
changes.

### `tsconfig.json`

```json
{
  "compilerOptions": {
    "experimentalDecorators": true,
    "emitDecoratorMetadata": true,
    "useDefineForClassFields": false,
    "target": "ES2022",
    "module": "ES2022",
    "lib": ["ES2024"],
    "strict": true,
    "moduleResolution": "Bundler",
    "skipLibCheck": true,
    "paths": { "#/*": ["./src/*"] },
    "jsx": "react-jsx",
    "jsxImportSource": "gnim",
    "types": ["gi", "gnim"],
    "typeRoots": ["./.gnim/types"]
  },
  "include": ["./src/**/*"]
}
```

Keep the `#/*` aliases (the official gnim style uses them). Add `.gnim/` to
`.gitignore`; remove the `@girs/` entry once the directory is deleted.

### `src/env.d.ts`

Replace the v1 declarations with:

```ts
declare module "*.css"
```

### Lockfile

`node_modules` currently contains both `gnim@2.0.0` and `2.0.0-beta.7` while
`pnpm-lock.yaml` still resolves `1.9.0`. Regenerate the lockfile with a clean
`pnpm install`; the plan must include `@gnim-js/linux-x64` (optional dependency of
the CLI wrapper).

---

## 4. Phase 2 — config, schemas, settings

### New `src/lib/config.ts`

Must not import `gi://`, because `gnim schemas` evaluates schema files.

```ts
export const APP_ID = "com.caioasmuniz.shade_shell"
export const APP_NAME = "shade-shell"
export const VERSION = "0.1.0"
export const SCHEMA_PATH = `/${APP_ID.replaceAll(".", "/")}/`
```

### `src/lib/gschema.ts` → `src/lib/shade.gschema.ts`

`gnim schemas` only scans `*.gschema.ts` files.

```ts
import { defineSchemaList, Schema } from "gnim/schema"
import { APP_ID, SCHEMA_PATH } from "./config"

export const barSchema = new Schema({
  id: `${APP_ID}.bar`,
  path: `${SCHEMA_PATH}bar/`,
})
  .key("position", "i", { default: 8, summary: "..." })
  // ...

export default defineSchemaList([barSchema, generalSchema, weatherSchema])
```

- Keep the same IDs and paths so existing user settings survive.
- Change the two wallpaper defaults to `""` and resolve the installed path at
  runtime (see §10, decision B). This avoids `import.meta.datadir` plumbing.
- Optional: wrap summaries/defaults with `gettext()` from `gnim/schema` if i18n of
  schema descriptions is wanted; not required for parity.

### `src/lib/settings.ts` (stays `.ts`)

```ts
import { createContext, getContext, type GnimNode } from "gnim"
import { createSettings } from "gnim/schema"

function createAppSettings() {
  return {
    bar: createSettings(barSchema),
    general: createSettings(generalSchema),
    weather: createSettings(weatherSchema),
  }
}
type Settings = ReturnType<typeof createAppSettings>
const SettingsContext = createContext<Settings | null>(null)

export function SettingsProvider({ children }: { children: GnimNode }) {
  setContext(SettingsContext, createAppSettings())
  return children
}

export function useSettings() {
  const settings = getContext(SettingsContext)
  if (!settings) throw Error("settings not in scope")
  return settings
}
```

- `createSettings(schema)` instantiates `Gio.Settings` itself.
- The raw `barSettings` / `generalSettings` / `weatherSettings` fields are unused
  and can be dropped.
- `setContext` is called during component execution, so children see the value.
  (Alternative: export a `SettingsContext` provider component and rename the file
  to `.tsx`.)

---

## 5. Phase 3 — entry point and app

### `src/main.ts` → `src/main.tsx`

Remove the shebang:

```tsx
import GLib from "gi://GLib?version=2.0"
import { exit, programArgs, programInvocationName } from "system"
import { app, t } from "./App"
import { APP_NAME } from "./lib/config"

GLib.set_prgname(APP_NAME)
GLib.set_application_name(t("Shade Shell"))
GLib.setenv("LD_PRELOAD", "", true) // don't leak layer-shell into children

exit(await app.runAsync([programInvocationName, ...programArgs]))
```

### `src/App.tsx`

- Replace `import { createRoot }` with `render` from `@gnim-js/gtk4`.
- Replace `import { gettext } from "gettext"` with `createDomain` from
  `gnim/intl`.
- Delete `initCss()` and the manual `CssProvider`; keep `import "./shade.css"`.
- `applicationId: APP_ID`, `version: VERSION`.
- Render the tree with the application as root; connect `shutdown` to the dispose
  function.
- Call `cmd.done()` exactly once per invocation; remove the `cmd.done()` from
  `requestHandler.ts`.

```tsx
export const t = createDomain(APP_ID)

@register({ GTypeName: "ShadeShell" })
export class ShadeShell extends Adw.Application {
  vfunc_command_line(cmd: Gio.ApplicationCommandLine) {
    if (cmd.isRemote) requestHandler(cmd)
    else {
      const dispose = render(
        () => <SettingsProvider><Widgets /></SettingsProvider>,
        this,
      )
      this.connect("shutdown", dispose)
    }
    cmd.done()
    return 0
  }
}

export const app = new ShadeShell()
```

### `src/widget/index.tsx`

`widgets()` was an imperative call that constructed widgets as a side effect; v2
JSX is deferred, so export a component instead:

```tsx
export const Widgets = () => (
  <>
    <Wallpaper />
    <Bar />
    <Osd />
    <Applauncher />
    <Notifications />
    <Quicksettings />
    <LockScreen />
    <SettingsWindow />
  </>
)
```

Keep the three `createState` declarations at module scope.

---

## 6. Phase 4 — custom GObjects

Files: `src/lib/brightness.ts`, `colorScheme.ts`, `inhibit.ts`, `weather.ts`.

```ts
import GObject from "gi://GObject?version=2.0"
import { register, property } from "gnim/gobject"

@register({ GTypeName: "Brightness" })
export default class Brightness extends GObject.Object {
  #kbd = 0

  @property(Number)
  get kbd() {
    return this.#kbd
  }

  set kbd(value: number) {
    // ...
    this.notify("kbd")
  }
}
```

Rules:

- Decorate only the **getter** of a read-write property. TypeScript's accessor
  descriptor includes the setter, so `@property` registers READWRITE.
- `weather.location` is write-only: decorate the setter alone.
- Keep manual `this.notify("kebab-case")` calls.
- If `tsc` complains about `notify()` / `bind()` key types, add annotations:

  ```ts
  declare readonly $readableProperties:
    GObject.Object.ReadableProperties & Annotations<Brightness, "kbd" | "screen">
  declare readonly $writableProperties:
    GObject.Object.WritableProperties & Annotations<Brightness, "kbd" | "screen">
  ```

- `colorScheme.ts`: `createSettings(gioSettings, new Schema(...))` remains valid.
  Replace `settings.get()` with `settings()` and
  `settings.subscribe(...)` with `effect(() => { this.colorScheme = settings() })`.
- `weather.ts`: `latitude.get()` / `longitude.get()` → `latitude()` /
  `longitude()`.
- `inhibit.ts`: only the decorator change.

Astal and Hyprland APIs are unchanged (`AstalHyprland`, `AstalWp`, `AstalNotifd`,
`AstalBattery`, `GTop`, `Gly`/`GlyGtk4`, `Gtk4SessionLock`, `AstalAuth`). No
Hyprland Lua changes.

---

## 7. Phase 5 — widgets

### Runtime semantics (compile gates cannot catch these)

In gnim v2 a JSX expression evaluates to a plain descriptor
(`{ type, props }`), **not** a constructed GObject. Consequences:

- Never call widget methods on a JSX node. `grid.attach(<Child />, ...)` throws
  `TypeError: ... is not a subclass of GObject_Object` at render time, even
  though TypeScript accepts it with a cast.
- `ref` runs before `mountChildren` and before props are hooked up. A ref may
  configure the object itself, but must not assume children exist or that
  sibling props (`menuModel`, etc.) are set yet.
- `Gtk.Grid`'s Buildable `add_child` appends every child into row 0, so
  `<Gtk.Grid>{items}</Gtk.Grid>` does not wrap. Build rows explicitly with
  nested `Gtk.Box` (as `button-grid/index.tsx` does).
- Widgets passed to GObject-typed props (`child`, `titleWidget`, `popover`,
  `start`, `end`) are constructed by the renderer; do not assign descriptors to
  instance fields and expect widgets.

Compilation, linting, bundling, meson, and `nix build` all pass with these bugs;
only executing the shell (VM test below) proves the widgets construct.

### Mechanical renames (scriptable)

| Pattern | Replacement | Files |
|---|---|---|
| `cssClasses=` | `class=` | 29 |
| `$={` | `ref={` | 17 |
| `$type=` | `slot=` | 5 |
| `createBinding(` | `bind(` | 20 |
| `createComputed(` | `computed(` | 5 (then manual rewrite) |

### Manual rewrites

`createComputed([...], fn)` must hoist the bindings out of the producer:

```ts
const charging = bind(battery, "charging")
const timeToEmpty = bind(battery, "timeToEmpty")
const timeToFull = bind(battery, "timeToFull")

const timeTo = computed(() =>
  charging() ? timeToFull() : -timeToEmpty())
```

`Accessor.get()` → call the accessor (`value()`) or use `.peek()` when tracking
must be avoided. Audit non-accessor `.get()` calls (Gio/GTop) and leave them.

Lockscreen: `Accessor.subscribe` no longer exists, and v2 JSX elements are
deferred descriptors, so they cannot be constructed by a `createRoot`-only
helper. Render the lock windows onto the application from inside the effect:

```tsx
export const LockScreen = () => {
  let locked = false

  onCleanup(effect(() => {
    if (screenlocked() && !locked) {
      locked = true
      const dispose = render(
        () => createLocks(() => {
          locked = false
          dispose()
        }),
        app,
      )
    }
  }))
  return <></>
}
```

Signal props (`onClicked`, `onActivate`, `onRealize`, `onNotifyActiveName`) keep
working: the renderer kebab-cases them, including `notify::detail`.

### Batches

| Batch | Files | Manual work |
|---|---|---|
| Shared | `common/{slider,audioControl,notification}.tsx`, `osd/{slider,popup}.tsx` | `ref`, accessor calls, `css` |
| Bar | `bar/{index,clock,launcher,systemIndicators,systemUsage,weather,workspaces}.tsx` | `bind`, ref cleanup, `.get()`, `class` |
| Quicksettings | `quicksettings/{index,sliders,tray,notificationList}.tsx`, `button-grid/*` (5), `expander/*` (5) | `bind`, `slot="suffix"` on `Adw.ActionRow`, `computed` in battery |
| Windows | `applauncher/*`, `notifications/index.tsx`, `osd/index.tsx`, `wallpaper/index.tsx` | `computed` in wallpaper/notifications/osd, refs |
| Settings | `settings/{index,general,bar,weather}.tsx` | `class`, `slot`, accessor props, `hideOnClose` |
| Lockscreen | `lockscreen/index.tsx` | `ref`, `effect`, `render(fn, app)`, `slot` |
| Lib | `monitors.ts`, `requestHandler.ts` | state accessor calls, single `cmd.done()` |

Also hoist `monitors()` out of repeated render calls or make it a module-level
accessor: each call currently creates a new `createState` and a `notify`
connection.

---

## 8. Phase 6 — meson and Nix

### `meson.build`

Replace the esbuild and `gnim-schemas` targets:

```meson
gnim = find_program('gnim', 'node_modules/.bin/gnim')
app_id = 'com.caioasmuniz.shade_shell'

bundle = custom_target(
  command: [gnim, 'bundle', root / 'src' / 'main.tsx',
            '--id', app_id, '-o', '@OUTPUT@'],
  output: 'gresource',
  install: true,
  install_dir: datadir / app_id,
)

custom_target(
  command: [gnim, 'exe', datadir / app_id / 'gresource',
            '-o', '@OUTPUT@', '--id', app_id,
            '--prefix', prefix, '--datadir', datadir, '--libdir', libdir],
  output: name,
  install: true,
  install_dir: bindir,
  depends: bundle,
)

custom_target(
  command: [gnim, 'schemas', root / 'src' / 'lib', '-o', 'schemas', '--compile'],
  output: 'schemas',
  install: true,
  install_dir: datadir / 'glib-2.0',
)
```

Keep the desktop file, `install_data` for wallpapers, and
`gnome.post_install(...)`. `gnim exe` embeds `--prefix/--datadir/--libdir`, so
keep them in sync with meson. `gnim bundle` needs `glib-compile-resources`;
`gnim schemas` needs `glib-compile-schemas`; both come from `glib`.

`gnim schemas` does **not** recurse. Point it at `src/lib`, where every
`*.gschema.ts` lives; pointing it at `src` produces no schemas.

### Nix

- `flake.nix`: remove `esbuild` from `buildInputs`; keep `nodejs` (the `gnim`
  binary is a Node wrapper around `@gnim-js/linux-x64`).
- `nix/desktop-shell.nix`: regenerate `pnpmDeps.hash` after the lockfile change;
  ensure the platform binary is in the fetched store. It is `static-pie`, so no
  `patchelf` / `autoPatchelf` work is needed.
- Devshell: unchanged; `LD_PRELOAD` is already exported.

---

## 9. Validation gates

Run the whole set with `pnpm verify` (or the commands individually):

1. `pnpm types` → `.gnim/types` exists. This must run first: `.gnim/types` is
   gitignored, so `pnpm check` alone fails on a clean checkout.
2. `pnpm check` passes.
3. `pnpm lint`.
4. `pnpm build`; check `dist/bin/shade-shell`,
   `dist/share/glib-2.0/schemas/gschemas.compiled`, and the desktop file.
5. `glib-compile-schemas --strict --dry-run dist/share/glib-2.0/schemas`.
6. `nix build .#` — the installed package, wrapper, and schema.
7. `nix build .#checks.x86_64-linux.shade-vm -L` — boots a real NixOS VM with
   greetd + UWSM + Hyprland, runs the installed package, and asserts:
   - `shade-shell.service` active, `NRestarts=0`, D-Bus name owned;
   - wallpaper and bar layer surfaces present;
   - quicksettings (ButtonGrid), applauncher, bar toggle, settings window,
     notifications, and the volume OSD all work over IPC;
   - restart re-acquires the D-Bus name and rebuilds the surfaces;
   - `shade-shell lockscreen` sets `hyprctl -j locked`;
   - no `JS ERROR`, `Gjs-CRITICAL`, `TypeError`, `not a subclass`, or
     `MissingMethodError` in the user journal;
   - a screenshot artifact is written to the test output.
8. Manual-only visual pass: PAM unlock, tray icons, weather content, and popover
   styling.

Compile gates alone are insufficient: v2 JSX nodes are descriptors, so a wrong
`attach`/cast only fails when the widget tree is constructed. The VM check is
the gate that actually runs the shell.

The VM check is exposed as `checks.${system}.shade-vm`, so `nix flake check`
will build it. For faster iteration, build the attribute directly with
`--keep-failed` and inspect `nix log` on failure.

---

## 10. Risks and rollback

1. **Class semantics.** v2 `class` preserves widget default CSS classes; v1
   `cssClasses={[]}` on seven `Gtk.Popover`s explicitly cleared them. Expect small
   visual diffs. Audit those seven sites first; use `css` overrides if a popover
   gains unwanted styling.
2. **Context lifetime.** `getContext` throws outside a scope. Keep singleton
   construction (`ColorScheme`, `Weather`) inside render; do not instantiate them
   at module scope.
3. **`@property` double decoration.** Decorating both getter and setter overwrites
   the meta entry; decorate one accessor only.
4. **Wallpaper defaults.** If defaults become `""`, update `wallpaper/index.tsx`
   and `settings/general.tsx` to fall back to
   `${datadir}/shade-shell/wp-*.jpg`, resolving `datadir` once at startup from
   `GLib.get_system_data_dirs()`. Alternative: keep `import.meta.datadir` and pass
   `-d` to `gnim schemas`, `gnim bundle`, and `gnim dev`.
5. **`render` root.** Use the `Adw.Application` as root; do not also wrap the tree
   in `createRoot`. `application={app}` on windows is idempotent. The lockscreen
   additionally calls `render(fn, app)` from inside its effect, because a v2
   JSX tree only constructs when a renderer owns it.
6. **Lockfile / Nix hash.** Forgetting the `pnpmDeps.hash` update is the most
   likely packaging failure.
7. **Rollback.** `main` is untouched; drop the branch if blocked. The installed v1
   binary keeps working. Schema IDs/paths do not change, so user settings remain
   valid in both directions.

---

## 11. File-by-file checklist

- [ ] `package.json` — deps/scripts
- [ ] `tsconfig.json` — v2 compiler options
- [ ] `.gitignore` — add `.gnim/`, remove `@girs/`
- [ ] `src/env.d.ts` — drop `ImportMeta`, keep CSS declaration
- [ ] `src/main.ts` → `src/main.tsx`
- [ ] `src/App.tsx` — `render`, `createDomain`, no CSS setup
- [ ] `src/lib/config.ts` — new
- [ ] `src/lib/gschema.ts` → `src/lib/shade.gschema.ts`
- [ ] `src/lib/settings.ts` — `gnim/schema` + context
- [ ] `src/lib/brightness.ts` — `@property`
- [ ] `src/lib/colorScheme.ts` — `@property`, `gnim/schema`, accessors
- [ ] `src/lib/inhibit.ts` — `@property`
- [ ] `src/lib/weather.ts` — `@property`, accessors
- [ ] `src/lib/monitors.ts` — accessor calls; hoist state
- [ ] `src/lib/requestHandler.ts` — accessor calls; `cmd.done()` ownership
- [ ] `src/widget/index.tsx` — `Widgets` component
- [ ] `src/widget/lockscreen/index.tsx` — `effect`, `ref`, `render(fn, app)`
- [ ] `src/widget/bar/*` (7 files)
- [ ] `src/widget/quicksettings/*` (12 files)
- [ ] `src/widget/applauncher/*` (2 files)
- [ ] `src/widget/notifications/index.tsx`
- [ ] `src/widget/osd/*` (3 files)
- [ ] `src/widget/wallpaper/index.tsx`
- [ ] `src/widget/settings/*` (4 files)
- [ ] `src/widget/common/*` (3 files)
- [ ] `meson.build` — bundle/exe/schemas targets
- [ ] `flake.nix` — drop `esbuild`
- [ ] `nix/desktop-shell.nix` — `pnpmDeps.hash`
- [ ] Validation gates §9

---

## 12. Decisions to confirm

1. **Packaging in the same pass** (recommended) or keep esbuild for one release
   and only migrate the code?
2. **Wallpaper/datadir**: runtime resolution (recommended) vs `import.meta.datadir`
   defines passed to `gnim schemas` / `bundle` / `dev`.
3. **Keep `Astal.Window`** (recommended; Astal is unchanged) vs the stale branch's
   `Gtk4LayerShell` rewrite (not recommended).
4. **Mechanical 1:1 migration** (recommended) vs also adopting `createStore` /
   `prop` while touching every file.

---

## 13. Effort estimate

- Phase 1–3 (toolchain, core, entry): ~1 focused session.
- Phase 4–5 (libs + 40 widget files): ~2 focused sessions.
- Phase 6–9 (packaging, Nix, validation): ~half session plus a runtime QA pass.
