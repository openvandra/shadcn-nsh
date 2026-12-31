#!/usr/bin/env node
/**
 * Zero-dependency theme override merger and auditor for `shadcn-nsh` and `agentui-nsh`.
 *
 * Compiles a sparse `theme.override.json` (~15 lines) plus a base `theme.json`
 * snapshot into one canonical `theme.json` next to `nsh.json`, preserving a
 * single theme authority across the entire application.
 *
 * Usage:
 *   node scripts/merge-theme.mjs \
 *     --base theme.json \
 *     --override examples/theme-override/theme.override.json \
 *     --out path/to/app/theme.json
 *
 *   node scripts/merge-theme.mjs --base theme.json --override theme.override.json --stdout
 *   node scripts/merge-theme.mjs --base theme.json --override theme.override.json --out theme.json --check --strict
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// ---------------------------------------------------------------------------
// 1. Token schema & built-in shadcn neutral presets (aligned with theme/builder.rs)
// ---------------------------------------------------------------------------

const SHADCN_BASE_THEME_NUMBERS = [
  "radius",
  "radius-xs",
  "radius-sm",
  "radius-md",
  "radius-lg",
  "radius-xl",
  "radius-2xl",
  "text-2xs",
  "leading-2xs",
  "text-xs",
  "leading-xs",
  "text-2sm",
  "leading-2sm",
  "text-sm",
  "leading-sm",
  "text-md",
  "leading-md",
  "text-base",
  "leading-base",
  "text-lg",
  "leading-lg",
  "text-display",
  "leading-display",
  "text-readout",
  "leading-readout",
];

const AGENTUI_EXTRA_THEME_NUMBERS = ["line-mark", "radius-composer"];
const REQUIRED_FONTS = ["font-sans", "font-mono"];

const SHADCN_BASE_COLORS = [
  "background",
  "foreground",
  "primary",
  "primary-foreground",
  "secondary",
  "secondary-foreground",
  "secondary-hover",
  "muted",
  "muted-foreground",
  "muted-hover",
  "subtle-foreground",
  "accent",
  "accent-foreground",
  "card",
  "card-foreground",
  "popover",
  "popover-foreground",
  "border",
  "input",
  "field",
  "ring",
  "frame",
  "sidebar",
  "sidebar-foreground",
  "sidebar-primary",
  "sidebar-primary-foreground",
  "sidebar-accent",
  "sidebar-accent-foreground",
  "sidebar-border",
  "sidebar-ring",
  "sidebar-tree",
  "selection",
  "overlay",
  "destructive",
  "success",
  "warning",
  "info",
  "chart-1",
  "chart-2",
  "chart-3",
  "chart-4",
  "chart-5",
];

const AGENTUI_EXTRA_COLORS = [
  "code-comment",
  "code-keyword",
  "code-string",
  "code-number",
  "code-function",
  "code-type",
  "code-tag",
  "code-property",
  "mark",
  "mark-current",
  "qr-background",
  "qr-foreground",
  "tint",
  "tint-hover",
];

const EQUAL_LIGHT_DARK_ALLOWLIST = new Set(["qr-background", "qr-foreground"]);
const VALID_PROFILES = new Set(["shadcn-base", "agentui-full"]);
const ALLOWED_OVERRIDE_TOP_KEYS = new Set([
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

const RADIUS_MULTIPLIERS = [
  ["radius-xs", 0.4],
  ["radius-sm", 0.6],
  ["radius-md", 0.8],
  ["radius-lg", 1.0],
  ["radius-xl", 1.4],
  ["radius-2xl", 1.8],
];

/**
 * Standard shadcn neutral gray ramps in OKLCH, aligned with the surface
 * hierarchy (`frame` / `sidebar` / `background` / `card` / `popover`).
 * `neutral` leaves the base snapshot's exact neutral values intact.
 */
