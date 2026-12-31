// Theme presets and `theme.override.json` generator aligned with `scripts/merge-theme.mjs`.

export type IdiomChoice = "desktop" | "pad" | "phone";
export type DirectionChoice = "ltr" | "rtl";
export type BasePaletteId = "neutral" | "zinc" | "slate" | "stone";
export type PrimaryPresetId = "default" | "blue" | "emerald" | "amber" | "rose";
export type RadiusPresetId = "sharp" | "compact" | "default" | "rounded";

export interface BasePalettePreset {
  id: BasePaletteId;
  label: string;
  swatchLightHex: string;
  swatchDarkHex: string;
  primaryLightHex: string;
  primaryDarkHex: string;
  primaryForegroundLightHex: string;
  primaryForegroundDarkHex: string;
}

export interface RadiusPreset {
  id: RadiusPresetId;
  label: string;
  basePx: number;
  value: string;
  ladder: Record<string, string>;
}

export interface PrimarySwatch {
  primary: string;
  primaryForeground: string;
  ring: string;
  previewHex: string;
  previewForegroundHex: string;
}

export interface PrimaryPreset {
  id: PrimaryPresetId;
  label: string;
  light: PrimarySwatch;
  dark: PrimarySwatch;
}

export interface ThemeOverrideSpec {
  $comment: string;
  preset: BasePaletteId;
  radius: string;
  primary?: { light: string; dark: string };
  primaryForeground?: { light: string; dark: string };
  ring?: { light: string; dark: string };
  overrides?: {
    light: Record<string, string>;
    dark: Record<string, string>;
  };
}

export const MERGE_THEME_COMMAND =
  "node ../../scripts/merge-theme.mjs --base theme.json --override theme.override.json --out theme.json --strict";

export const BASE_PALETTES: readonly BasePalettePreset[] = [
  {
    id: "neutral",
    label: "Neutral",
    swatchLightHex: "#737373",
    swatchDarkHex: "#A3A3A3",
    primaryLightHex: "#171717",
    primaryDarkHex: "#E5E5E5",
    primaryForegroundLightHex: "#FFFFFF",
    primaryForegroundDarkHex: "#141414",
  },
  {
    id: "zinc",
    label: "Zinc",
    swatchLightHex: "#71717A",
    swatchDarkHex: "#A1A1AA",
    primaryLightHex: "#18181B",
    primaryDarkHex: "#E4E4E7",
    primaryForegroundLightHex: "#FAFAFA",
    primaryForegroundDarkHex: "#18181B",
  },
  {
    id: "slate",
    label: "Slate",
    swatchLightHex: "#64748B",
    swatchDarkHex: "#94A3B8",
    primaryLightHex: "#0F172A",
    primaryDarkHex: "#E2E8F0",
    primaryForegroundLightHex: "#F8FAFC",
    primaryForegroundDarkHex: "#0F172A",
  },
  {
    id: "stone",
    label: "Stone",
    swatchLightHex: "#78716C",
    swatchDarkHex: "#A8A29E",
    primaryLightHex: "#1C1917",
    primaryDarkHex: "#E7E5E4",
    primaryForegroundLightHex: "#FAFAF9",
    primaryForegroundDarkHex: "#1C1917",
  },
];

export const RADIUS_PRESETS: readonly RadiusPreset[] = [
  {
    id: "sharp",
    label: "0px",
    basePx: 0,
    value: "0px",
    ladder: {
      radius: "0px",
      "radius-xs": "0px",
      "radius-sm": "0px",
      "radius-md": "0px",
      "radius-lg": "0px",
      "radius-xl": "0px",
      "radius-2xl": "0px",
    },
  },
  {
    id: "compact",
    label: "6px",
    basePx: 6,
    value: "6px",
    ladder: {
      radius: "6px",
      "radius-xs": "2.4px",
      "radius-sm": "3.6px",
      "radius-md": "4.8px",
      "radius-lg": "6px",
      "radius-xl": "8.4px",
      "radius-2xl": "10.8px",
    },
  },
  {
    id: "default",
    label: "10px",
    basePx: 10,
    value: "10px",
    ladder: {
      radius: "10px",
      "radius-xs": "4px",
      "radius-sm": "6px",
      "radius-md": "8px",
      "radius-lg": "10px",
      "radius-xl": "14px",
      "radius-2xl": "18px",
    },
  },
  {
    id: "rounded",
    label: "14px",
    basePx: 14,
    value: "14px",
    ladder: {
      radius: "14px",
      "radius-xs": "5.6px",
      "radius-sm": "8.4px",
      "radius-md": "11.2px",
      "radius-lg": "14px",
      "radius-xl": "19.6px",
      "radius-2xl": "25.2px",
    },
  },
];

