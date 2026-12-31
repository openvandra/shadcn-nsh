// Interactive TSX Playground for `shadcn-nsh` (`shadcn/native` only, zero `agentui-nsh`).
//
// Features:
// - 16 core control showcase pages organized into 5 sidebar groups with live search
// - Live Light / Dark appearance toggle (`setColorScheme`)
// - Live Device Idiom switcher (`IdiomProvider`: desktop / pad / phone)
// - Live Reading Direction switcher (`DirectionProvider`: ltr / rtl)
// - Live Theme Customizer (4 base palettes x 5 brand primaries x 4 radius steps)
//   exporting `theme.override.json` compatible with `scripts/merge-theme.mjs`

import { Clipboard, colorScheme, mount, Scroll, setColorScheme, signal, View } from "nsh";
import { Window } from "nsh/desktop";
import {
  Badge,
  Button,
  DirectionProvider,
  Icon,
  IdiomProvider,
  Input,
  Separator,
  Text,
} from "shadcn/native";
import { pages } from "./pages";
import { PAGE_GROUPS, type PreviewContext, type ShowcasePage } from "./pages/types";
import {
  BASE_PALETTES,
  buildThemeOverrideJson,
  MERGE_THEME_COMMAND,
  PRIMARY_PRESETS,
  RADIUS_PRESETS,
  resolvePreviewAccent,
  type BasePaletteId,
  type DirectionChoice,
  type IdiomChoice,
  type PrimaryPresetId,
  type RadiusPresetId,
} from "./presets";

function matchesQuery(page: ShowcasePage, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  if (page.title.toLowerCase().includes(q)) return true;
  if (page.id.toLowerCase().includes(q)) return true;
  if (page.description.toLowerCase().includes(q)) return true;
  return page.keywords.some((kw) => kw.toLowerCase().includes(q));
}