export const PRESETS = {
  neutral: null,
  zinc: {
    light: {
      background: "oklch(1 0 0)",
      foreground: "oklch(0.141 0.005 285.823)",
      card: "oklch(1 0 0)",
      "card-foreground": "oklch(0.141 0.005 285.823)",
      popover: "oklch(1 0 0)",
      "popover-foreground": "oklch(0.141 0.005 285.823)",
      primary: "oklch(0.21 0.006 285.885)",
      "primary-foreground": "oklch(0.985 0 0)",
      secondary: "oklch(0.967 0.001 286.375)",
      "secondary-foreground": "oklch(0.21 0.006 285.885)",
      muted: "oklch(0.967 0.001 286.375)",
      "muted-foreground": "oklch(0.552 0.016 285.938)",
      "subtle-foreground": "oklch(0.59 0.014 285.938)",
      accent: "oklch(0.967 0.001 286.375)",
      "accent-foreground": "oklch(0.21 0.006 285.885)",
      border: "oklch(0.92 0.004 286.32)",
      input: "oklch(0.642 0.008 286.32)",
      field: "oklch(0.881 0.005 286.32)",
      ring: "oklch(0.705 0.015 286.067)",
      frame: "oklch(0.955 0.002 286.375)",
      sidebar: "oklch(0.985 0 0)",
      "sidebar-foreground": "oklch(0.141 0.005 285.823)",
      "sidebar-primary": "oklch(0.21 0.006 285.885)",
      "sidebar-primary-foreground": "oklch(0.985 0 0)",
      "sidebar-accent": "oklch(0.967 0.001 286.375)",
      "sidebar-accent-foreground": "oklch(0.21 0.006 285.885)",
      "sidebar-border": "oklch(0.92 0.004 286.32)",
      "sidebar-ring": "oklch(0.705 0.015 286.067)",
      "sidebar-tree": "oklch(0.801 0.006 286.32)",
    },
    dark: {
      background: "oklch(0.141 0.005 285.823)",
      foreground: "oklch(0.985 0 0)",
      card: "oklch(0.21 0.006 285.885)",
      "card-foreground": "oklch(0.985 0 0)",
      popover: "oklch(0.225 0.006 285.885)",
      "popover-foreground": "oklch(0.985 0 0)",
      primary: "oklch(0.92 0.004 286.32)",
      "primary-foreground": "oklch(0.21 0.006 285.885)",
      secondary: "oklch(0.274 0.006 286.033)",
      "secondary-foreground": "oklch(0.985 0 0)",
      muted: "oklch(0.274 0.006 286.033)",
      "muted-foreground": "oklch(0.705 0.015 286.067)",
      "subtle-foreground": "oklch(0.64 0.014 286.067)",
      accent: "oklch(0.274 0.006 286.033)",
      "accent-foreground": "oklch(0.985 0 0)",
      border: "oklch(1 0 0 / 10%)",
      input: "oklch(0.985 0 0 / 38%)",
      field: "oklch(0.985 0 0 / 15%)",
      ring: "oklch(0.552 0.016 285.938)",
      frame: "oklch(0.12 0.005 285.823)",
      sidebar: "oklch(0.17 0.005 285.85)",
      "sidebar-foreground": "oklch(0.985 0 0)",
      "sidebar-primary": "oklch(0.92 0.004 286.32)",
      "sidebar-primary-foreground": "oklch(0.21 0.006 285.885)",
      "sidebar-accent": "oklch(0.25 0.006 286.033)",
      "sidebar-accent-foreground": "oklch(0.985 0 0)",
      "sidebar-border": "oklch(1 0 0 / 10%)",
      "sidebar-ring": "oklch(0.552 0.016 285.938)",
      "sidebar-tree": "oklch(0.985 0 0 / 30%)",
    },
  },
  slate: {
    light: {
      background: "oklch(1 0 0)",
      foreground: "oklch(0.129 0.042 264.695)",
      card: "oklch(1 0 0)",
      "card-foreground": "oklch(0.129 0.042 264.695)",
      popover: "oklch(1 0 0)",
      "popover-foreground": "oklch(0.129 0.042 264.695)",
      primary: "oklch(0.208 0.042 265.755)",
      "primary-foreground": "oklch(0.984 0.003 247.858)",
      secondary: "oklch(0.968 0.007 247.896)",
      "secondary-foreground": "oklch(0.208 0.042 265.755)",
      muted: "oklch(0.968 0.007 247.896)",
      "muted-foreground": "oklch(0.554 0.046 257.417)",
      "subtle-foreground": "oklch(0.6 0.04 257.417)",
      accent: "oklch(0.968 0.007 247.896)",
      "accent-foreground": "oklch(0.208 0.042 265.755)",
      border: "oklch(0.929 0.013 255.508)",
      input: "oklch(0.642 0.025 256.788)",
      field: "oklch(0.881 0.016 255.508)",
      ring: "oklch(0.704 0.04 256.788)",
      frame: "oklch(0.955 0.008 247.896)",
      sidebar: "oklch(0.984 0.003 247.858)",
      "sidebar-foreground": "oklch(0.129 0.042 264.695)",
      "sidebar-primary": "oklch(0.208 0.042 265.755)",
      "sidebar-primary-foreground": "oklch(0.984 0.003 247.858)",
      "sidebar-accent": "oklch(0.968 0.007 247.896)",
      "sidebar-accent-foreground": "oklch(0.208 0.042 265.755)",
      "sidebar-border": "oklch(0.929 0.013 255.508)",
      "sidebar-ring": "oklch(0.704 0.04 256.788)",
      "sidebar-tree": "oklch(0.801 0.022 256.788)",
    },
    dark: {
      background: "oklch(0.129 0.042 264.695)",
      foreground: "oklch(0.984 0.003 247.858)",
      card: "oklch(0.208 0.042 265.755)",
      "card-foreground": "oklch(0.984 0.003 247.858)",
      popover: "oklch(0.225 0.042 265.755)",
      "popover-foreground": "oklch(0.984 0.003 247.858)",
      primary: "oklch(0.929 0.013 255.508)",
      "primary-foreground": "oklch(0.208 0.042 265.755)",
      secondary: "oklch(0.279 0.041 260.031)",
      "secondary-foreground": "oklch(0.984 0.003 247.858)",
      muted: "oklch(0.279 0.041 260.031)",
      "muted-foreground": "oklch(0.704 0.04 256.788)",
      "subtle-foreground": "oklch(0.64 0.035 256.788)",
      accent: "oklch(0.279 0.041 260.031)",
      "accent-foreground": "oklch(0.984 0.003 247.858)",
      border: "oklch(1 0 0 / 10%)",
      input: "oklch(0.984 0.003 247.858 / 38%)",
      field: "oklch(0.984 0.003 247.858 / 15%)",
      ring: "oklch(0.551 0.027 264.364)",
      frame: "oklch(0.115 0.038 264.695)",
      sidebar: "oklch(0.165 0.04 265.0)",
      "sidebar-foreground": "oklch(0.984 0.003 247.858)",
      "sidebar-primary": "oklch(0.929 0.013 255.508)",
      "sidebar-primary-foreground": "oklch(0.208 0.042 265.755)",
      "sidebar-accent": "oklch(0.25 0.041 260.031)",
      "sidebar-accent-foreground": "oklch(0.984 0.003 247.858)",
      "sidebar-border": "oklch(1 0 0 / 10%)",
      "sidebar-ring": "oklch(0.551 0.027 264.364)",
      "sidebar-tree": "oklch(0.984 0.003 247.858 / 30%)",
    },
  },
  stone: {
    light: {
      background: "oklch(1 0 0)",
      foreground: "oklch(0.147 0.004 49.25)",
      card: "oklch(1 0 0)",
      "card-foreground": "oklch(0.147 0.004 49.25)",
      popover: "oklch(1 0 0)",
      "popover-foreground": "oklch(0.147 0.004 49.25)",
      primary: "oklch(0.216 0.006 56.043)",
      "primary-foreground": "oklch(0.985 0.001 106.423)",
      secondary: "oklch(0.97 0.001 106.424)",
      "secondary-foreground": "oklch(0.216 0.006 56.043)",
      muted: "oklch(0.97 0.001 106.424)",
      "muted-foreground": "oklch(0.553 0.013 58.071)",
      "subtle-foreground": "oklch(0.59 0.011 58.071)",
      accent: "oklch(0.97 0.001 106.424)",
      "accent-foreground": "oklch(0.216 0.006 56.043)",
      border: "oklch(0.923 0.003 48.717)",
      input: "oklch(0.642 0.008 56.043)",
      field: "oklch(0.881 0.005 48.717)",
      ring: "oklch(0.709 0.01 56.259)",
      frame: "oklch(0.955 0.002 106.424)",
      sidebar: "oklch(0.985 0.001 106.423)",
      "sidebar-foreground": "oklch(0.147 0.004 49.25)",
      "sidebar-primary": "oklch(0.216 0.006 56.043)",
      "sidebar-primary-foreground": "oklch(0.985 0.001 106.423)",
      "sidebar-accent": "oklch(0.97 0.001 106.424)",
      "sidebar-accent-foreground": "oklch(0.216 0.006 56.043)",
      "sidebar-border": "oklch(0.923 0.003 48.717)",
      "sidebar-ring": "oklch(0.709 0.01 56.259)",
      "sidebar-tree": "oklch(0.801 0.007 56.043)",
    },
    dark: {
      background: "oklch(0.147 0.004 49.25)",
      foreground: "oklch(0.985 0.001 106.423)",
      card: "oklch(0.216 0.006 56.043)",
      "card-foreground": "oklch(0.985 0.001 106.423)",
      popover: "oklch(0.23 0.006 56.043)",
      "popover-foreground": "oklch(0.985 0.001 106.423)",
      primary: "oklch(0.923 0.003 48.717)",
      "primary-foreground": "oklch(0.216 0.006 56.043)",
      secondary: "oklch(0.268 0.007 34.298)",
      "secondary-foreground": "oklch(0.985 0.001 106.423)",
      muted: "oklch(0.268 0.007 34.298)",
      "muted-foreground": "oklch(0.709 0.01 56.259)",
      "subtle-foreground": "oklch(0.64 0.01 56.259)",
      accent: "oklch(0.268 0.007 34.298)",
      "accent-foreground": "oklch(0.985 0.001 106.423)",
      border: "oklch(1 0 0 / 10%)",
      input: "oklch(0.985 0.001 106.423 / 38%)",
      field: "oklch(0.985 0.001 106.423 / 15%)",
      ring: "oklch(0.553 0.013 58.071)",
      frame: "oklch(0.125 0.004 49.25)",
      sidebar: "oklch(0.175 0.005 52.0)",
      "sidebar-foreground": "oklch(0.985 0.001 106.423)",
      "sidebar-primary": "oklch(0.923 0.003 48.717)",
      "sidebar-primary-foreground": "oklch(0.216 0.006 56.043)",
      "sidebar-accent": "oklch(0.25 0.007 34.298)",
      "sidebar-accent-foreground": "oklch(0.985 0.001 106.423)",
      "sidebar-border": "oklch(1 0 0 / 10%)",
      "sidebar-ring": "oklch(0.553 0.013 58.071)",
      "sidebar-tree": "oklch(0.985 0.001 106.423 / 30%)",
    },
  },
};

