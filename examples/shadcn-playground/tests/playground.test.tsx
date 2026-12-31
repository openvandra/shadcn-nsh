import { expect, open, test } from "nsh/test";
import {
  BASE_PALETTES,
  buildThemeOverrideJson,
  PRIMARY_PRESETS,
  RADIUS_PRESETS,
} from "../presets";

const ALLOWED_OVERRIDE_KEYS = new Set([
  "$comment",
  "$schema",
  "preset",
  "radius",
  "primary",
  "primaryForeground",
  "accent",
  "accentForeground",
  "ring",
  "destructive",
  "fontSans",
  "fontMono",
  "recomputeDerived",
  "overrides",
]);

const ALL_PAGE_IDS = [
  "separator",
  "card",
  "avatar-badge",
  "button",
  "command",
  "menus",
  "field",
  "form-controls",
  "select",
  "dialog",
  "popover-tooltip",
  "sheet-drawer",
  "tabs",
  "accordion",
  "alert",
  "data-feedback",
] as const;

test("renders initial shell with grouped sidebar and all 16 pages reachable", async () => {
  using app = await open("../App.tsx", { platform: "macos", width: 1280, height: 840 });

  expect(app.texts()).toContain("shadcn-nsh Playground");
  expect(app.texts()).toContain("shadcn/native");
  expect(app.texts()).toContain("16 pages");
  expect(app.texts()).toContain("FOUNDATIONS");
  expect(app.texts()).toContain("ACTIONS");
  expect(app.texts()).toContain("FORMS");
  expect(app.texts()).toContain("OVERLAYS");
  expect(app.texts()).toContain("NAVIGATION & DATA");
  expect(app.shows("id:page:separator")).toBe(true);

  // Visit every one of the 16 pages to verify clean rendering with pure shadcn/native.
  for (const id of ALL_PAGE_IDS) {
    await app.press(`id:page:${id}`);
    expect(app.shows("id:playground:page-title")).toBe(true);
  }

  // Verify interactive controls on Button, Dialog, and Tabs pages.
  await app.press("id:page:button");
  expect(app.texts()).toContain("Runs: 0");
  await app.press("id:showcase:button:primary");
  expect(app.texts()).toContain("Runs: 1");

  await app.press("id:page:tabs");
  expect(app.texts()).toContain("Active: overview");
  await app.press("id:showcase:tabs:hosts");
  expect(app.texts()).toContain("Active: hosts");

  await app.press("id:page:dialog");
  await app.press("id:deploy-dialog:trigger:default");
  await app.waitFor("id:deploy-dialog:confirm");
  await app.press("id:deploy-dialog:confirm");
  await app.waitFor("text:Deployed v0.2.0 (default)");
});

test("filters sidebar navigation in real time and supports clearing empty search", async () => {
  using app = await open("../App.tsx", { platform: "macos", width: 1280, height: 840 });

  expect(app.texts()).toContain("16/16");

  await app.type("id:playground:search", "calendar");
  expect(app.texts()).toContain("1/16");
  expect(app.shows("id:page:data-feedback")).toBe(true);
  expect(app.shows("id:page:separator")).toBe(false);

  await app.clear("id:playground:search");
  await app.type("id:playground:search", "no-control-matches-this");
  expect(app.texts()).toContain("0/16");
  expect(app.shows("id:playground:search-empty")).toBe(true);

  await app.press("id:playground:search-clear");
  expect(app.texts()).toContain("16/16");
  expect(app.shows("id:page:separator")).toBe(true);
});

test("toggles dark appearance, RTL direction, and desktop/pad/phone idioms live", async () => {
  using app = await open("../App.tsx", {
    platform: "macos",
    width: 1280,
    height: 840,
    colorScheme: "light",
  });

  expect(app.texts()).toContain("appearance: light");
  expect(app.texts()).toContain("idiom: desktop");
  expect(app.texts()).toContain("direction: ltr");

  await app.press("id:playground:appearance");
  expect(app.texts()).toContain("appearance: dark");

  await app.press("id:playground:direction");
  expect(app.texts()).toContain("direction: rtl");
  expect(app.texts()).toContain("RTL");

  await app.press("id:playground:idiom:pad");
  expect(app.texts()).toContain("idiom: pad");

  await app.press("id:playground:idiom:phone");
  expect(app.texts()).toContain("idiom: phone");

  await app.press("id:playground:reset");
  expect(app.texts()).toContain("idiom: desktop");
  expect(app.texts()).toContain("direction: ltr");
});

test("Theme Customizer updates and copies valid merge-theme.mjs override JSON", async () => {
  using app = await open("../App.tsx", { platform: "macos", width: 1280, height: 840 });

  expect(app.shows("id:customizer:panel")).toBe(true);

  await app.press("id:preset:palette:zinc");
  await app.press("id:preset:primary:blue");
  await app.press("id:preset:radius:rounded");

  expect(app.texts()).toContain("palette: zinc");
  expect(app.texts()).toContain("radius: 14px");

  await app.press("id:playground:copy-override");
  const copied = app.clipboard();
  expect(copied).not.toBeNull();

  const parsed = JSON.parse(copied ?? "{}") as Record<string, unknown>;
  for (const key of Object.keys(parsed)) {
    expect(ALLOWED_OVERRIDE_KEYS.has(key)).toBe(true);
  }
  expect(parsed.preset).toBe("zinc");
  expect(parsed.radius).toBe("14px");
  expect((parsed.primary as { light: string; dark: string }).light).toContain("oklch(");
  expect((parsed.primary as { light: string; dark: string }).dark).toContain("oklch(");

  // Toggle panel visibility cleanly.
  await app.press("id:playground:theme-toggle");
  expect(app.shows("id:customizer:panel")).toBe(false);
  await app.press("id:playground:theme-toggle");
  expect(app.shows("id:customizer:panel")).toBe(true);
});

test("every palette x primary x radius combination emits valid merge-theme.mjs schema", () => {
  expect(BASE_PALETTES.length).toBe(4);
  expect(PRIMARY_PRESETS.length).toBe(5);
  expect(RADIUS_PRESETS.length).toBe(4);

  for (const palette of BASE_PALETTES) {
    for (const primary of PRIMARY_PRESETS) {
      for (const radius of RADIUS_PRESETS) {
        const raw = buildThemeOverrideJson(palette, primary, radius);
        const doc = JSON.parse(raw) as Record<string, unknown>;
        for (const key of Object.keys(doc)) {
          expect(ALLOWED_OVERRIDE_KEYS.has(key)).toBe(true);
        }
        expect(doc.preset).toBe(palette.id);
        expect(doc.radius).toBe(radius.value);
        if (primary.id !== "default") {
          const fg = doc.primaryForeground as { light: string; dark: string };
          expect(fg.light).not.toBe(fg.dark);
        }
      }
    }
  }
});