export function PlaygroundApp() {
  const pageId = signal(pages[0]?.id ?? "separator");
  const searchQuery = signal("");
  const idiom = signal<IdiomChoice>("desktop");
  const direction = signal<DirectionChoice>("ltr");
  const paletteId = signal<BasePaletteId>("neutral");
  const primaryId = signal<PrimaryPresetId>("default");
  const radiusId = signal<RadiusPresetId>("default");
  const customizerOpen = signal(true);
  const copied = signal(false);

  const activePage = () => pages.find((p) => p.id === pageId()) ?? pages[0];
  const activeGroupLabel = () =>
    PAGE_GROUPS.find((g) => g.id === activePage().group)?.label ?? "Foundations";
  const activePalette = () =>
    BASE_PALETTES.find((p) => p.id === paletteId()) ?? BASE_PALETTES[0];
  const activePrimary = () =>
    PRIMARY_PRESETS.find((p) => p.id === primaryId()) ?? PRIMARY_PRESETS[0];
  const activeRadius = () =>
    RADIUS_PRESETS.find((r) => r.id === radiusId()) ?? RADIUS_PRESETS[2];
  const activeAccent = () =>
    resolvePreviewAccent(activePalette(), activePrimary(), colorScheme() === "dark");
  const overrideJson = () =>
    buildThemeOverrideJson(activePalette(), activePrimary(), activeRadius());

  const filteredPages = () => pages.filter((p) => matchesQuery(p, searchQuery()));
  const visibleGroups = () =>
    PAGE_GROUPS.map((group) => ({
      group,
      items: filteredPages().filter((p) => p.group === group.id),
    })).filter((entry) => entry.items.length > 0);

  const previewCtx: PreviewContext = {
    paletteId: () => paletteId(),
    accentHex: () => activeAccent().hex,
    accentForegroundHex: () => activeAccent().foregroundHex,
    radiusPx: () => activeRadius().basePx,
    idiom: () => idiom(),
    direction: () => direction(),
  };

  const stageWidth = () => {
    const mode = idiom();
    if (mode === "phone") return 390;
    if (mode === "pad") return 768;
    return undefined;
  };

  async function copyOverride() {
    await Clipboard.writeText(overrideJson());
    copied.set(true);
    setTimeout(() => copied.set(false), 1800);
  }

  function resetAll() {
    idiom.set("desktop");
    direction.set("ltr");
    paletteId.set("neutral");
    primaryId.set("default");
    radiusId.set("default");
    searchQuery.set("");
  }

  return (
    <View class="flex-1 bg-background">
      {/* Top control bar */}
      <View
        testID="playground:toolbar"
        class="flex-row flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3"
      >
        <View class="flex-row items-center gap-2">
          <Text size="md" weight="semibold">
            shadcn-nsh Playground
          </Text>
          <Badge variant="secondary">shadcn/native</Badge>
          <Badge variant="outline">{`${pages.length} pages`}</Badge>
        </View>

        <View class="flex-row flex-wrap items-center gap-2">
          <Button
            testID="playground:appearance"
            variant="outline"
            size="sm"
            onPress={() => setColorScheme(colorScheme() === "dark" ? "light" : "dark")}
          >
            <Icon name={colorScheme() === "dark" ? "Moon02" : "Sun03"} />
            {colorScheme() === "dark" ? "Dark" : "Light"}
          </Button>

          <View class="flex-row items-center gap-1">
            {(
              [
                ["desktop", "Computer", "Desktop"],
                ["pad", "Tablet01", "Pad"],
                ["phone", "SmartPhone01", "Phone"],
              ] as const
            ).map(([id, icon, label]) => (
              <Button
                testID={`playground:idiom:${id}`}
                variant={idiom() === id ? "secondary" : "ghost"}
                size="sm"
                onPress={() => idiom.set(id)}
              >
                <Icon name={icon} />
                {label}
              </Button>
            ))}
          </View>

          <Button
            testID="playground:direction"
            variant="outline"
            size="sm"
            onPress={() => direction.set(direction() === "ltr" ? "rtl" : "ltr")}
          >
            {direction().toUpperCase()}
          </Button>

          <Button
            testID="playground:theme-toggle"
            variant={customizerOpen() ? "secondary" : "outline"}
            size="sm"
            onPress={() => customizerOpen.set(!customizerOpen())}
          >
            <Icon name="PaintBrush01" />
            Theme
          </Button>

          <Button testID="playground:reset" variant="ghost" size="sm" onPress={resetAll}>
            <Icon name="Refresh" />
            Reset
          </Button>

          <Button
            testID="playground:copy-override"
            variant="default"
            size="sm"
            onPress={() => void copyOverride()}
          >
            <Icon name={copied() ? "Tick02" : "Copy01"} />
            {copied() ? "Copied JSON" : "Copy theme.override.json"}
          </Button>
        </View>
      </View>

      <View class="flex-1 flex-row min-h-0">
        {/* Left grouped sidebar navigation + live search */}
        <Scroll class="w-64 border-r border-border bg-sidebar">
          <View class="gap-4 p-4">
            <View class="gap-2">
              <View class="flex-row items-center justify-between">
                <Text size="xs" tone="subtle" weight="medium">
                  CONTROLS
                </Text>
                <Badge variant="outline" testID="playground:search-count">
                  {`${filteredPages().length}/${pages.length}`}
                </Badge>
              </View>
              <Input
                testID="playground:search"
                size="sm"
                placeholder="Filter controls..."
                accessibilityLabel="Filter control pages"
                value={searchQuery()}
                onValueChange={(e) => searchQuery.set(e.value)}
              />
            </View>

            <If
              when={visibleGroups().length > 0}
              else={
                <View testID="playground:search-empty" class="gap-2 rounded-lg border border-border p-3">
                  <Text size="xs" tone="muted">
                    No matching controls for this filter.
                  </Text>
                  <Button
                    testID="playground:search-clear"
                    variant="outline"
                    size="xs"
                    onPress={() => searchQuery.set("")}
                  >
                    Clear search
                  </Button>
                </View>
              }
            >
              <View class="gap-4">
                <Each of={visibleGroups()} key={(entry) => entry.group.id}>
                  {(entry) => (
                    <View class="gap-1">
                      <Text size="2xs" tone="subtle" weight="medium">
                        {entry().group.label.toUpperCase()}
                      </Text>
                      <Each of={entry().items} key={(item) => item.id}>
                        {(item) => (
                          <Button
                            testID={`page:${item().id}`}
                            variant={pageId() === item().id ? "secondary" : "ghost"}
                            size="sm"
                            class="justify-start"
                            onPress={() => pageId.set(item().id)}
                          >
                            {item().title}
                          </Button>
                        )}
                      </Each>
                    </View>
                  )}
                </Each>
              </View>
            </If>
          </View>
        </Scroll>

        {/* Main interactive preview stage */}
        <Scroll class="flex-1 bg-background">
          <View class="items-center p-6">
            <View
              testID="playground:stage"
              class="w-full max-w-3xl gap-6 rounded-xl border border-border bg-background p-6"
              style={stageWidth() ? { width: stageWidth() } : undefined}
            >
              <View class="gap-1">
                <View class="flex-row flex-wrap items-center justify-between gap-2">
                  <View class="flex-row items-center gap-2">
                    <Text size="lg" weight="semibold" testID="playground:page-title">
                      {activePage().title}
                    </Text>
                    <Badge variant="secondary">{activeGroupLabel()}</Badge>
                  </View>
                  <Badge variant="outline" testID="playground:context-badge">
                    {`${idiom()} · ${direction().toUpperCase()} · ${colorScheme()}`}
                  </Badge>
                </View>
                <Text size="sm" tone="muted">
                  {activePage().description}
                </Text>
              </View>

              <Separator />

              <IdiomProvider idiom={idiom()}>
                <DirectionProvider direction={direction()} class="gap-6">
                  <Each of={[pageId()]}>
                    {(id) => {
                      const page = pages.find((p) => p.id === id()) ?? pages[0];
                      return page.render(previewCtx);
                    }}
                  </Each>
                </DirectionProvider>
              </IdiomProvider>
            </View>
          </View>
        </Scroll>

        {/* Right rail: shadcn-style Live Theme Customizer */}
        <If when={customizerOpen()}>
          <Scroll testID="customizer:panel" class="w-80 border-l border-border bg-sidebar">
            <View class="gap-5 p-4">
              <View class="gap-1">
                <Text size="sm" weight="semibold">
                  Theme Customizer
                </Text>
                <Text size="xs" tone="muted">
                  4 base palettes x 5 primaries x 4 radii for scripts/merge-theme.mjs.
                </Text>
              </View>

              <Separator />

              <View class="gap-2">
                <Text size="xs" tone="subtle" weight="medium">
                  BASE PALETTE
                </Text>
                <View class="flex-row flex-wrap gap-1.5">
                  {BASE_PALETTES.map((palette) => (
                    <Button
                      testID={`preset:palette:${palette.id}`}
                      variant={paletteId() === palette.id ? "secondary" : "outline"}
                      size="xs"
                      onPress={() => paletteId.set(palette.id)}
                    >
                      <View
                        class="size-2.5 rounded-full"
                        style={{
                          backgroundColor:
                            colorScheme() === "dark"
                              ? palette.swatchDarkHex
                              : palette.swatchLightHex,
                        }}
                      />
                      {palette.label}
                    </Button>
                  ))}
                </View>
              </View>

              <View class="gap-2">
                <Text size="xs" tone="subtle" weight="medium">
                  BRAND PRIMARY
                </Text>
                <View class="flex-row flex-wrap gap-1.5">
                  {PRIMARY_PRESETS.map((preset) => (
                    <Button
                      testID={`preset:primary:${preset.id}`}
                      variant={primaryId() === preset.id ? "secondary" : "outline"}
                      size="xs"
                      onPress={() => primaryId.set(preset.id)}
                    >
                      <View
                        class="size-2.5 rounded-full"
                        style={{
                          backgroundColor:
                            colorScheme() === "dark"
                              ? preset.dark.previewHex
                              : preset.light.previewHex,
                        }}
                      />
                      {preset.label}
                    </Button>
                  ))}
                </View>
              </View>

              <View class="gap-2">
                <Text size="xs" tone="subtle" weight="medium">
                  RADIUS LADDER
                </Text>
                <View class="flex-row flex-wrap gap-1.5">
                  {RADIUS_PRESETS.map((preset) => (
                    <Button
                      testID={`preset:radius:${preset.id}`}
                      variant={radiusId() === preset.id ? "secondary" : "outline"}
                      size="xs"
                      onPress={() => radiusId.set(preset.id)}
                    >
                      {preset.label}
                    </Button>
                  ))}
                </View>
              </View>

              <Separator />

              <View testID="inspector:content" class="gap-1.5">
                <Text size="xs" tone="subtle" weight="medium">
                  SUBTREE CONTEXT
                </Text>
                <Text size="xs" mono>{`appearance: ${colorScheme()}`}</Text>
                <Text size="xs" mono>{`idiom: ${idiom()}`}</Text>
                <Text size="xs" mono>{`direction: ${direction()}`}</Text>
                <Text size="xs" mono>{`palette: ${paletteId()}`}</Text>
                <Text size="xs" mono>{`primary: ${primaryId()} (${activeAccent().hex})`}</Text>
                <Text size="xs" mono>{`radius: ${activeRadius().value}`}</Text>
              </View>

              <Separator />

              <View testID="override-preview:content" class="gap-2">
                <View class="flex-row items-center justify-between">
                  <Text size="xs" tone="subtle" weight="medium">
                    theme.override.json
                  </Text>
                  <Button
                    testID="override-preview:copy"
                    variant="ghost"
                    size="xs"
                    onPress={() => void copyOverride()}
                  >
                    <Icon name={copied() ? "Tick02" : "Copy01"} />
                    {copied() ? "Copied" : "Copy"}
                  </Button>
                </View>
                <View class="rounded-md border border-border bg-muted p-2">
                  <Text testID="override-preview:json" size="2xs" mono>
                    {overrideJson()}
                  </Text>
                </View>
              </View>

              <View testID="override-preview:cli" class="gap-1.5">
                <Text size="xs" tone="subtle" weight="medium">
                  APPLY WITH MERGE SCRIPT
                </Text>
                <View class="rounded-md border border-border bg-muted p-2">
                  <Text size="2xs" mono>
                    {MERGE_THEME_COMMAND}
                  </Text>
                </View>
              </View>
            </View>
          </Scroll>
        </If>
      </View>
    </View>
  );
}

mount(() => (
  <Window id="main" title="shadcn-nsh Playground" defaultSize={{ width: 1260, height: 820 }}>
    <PlaygroundApp />
  </Window>
));