export const PRIMARY_PRESETS: readonly PrimaryPreset[] = [
  {
    id: "default",
    label: "Base",
    light: {
      primary: "oklch(0.205 0 0)",
      primaryForeground: "oklch(1 0 0)",
      ring: "oklch(0.556 0 0)",
      previewHex: "#171717",
      previewForegroundHex: "#FFFFFF",
    },
    dark: {
      primary: "oklch(0.922 0 0)",
      primaryForeground: "oklch(0.192 0 0)",
      ring: "oklch(0.708 0 0)",
      previewHex: "#E5E5E5",
      previewForegroundHex: "#141414",
    },
  },
  {
    id: "blue",
    label: "Blue",
    light: {
      primary: "oklch(0.546 0.245 262.881)",
      primaryForeground: "oklch(0.985 0 0)",
      ring: "oklch(0.546 0.245 262.881)",
      previewHex: "#2563EB",
      previewForegroundHex: "#FAFAFA",
    },
    dark: {
      primary: "oklch(0.623 0.214 259.815)",
      primaryForeground: "oklch(0.145 0 0)",
      ring: "oklch(0.623 0.214 259.815)",
      previewHex: "#60A5FA",
      previewForegroundHex: "#0A0A0A",
    },
  },
  {
    id: "emerald",
    label: "Emerald",
    light: {
      primary: "oklch(0.448 0.119 151.328)",
      primaryForeground: "oklch(0.985 0 0)",
      ring: "oklch(0.448 0.119 151.328)",
      previewHex: "#059669",
      previewForegroundHex: "#FAFAFA",
    },
    dark: {
      primary: "oklch(0.696 0.17 162.48)",
      primaryForeground: "oklch(0.145 0 0)",
      ring: "oklch(0.696 0.17 162.48)",
      previewHex: "#34D399",
      previewForegroundHex: "#0A0A0A",
    },
  },
  {
    id: "amber",
    label: "Amber",
    light: {
      primary: "oklch(0.555 0.163 48.998)",
      primaryForeground: "oklch(0.985 0 0)",
      ring: "oklch(0.555 0.163 48.998)",
      previewHex: "#D97706",
      previewForegroundHex: "#FAFAFA",
    },
    dark: {
      primary: "oklch(0.769 0.188 70.08)",
      primaryForeground: "oklch(0.145 0 0)",
      ring: "oklch(0.769 0.188 70.08)",
      previewHex: "#FBBF24",
      previewForegroundHex: "#0A0A0A",
    },
  },
  {
    id: "rose",
    label: "Rose",
    light: {
      primary: "oklch(0.514 0.222 16.935)",
      primaryForeground: "oklch(0.985 0 0)",
      ring: "oklch(0.514 0.222 16.935)",
      previewHex: "#E11D48",
      previewForegroundHex: "#FAFAFA",
    },
    dark: {
      primary: "oklch(0.645 0.246 16.439)",
      primaryForeground: "oklch(0.969 0.015 12.422)",
      ring: "oklch(0.645 0.246 16.439)",
      previewHex: "#FB7185",
      previewForegroundHex: "#FFF1F2",
    },
  },
];

export function resolvePreviewAccent(
  palette: BasePalettePreset,
  primary: PrimaryPreset,
  dark: boolean,
): { hex: string; foregroundHex: string } {
  if (primary.id === "default") {
    return dark
      ? { hex: palette.primaryDarkHex, foregroundHex: palette.primaryForegroundDarkHex }
      : { hex: palette.primaryLightHex, foregroundHex: palette.primaryForegroundLightHex };
  }
  const swatch = dark ? primary.dark : primary.light;
  return { hex: swatch.previewHex, foregroundHex: swatch.previewForegroundHex };
}

export function buildThemeOverrideSpec(
  palette: BasePalettePreset,
  primary: PrimaryPreset,
  radius: RadiusPreset,
): ThemeOverrideSpec {
  const payload: ThemeOverrideSpec = {
    $comment:
      "Generated by shadcn-nsh Playground for acme (~/code/app). Compile with scripts/merge-theme.mjs.",
    preset: palette.id,
    radius: radius.value,
  };

  if (primary.id !== "default") {
    payload.primary = {
      light: primary.light.primary,
      dark: primary.dark.primary,
    };
    payload.primaryForeground = {
      light: primary.light.primaryForeground,
      dark: primary.dark.primaryForeground,
    };
    payload.ring = {
      light: primary.light.ring,
      dark: primary.dark.ring,
    };
    payload.overrides = {
      light: {
        "sidebar-primary": primary.light.primary,
      },
      dark: {
        "sidebar-primary": primary.dark.primary,
      },
    };
  }

  return payload;
}

export function buildThemeOverrideJson(
  palette: BasePalettePreset,
  primary: PrimaryPreset,
  radius: RadiusPreset,
): string {
  return JSON.stringify(buildThemeOverrideSpec(palette, primary, radius), null, 2);
}