// ---------------------------------------------------------------------------
// 2. OKLCH parsing & mixing (matches scripts/theme.ts & theme/builder.rs)
// ---------------------------------------------------------------------------

function round(n, digits) {
  const val = Number(n.toFixed(digits));
  return Object.is(val, -0) ? 0 : val;
}

function parseNumber(raw, percentOf = 1) {
  const s = raw.trim();
  if (s === "none") return Number.NaN;
  if (s.endsWith("%")) {
    const n = Number(s.slice(0, -1));
    return Number.isFinite(n) ? (n / 100) * percentOf : null;
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function parseOklch(expr) {
  const s = String(expr).trim();
  if (s === "transparent") return { l: 0, c: 0, h: null, a: 0 };
  if (!s.startsWith("oklch(") || !s.endsWith(")")) return null;
  const body = s.slice(6, -1).trim();
  const slashParts = body.split("/");
  if (slashParts.length > 2) return null;
  const [chanPart, alphaPart] = slashParts;
  const chans = chanPart.trim().split(/\s+/);
  if (chans.length !== 3) return null;
  const l = parseNumber(chans[0]);
  const c = parseNumber(chans[1], 0.4);
  const hueToken = chans[2].endsWith("deg") ? chans[2].slice(0, -3) : chans[2];
  const hRaw = parseNumber(hueToken);
  const a = alphaPart !== undefined ? parseNumber(alphaPart) : 1;
  if (l === null || c === null || a === null || (hueToken !== "none" && hRaw === null)) {
    return null;
  }
  return {
    l,
    c,
    h: hRaw === null || Number.isNaN(hRaw) || c === 0 ? null : hRaw,
    a,
  };
}

function formatOklch(color) {
  const h = color.h === null ? 0 : round(color.h, 3);
  const body = `${round(color.l, 4)} ${round(color.c, 4)} ${h}`;
  return color.a >= 1 ? `oklch(${body})` : `oklch(${body} / ${round(color.a * 100, 2)}%)`;
}

function mixOklch(x, wx, y, wy) {
  const sum = wx + wy;
  const p = wx / sum;
  const q = wy / sum;
  const a = x.a * p + y.a * q;
  if (a === 0) return { l: 0, c: 0, h: null, a: 0 };
  const xl = x.a === 0 ? y.l : x.l;
  const xc = x.a === 0 ? y.c : x.c;
  const yl = y.a === 0 ? x.l : y.l;
  const yc = y.a === 0 ? x.c : y.c;
  const l = (xl * x.a * p + yl * y.a * q) / a;
  const c = (xc * x.a * p + yc * y.a * q) / a;
  let h = null;
  if (x.h !== null && y.h !== null) {
    let d = y.h - x.h;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    h = (x.h + d * q + 360) % 360;
  } else {
    h = x.h ?? y.h;
  }
  return { l, c, h: c === 0 ? null : h, a: Math.min(sum, 1) * a };
}

function parseLengthPx(raw) {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  if (typeof raw !== "string") return null;
  const s = raw.trim();
  if (s.endsWith("rem")) {
    const v = Number(s.slice(0, -3).trim());
    return Number.isFinite(v) ? v * 16 : null;
  }
  if (s.endsWith("px")) {
    const v = Number(s.slice(0, -2).trim());
    return Number.isFinite(v) ? v : null;
  }
  return null;
}

// ---------------------------------------------------------------------------
// 3. Merge logic
// ---------------------------------------------------------------------------

function applyPairShortcut(targetLight, targetDark, changedLight, changedDark, key, pair) {
  if (pair === undefined) return;
  if (typeof pair === "string") {
    targetLight[key] = pair;
    targetDark[key] = pair;
    changedLight.add(key);
    changedDark.add(key);
    return;
  }
  if (!pair || typeof pair !== "object" || Array.isArray(pair)) {
    throw new Error(`Shortcut "${key}" must be a color string or { light, dark } object.`);
  }
  if (typeof pair.light === "string") {
    targetLight[key] = pair.light;
    changedLight.add(key);
  }
  if (typeof pair.dark === "string") {
    targetDark[key] = pair.dark;
    changedDark.add(key);
  }
}

function recomputeDerived(appearance, presetChanged, colors, explicitKeys, changedKeys) {
  const fg = parseOklch(colors.foreground);
  const sec = parseOklch(colors.secondary);
  const mut = parseOklch(colors.muted);
  const pri = parseOklch(colors.primary);

  const fgChanged = presetChanged || changedKeys.has("foreground");
  const secChanged = fgChanged || changedKeys.has("secondary");
  const mutChanged = fgChanged || changedKeys.has("muted");
  const priChanged = presetChanged || changedKeys.has("primary");

  if (secChanged && !explicitKeys.has("secondary-hover") && sec && fg) {
    colors["secondary-hover"] = formatOklch(mixOklch(sec, 0.95, fg, 0.05));
  }
  if (mutChanged && !explicitKeys.has("muted-hover") && mut && fg) {
    colors["muted-hover"] = formatOklch(mixOklch(mut, 0.95, fg, 0.05));
  }
  if (fgChanged && !explicitKeys.has("selection") && fg) {
    colors.selection = formatOklch(mixOklch(fg, 0.18, { l: 0, c: 0, h: null, a: 0 }, 0.82));
  }
  if (priChanged && "tint" in colors && !explicitKeys.has("tint") && pri) {
    const [l, k] = appearance === "light" ? [0.93, 0.4] : [0.3, 0.4];
    colors.tint = formatOklch({ l, c: pri.c * k, h: pri.h, a: 1 });
  }
  if (priChanged && "tint-hover" in colors && !explicitKeys.has("tint-hover") && pri) {
    const [l, k] = appearance === "light" ? [0.88, 0.5] : [0.35, 0.5];
    colors["tint-hover"] = formatOklch({ l, c: pri.c * k, h: pri.h, a: 1 });
  }
}

export function mergeTheme(baseTheme, overrideSpec, meta = {}) {
  if (!baseTheme?.cssVars?.theme || !baseTheme?.cssVars?.light || !baseTheme?.cssVars?.dark) {
    throw new Error("Base theme.json must contain cssVars.{theme, light, dark}.");
  }
  if (!overrideSpec || typeof overrideSpec !== "object" || Array.isArray(overrideSpec)) {
    throw new Error("Override file must be a JSON object.");
  }
  for (const key of Object.keys(overrideSpec)) {
    if (!ALLOWED_OVERRIDE_TOP_KEYS.has(key)) {
      throw new Error(
        `Unknown top-level key "${key}" in theme override. Allowed keys: ${[...ALLOWED_OVERRIDE_TOP_KEYS].join(", ")}.`,
      );
    }
  }

  const theme = { ...baseTheme.cssVars.theme };
  const light = { ...baseTheme.cssVars.light };
  const dark = { ...baseTheme.cssVars.dark };

  const presetName = overrideSpec.preset ?? "neutral";
  if (!(presetName in PRESETS)) {
    throw new Error(
      `Unknown preset "${presetName}". Expected one of: ${Object.keys(PRESETS).join(", ")}.`,
    );
  }
  const preset = PRESETS[presetName];
  if (preset) {
    Object.assign(light, preset.light);
    Object.assign(dark, preset.dark);
  }

  if (overrideSpec.radius !== undefined) {
    const baseRadius = parseLengthPx(overrideSpec.radius);
    if (baseRadius === null || baseRadius < 0) {
      throw new Error(`Invalid radius "${overrideSpec.radius}". Expected non-negative px or rem.`);
    }
    theme.radius = `${round(baseRadius, 2)}px`;
    for (const [key, factor] of RADIUS_MULTIPLIERS) {
      theme[key] = `${round(baseRadius * factor, 2)}px`;
    }
  }

  if (overrideSpec.fontSans !== undefined) {
    theme["font-sans"] = String(overrideSpec.fontSans);
  }
  if (overrideSpec.fontMono !== undefined) {
    theme["font-mono"] = String(overrideSpec.fontMono);
  }

  const changedLight = new Set();
  const changedDark = new Set();

  applyPairShortcut(light, dark, changedLight, changedDark, "primary", overrideSpec.primary);
  applyPairShortcut(
    light,
    dark,
    changedLight,
    changedDark,
    "primary-foreground",
    overrideSpec.primaryForeground,
  );
  applyPairShortcut(light, dark, changedLight, changedDark, "accent", overrideSpec.accent);
  applyPairShortcut(
    light,
    dark,
    changedLight,
    changedDark,
    "accent-foreground",
    overrideSpec.accentForeground,
  );
  applyPairShortcut(light, dark, changedLight, changedDark, "ring", overrideSpec.ring);
  applyPairShortcut(
    light,
    dark,
    changedLight,
    changedDark,
    "destructive",
    overrideSpec.destructive,
  );

  const rawLightOverrides = overrideSpec.overrides?.light ?? {};
  const rawDarkOverrides = overrideSpec.overrides?.dark ?? {};
  const explicitLight = new Set(Object.keys(rawLightOverrides));
  const explicitDark = new Set(Object.keys(rawDarkOverrides));

  for (const k of explicitLight) changedLight.add(k);
  for (const k of explicitDark) changedDark.add(k);

  Object.assign(theme, overrideSpec.overrides?.theme ?? {});
  Object.assign(light, rawLightOverrides);
  Object.assign(dark, rawDarkOverrides);

  if (overrideSpec.recomputeDerived !== false) {
    const presetChanged = presetName !== "neutral";
    recomputeDerived("light", presetChanged, light, explicitLight, changedLight);
    recomputeDerived("dark", presetChanged, dark, explicitDark, changedDark);
  }

  const baseLabel = meta.baseLabel ?? "base theme.json";
  const overrideLabel = meta.overrideLabel ?? "theme.override.json";
  return {
    $comment: `Generated by merge-theme.mjs from ${baseLabel} + ${overrideLabel} (preset=${presetName}): do not edit directly.`,
    cssVars: { theme, light, dark },
  };
}

// ---------------------------------------------------------------------------
// 4. Audit engine (missing tokens, typos, light/dark mismatch, syntax sanity)
// ---------------------------------------------------------------------------

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function closestKnown(key, knownList) {
  let best = null;
  let bestDist = 3;
  for (const candidate of knownList) {
    const d = levenshtein(key, candidate);
    if (d < bestDist) {
      bestDist = d;
      best = candidate;
    }
  }
  return best;
}

function isCustomExtensionKey(key) {
  return key.startsWith("app-") || key.startsWith("brand-");
}

function isPlausibleColor(value) {
  if (typeof value !== "string") return false;
  const s = value.trim();
  if (s === "transparent") return true;
  if (s.startsWith("oklch(")) return parseOklch(s) !== null;
  return (
    /^rgba?\(\s*.+\s*\)$/.test(s) ||
    /^hsla?\(\s*.+\s*\)$/.test(s) ||
    /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(s)
  );
}

export function auditTheme(doc, profile = "agentui-full") {
  if (!VALID_PROFILES.has(profile)) {
    throw new Error(`Unknown audit profile "${profile}". Expected "shadcn-base" or "agentui-full".`);
  }

  const issues = [];
  const { theme = {}, light = {}, dark = {} } = doc?.cssVars ?? {};

  const requiredNumbers =
    profile === "shadcn-base"
      ? SHADCN_BASE_THEME_NUMBERS
      : [...SHADCN_BASE_THEME_NUMBERS, ...AGENTUI_EXTRA_THEME_NUMBERS];
  const requiredColors =
    profile === "shadcn-base"
      ? SHADCN_BASE_COLORS
      : [...SHADCN_BASE_COLORS, ...AGENTUI_EXTRA_COLORS];

  const allKnownThemeKeys = [
    ...SHADCN_BASE_THEME_NUMBERS,
    ...AGENTUI_EXTRA_THEME_NUMBERS,
    ...REQUIRED_FONTS,
  ];
  const allKnownColorKeys = [...SHADCN_BASE_COLORS, ...AGENTUI_EXTRA_COLORS];
  const knownThemeSet = new Set(allKnownThemeKeys);
  const knownColorSet = new Set(allKnownColorKeys);

  for (const key of requiredNumbers) {
    if (!(key in theme)) {
      issues.push({
        severity: "error",
        code: "missing-number",
        section: "theme",
        key,
        message: `Missing required length token "${key}".`,
      });
      continue;
    }
    const pxVal = parseLengthPx(theme[key]);
    if (pxVal === null) {
      issues.push({
        severity: "error",
        code: "invalid-number",
        section: "theme",
        key,
        message: `Invalid length "${theme[key]}" for "${key}" (expected px or rem).`,
      });
    } else if (key.startsWith("radius") && pxVal < 0) {
      issues.push({
        severity: "error",
        code: "invalid-number",
        section: "theme",
        key,
        message: `Radius "${key}" must be >= 0px (got ${pxVal}px).`,
      });
    } else if (key.startsWith("text-") && pxVal <= 0) {
      issues.push({
        severity: "error",
        code: "invalid-number",
        section: "theme",
        key,
        message: `Text size "${key}" must be > 0px (got ${pxVal}px).`,
      });
    }
  }

  for (const key of REQUIRED_FONTS) {
    if (typeof theme[key] !== "string" || theme[key].trim().length === 0) {
      issues.push({
        severity: "error",
        code: "missing-font",
        section: "theme",
        key,
        message: `Missing required font stack "${key}".`,
      });
    }
  }

  for (const step of ["2xs", "xs", "2sm", "sm", "md", "base", "lg", "display", "readout"]) {
    const t = parseLengthPx(theme[`text-${step}`]);
    const l = parseLengthPx(theme[`leading-${step}`]);
    if (t !== null && l !== null && l < t) {
      issues.push({
        severity: "error",
        code: "invalid-leading",
        section: "theme",
        key: `leading-${step}`,
        message: `Line height leading-${step} (${l}px) is smaller than text-${step} (${t}px).`,
      });
    }
  }

  for (const key of requiredColors) {
    if (!(key in light)) {
      issues.push({
        severity: "error",
        code: "missing-color",
        section: "light",
        key,
        message: `Missing required light color "${key}".`,
      });
    }
    if (!(key in dark)) {
      issues.push({
        severity: "error",
        code: "missing-color",
        section: "dark",
        key,
        message: `Missing required dark color "${key}".`,
      });
    }
  }

  const allAppearanceKeys = new Set([...Object.keys(light), ...Object.keys(dark)]);
  for (const key of allAppearanceKeys) {
    const inLight = key in light;
    const inDark = key in dark;
    if (inLight && !inDark) {
      issues.push({
        severity: "error",
        code: "appearance-mismatch",
        section: "dark",
        key,
        message: `Token "${key}" exists in light but is missing in dark.`,
      });
    } else if (!inLight && inDark) {
      issues.push({
        severity: "error",
        code: "appearance-mismatch",
        section: "light",
        key,
        message: `Token "${key}" exists in dark but is missing in light.`,
      });
    } else if (
      inLight &&
      inDark &&
      String(light[key]).trim() === String(dark[key]).trim() &&
      !EQUAL_LIGHT_DARK_ALLOWLIST.has(key)
    ) {
      issues.push({
        severity: "warning",
        code: "identical-appearances",
        section: "light/dark",
        key,
        message: `Token "${key}" has identical light and dark values ("${light[key]}"); verify dark mode contrast.`,
      });
    }
  }

  for (const key of Object.keys(theme)) {
    if (!knownThemeSet.has(key) && !isCustomExtensionKey(key)) {
      const suggestion = closestKnown(key, allKnownThemeKeys);
      issues.push({
        severity: "warning",
        code: "unknown-key",
        section: "theme",
        key,
        suggestion,
        message: suggestion
          ? `Unknown theme key "${key}" (did you mean "${suggestion}"?).`
          : `Unknown theme key "${key}" (prefix custom keys with "app-" or "brand-").`,
      });
    }
  }

  for (const [sectionName, table] of [
    ["light", light],
    ["dark", dark],
  ]) {
    for (const [key, value] of Object.entries(table)) {
      if (!isPlausibleColor(value)) {
        issues.push({
          severity: "error",
          code: "invalid-color",
          section: sectionName,
          key,
          message: `Unrecognized color "${value}" for ${sectionName}.${key}.`,
        });
      }
      if (!knownColorSet.has(key) && !isCustomExtensionKey(key)) {
        const suggestion = closestKnown(key, allKnownColorKeys);
        issues.push({
          severity: "warning",
          code: "unknown-key",
          section: sectionName,
          key,
          suggestion,
          message: suggestion
            ? `Unknown color key "${sectionName}.${key}" (did you mean "${suggestion}"?).`
            : `Unknown color key "${sectionName}.${key}" (prefix custom keys with "app-" or "brand-").`,
        });
      }
    }
  }

  return issues;
}

// ---------------------------------------------------------------------------
// 5. CLI entry point
// ---------------------------------------------------------------------------

const USAGE = [
  "Usage: node scripts/merge-theme.mjs \\",
  "  --base <theme.json> \\",
  "  --override <theme.override.json> \\",
  "  [--out <theme.json> | --stdout] \\",
  "  [--profile shadcn-base|agentui-full] \\",
  "  [--check] [--strict]",
].join("\n");

function requireValue(argv, index, flag) {
  const value = argv[index + 1];
  if (value === undefined || value.startsWith("--")) {
    throw new Error(`Missing value for ${flag}.`);
  }
  return value;
}

function parseArgs(argv) {
  const args = { check: false, strict: false, stdout: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === "--base") {
      args.base = requireValue(argv, i, token);
      i++;
    } else if (token === "--override") {
      args.override = requireValue(argv, i, token);
      i++;
    } else if (token === "--out") {
      args.out = requireValue(argv, i, token);
      i++;
    } else if (token === "--profile") {
      args.profile = requireValue(argv, i, token);
      i++;
    } else if (token === "--check") {
      args.check = true;
    } else if (token === "--strict") {
      args.strict = true;
    } else if (token === "--stdout") {
      args.stdout = true;
    } else if (token === "--help" || token === "-h") {
      args.help = true;
    } else {
      throw new Error(`Unknown argument: ${token}`);
    }
  }
  return args;
}

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`Error: ${err.message}\n${USAGE}`);
    process.exit(2);
  }

  if (args.help) {
    console.log(USAGE);
    process.exit(0);
  }
  if (!args.base || !args.override) {
    console.error(`Error: --base and --override are required.\n${USAGE}`);
    process.exit(2);
  }
  if (args.profile && !VALID_PROFILES.has(args.profile)) {
    console.error(
      `Error: invalid --profile "${args.profile}". Expected "shadcn-base" or "agentui-full".`,
    );
    process.exit(2);
  }

  const basePath = resolve(args.base);
  const overridePath = resolve(args.override);
  let baseDoc;
  let overrideDoc;
  try {
    baseDoc = JSON.parse(readFileSync(basePath, "utf8"));
    overrideDoc = JSON.parse(readFileSync(overridePath, "utf8"));
  } catch (err) {
    console.error(`Error reading JSON input: ${err.message}`);
    process.exit(1);
  }

  let merged;
  try {
    merged = mergeTheme(baseDoc, overrideDoc, {
      baseLabel: basename(basePath),
      overrideLabel: basename(overridePath),
    });
  } catch (err) {
    console.error(`Error merging theme: ${err.message}`);
    process.exit(1);
  }

  const inferredProfile =
    args.profile ?? ("code-keyword" in (baseDoc.cssVars?.light ?? {}) ? "agentui-full" : "shadcn-base");
  const issues = auditTheme(merged, inferredProfile);
  const errors = issues.filter((i) => i.severity === "error");
  const warnings = issues.filter((i) => i.severity === "warning");

  for (const issue of issues) {
    const tag = issue.severity === "error" ? "ERROR" : "WARN";
    console.error(`[theme-audit ${tag}] ${issue.message}`);
  }

  if (errors.length > 0 || (args.strict && warnings.length > 0)) {
    console.error(
      `theme-audit failed (${errors.length} error(s), ${warnings.length} warning(s), profile=${inferredProfile}).`,
    );
    process.exit(1);
  }

  const serialized = `${JSON.stringify(merged, null, 2)}\n`;

  if (args.check) {
    if (!args.out) {
      console.error("--check requires --out <path>.");
      process.exit(2);
    }
    const outPath = resolve(args.out);
    if (!existsSync(outPath)) {
      console.error(`Generated theme file missing: ${outPath}`);
      process.exit(1);
    }
    const current = readFileSync(outPath, "utf8");
    if (current !== serialized) {
      console.error(
        `Theme file is out of date: ${outPath}. Re-run merge-theme.mjs to regenerate it.`,
      );
      process.exit(1);
    }
    console.log(`OK: ${outPath} is up to date and passed audit (${inferredProfile}).`);
    return;
  }

  if (args.stdout || !args.out) {
    process.stdout.write(serialized);
    return;
  }

  const outPath = resolve(args.out);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, serialized);
  console.log(
    `Wrote ${outPath} (preset=${overrideDoc.preset ?? "neutral"}, profile=${inferredProfile}).`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main();
}
