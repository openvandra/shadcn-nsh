# shadcn-nsh Playground

Interactive 16-page showcase and live theme customizer powered purely by
`shadcn-nsh` (`shadcn/native`) with zero `agentui-nsh` dependency.

## What Is Included

- **16 core control pages** organized into 5 searchable sidebar groups:
  - **Foundations**: `Separator`, `Card`, `Avatar, Badge & Text`
  - **Actions**: `Button & Toggle`, `Command`, `Menus & Toolbars`
  - **Forms**: `Field & Inputs`, `Form Controls`, `Select & Combobox`
  - **Overlays**: `Dialog & AlertDialog`, `Popover & Tooltip`, `Sheet & Drawer`
  - **Navigation & Data**: `Tabs`, `Accordion & Collapsible`, `Alert & Empty`, `Data & Feedback`
- **Live runtime controls**:
  - Light / Dark appearance toggle (`setColorScheme`)
  - Device idiom preview via `<IdiomProvider idiom={...}>` (`desktop`, `pad`, `phone`)
  - Reading direction toggle via `<DirectionProvider direction={...}>` (`ltr`, `rtl`)
- **Live Theme Customizer**:
  - 4 base palettes (`neutral`, `zinc`, `slate`, `stone`)
  - 5 brand primary presets (`default`, `blue`, `emerald`, `amber`, `rose`)
  - 4 radius steps (`0px`, `6px`, `10px`, `14px`)
  - Real-time `theme.override.json` export with one-click clipboard copy

## Typecheck and Run Tests

Run from `examples/shadcn-playground`:

```sh
# Regenerate shadcn/native bindings and typecheck all TSX files
nsh check

# Run the headless interactive test suite
nsh test
```

To launch the desktop playground window locally:

```sh
nsh run
```

## Customize and Apply `theme.override.json`

1. Open the **Theme** customizer panel in the playground and select a base palette,
   brand primary color, and radius step.
2. Click **Copy theme.override.json** and save the JSON as `theme.override.json`
   in this directory (or your own app directory next to `nsh.json`).
3. Compile the override into a canonical `theme.json` with strict token auditing:

```sh
node ../../scripts/merge-theme.mjs \
  --base theme.json \
  --override theme.override.json \
  --out theme.json \
  --strict
```

To preview the merged output without modifying `theme.json`, replace `--out theme.json`
with `--stdout`.
