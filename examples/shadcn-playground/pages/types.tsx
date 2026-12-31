// Shared showcase page contract, navigation groups, and layout helpers.
import { type JSX, View } from "nsh";
import { Text } from "shadcn/native";
import type { BasePaletteId, DirectionChoice, IdiomChoice } from "../presets";

export type PageGroupId = "foundations" | "actions" | "forms" | "overlays" | "navigation-data";

export interface PageGroupMeta {
  id: PageGroupId;
  label: string;
}

export const PAGE_GROUPS: readonly PageGroupMeta[] = [
  { id: "foundations", label: "Foundations" },
  { id: "actions", label: "Actions" },
  { id: "forms", label: "Forms" },
  { id: "overlays", label: "Overlays" },
  { id: "navigation-data", label: "Navigation & Data" },
];

export interface PreviewContext {
  paletteId: () => BasePaletteId;
  accentHex: () => string;
  accentForegroundHex: () => string;
  radiusPx: () => number;
  idiom: () => IdiomChoice;
  direction: () => DirectionChoice;
}

export interface ShowcasePage {
  id: string;
  title: string;
  group: PageGroupId;
  description: string;
  keywords: readonly string[];
  render: (ctx: PreviewContext) => JSX.Element;
}

export function Section(props: { title: string; children: JSX.Element }) {
  return (
    <View class="gap-3">
      <Text size="xs" tone="subtle" weight="medium">
        {props.title}
      </Text>
      {props.children}
    </View>
  );
}

export function Row(props: { children: JSX.Element }) {
  return <View class="flex-row flex-wrap items-center gap-2">{props.children}</View>;
}
