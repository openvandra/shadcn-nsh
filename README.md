# shadcn-nsh

68 core shadcn UI primitives for [Native Shell (`nsh` `0.8.1`)](https://github.com/longbridge/nsh) — zero upper-layer business dependencies (`--no-default-features` depends directly only on `nsh-core = "=0.8.1"` and `nsh-base = "=0.8.1"`).

## Highlights

- **68 UI control modules** (`Button`, `Card`, `Dialog`, `AlertDialog`, `Field`, `Input`, `Textarea`, `Select`, `Combobox`, `Command`, `Tabs`, `Accordion`, `Sheet`, `Drawer`, `Popover`, `Tooltip`, `DropdownMenu`, `ContextMenu`, `Menubar`, `Table`, `Chart`, `Calendar`, and more).
- **Minimal dependency footprint**: zero `serde_json`, `syntect`, `regex`, or `png` dependencies.
- **Single theme authority**: every control reads the single process-wide `nsh_base::theme()`, backed by the clean 111-token `shadcn-base` [`theme.json`](theme.json) and built-in fallback snapshot.
- **3-layer shadcn customization**: L1 OKLCH palettes + sparse `theme.override.json` (`ThemeBuilder` & `scripts/merge-theme.mjs`), L2 part composition & `<scope>:<part>` `testID` contracts, and L3 single-control ejection (`scripts/shadcn-eject.mjs`).
- **Built-in developer ergonomics**: custom `SvgIcon`, scoped `IdiomProvider` (`desktop` / `pad` / `phone`), `DirectionProvider` (`ltr` / `rtl`), optional zero-overhead `debug-inspector` runtime snapshot probe, and a 16-page interactive TSX Playground.

## Cargo Feature Matrix

| Feature | Default | Extra Dependencies | What It Enables |
| --- | --- | --- | --- |
| *(none)* | Yes (`default = []`) | None (`nsh-core`, `nsh-base` only) | All Rust primitives, `ThemeBuilder`, `theme::audit`, `IdiomProvider`, `SvgIcon`, and UI runtime helpers |
| `calendar` | No | `chrono` (no default features), `nsh-i18n =0.8.1` | `Calendar` UI control and `dates` locale helpers |
| `native-module` | No | `nsh-macros =0.8.1` | Registers `#[native_module("shadcn/native")]` for TSX apps (245 base UI controls + `IdiomProvider` + `SvgIcon` + `shadcn*` token helpers) |
| `debug-inspector` | No | None | Opt-in read-only runtime context & token inspector (`shadcn_nsh::debug::snapshot()`) |

## Quick Start

For an existing Native Shell 0.8.1 app, install the native module from GitHub:

```sh
nsh add github:openvandra/shadcn-nsh --features native-module,calendar
```

Use `shadcn/native` for TSX imports. Copy the [base theme](theme.json) into a new app or merge its tokens into your existing theme. The playground below uses a local dependency so you can edit components and run the example from one checkout.

```sh
git clone https://github.com/openvandra/shadcn-nsh.git
cd shadcn-nsh/examples/shadcn-playground
nsh check
nsh test
```

### 1. Rust-Only Application

```toml
# Cargo.toml
[dependencies]
shadcn = { package = "shadcn-nsh", git = "https://github.com/openvandra/shadcn-nsh.git" }
nsh-core = "=0.8.1"
nsh-base = "=0.8.1"
```

```rust
use nsh_core::prelude::*;
use shadcn::theme::{AuditProfile, BasePalette, ThemeBuilder};
use shadcn::ui::{ButtonVariant, button, card, card_content, card_header, card_title, separator};

#[component]
pub fn App() -> impl IntoElement {
    let clicks = signal(0_u32);
    card()
        .child(card_header().child(card_title().child("Acme workspace")))
        .child(
            card_content()
                .child(text(move || format!("Checks run: {}", clicks.get())))
                .child(separator())
                .child(
                    button()
                        .test_id("acme:run")
                        .variant(ButtonVariant::Default)
                        .on_press(move || clicks.update(|n| *n += 1))
                        .child("Run check"),
                ),
        )
}

pub fn build_root() -> nsh_engine::Root {
    let (theme, report) = ThemeBuilder::new()
        .palette(BasePalette::Zinc)
        .radius(8.0)
        .with_agentui_extensions(false)
        .build_checked(AuditProfile::ShadcnBase)
        .expect("valid shadcn-base theme");
    debug_assert!(report.is_clean(), "{report}");
    nsh_engine::Root::of::<App>().tokens(theme.into_tokens())
}
```

See [examples/shadcn-rs](examples/shadcn-rs) for a complete standalone Rust app with headless tests.

### 2. TSX Application (`shadcn/native`)

Copy [`theme.json`](theme.json) next to your `nsh.json` and enable `native-module`:

```json
{
  "name": "Acme App",
  "id": "com.example.acme.app",
  "version": "0.1.0",
  "build": 1,
  "entry": "App.tsx",
  "theme": "theme.json",
  "appearance": "system",
  "dependencies": {
    "shadcn-nsh": {
      "path": "../..",
      "features": ["calendar", "native-module"]
    }
  }
}
```

```tsx
import { mount, signal, View } from "nsh";
import { Window } from "nsh/desktop";
import { Button, Card, CardContent, CardHeader, CardTitle, Separator } from "shadcn/native";

function App() {
  const count = signal(0);
  return (
    <View class="p-6">
      <Card>
        <CardHeader>
          <CardTitle>Acme control panel</CardTitle>
        </CardHeader>
        <CardContent class="gap-3">
          <Separator />
          <Button testID="acme:deploy" onPress={() => count.set(count() + 1)}>
            {`Deploy (${count()})`}
          </Button>
        </CardContent>
      </Card>
    </View>
  );
}

mount(() => (
  <Window id="main" title="Acme">
    <App />
  </Window>
));
```

See [examples/shadcn-playground](examples/shadcn-playground) for the 16-page interactive TSX playground and live theme customizer.

### 3. Coexisting With an Upper-Layer `nsh` UI Crate

`nsh-engine 0.8.1` panics at startup if two `#[native_module]` crates register the same Rust component `TypeId`, and `nsh 0.8.1` rejects `default-features` inside `nsh.json`. When a TSX app combines `shadcn/native` with an upper-layer crate that re-exports `shadcn-nsh`:

1. Keep a single `theme.json` beside `nsh.json` so all controls read the single `nsh_base::theme()`.
2. Point `"rust": "native"` in `nsh.json` at a thin Cargo entry crate that enables `shadcn-nsh` with `features = ["native-module"]` and disables base-control re-export on the upper-layer crate (`default-features = false`).

## 3-Layer Customization

- **L1 — Token presets & sparse overrides**: Choose `neutral`, `zinc`, `slate`, or `stone`, set a base radius ladder, and override brand colors with automatic OKLCH derived colors via `ThemeBuilder` (Rust) or `scripts/merge-theme.mjs` (TSX):
  ```sh
  node scripts/merge-theme.mjs \
    --base theme.json \
    --override examples/theme-override/theme.override.json \
    --out path/to/acme/theme.json \
    --strict
  ```
- **L2 — Composition & deterministic `testID`s**: Pass layout classes directly to controls, override modal/overlay parts explicitly, and rely on deterministic `<testID>:backdrop` and `<testID>:close` (or `closeButtonTestID`) hooks on `Dialog`.
- **L3 — Single-control ejection**: Copy a ready-to-own Rust template into your app without duplicating `Theme` or colliding with `shadcn/native` registrations:
  ```sh
  node scripts/shadcn-eject.mjs list
  node scripts/shadcn-eject.mjs add button --out ~/code/app/src/ui --prefix Acme --dry-run
  ```

## Debugging & Verification

- **Live environment toggles**: `IdiomProvider` (`desktop` / `pad` / `phone`) and `DirectionProvider` (`ltr` / `rtl`).
- **Runtime diagnostics**: Enable `--features debug-inspector` and call `shadcn_nsh::debug::snapshot()` to inspect active slot marks, inherited `ink`, effective/host idiom, direction, and resolved theme token sources.
- **Standalone verification**: Run all Rust dependency, lint, test, CLI, Playground, and privacy checks with:
  ```sh
  bash scripts/verify.sh
  ```

## Documentation & Examples

- [Customization Guide (L1 / L2 / L3 & Audit)](docs/customization.md)
- [Single-Control Ejection Guide](docs/eject.md)
- [Minimal Recipes (Rust & TSX)](docs/recipes.md)
- [Release Checklist](docs/release.md)
- Examples:
  - [examples/shadcn-rs](examples/shadcn-rs) — Pure-Rust `shadcn-nsh` app + headless tests
  - [examples/shadcn-playground](examples/shadcn-playground) — 16-page `shadcn/native` TSX playground + live theme customizer
  - [examples/theme-override](examples/theme-override) — L1 sparse `theme.override.json` workflow

## License & Attribution

MIT License — see [LICENSE](LICENSE). Third-party open-source attributions (Hugeicons Free Icons, shadcn/ui, and agentui) are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
