// Select, NativeSelect, and Combobox showcase page.
import { signal, View } from "nsh";
import { Badge, Combobox, Label, NativeSelect, Select, Text } from "shadcn/native";
import { Row, Section, type ShowcasePage } from "./types";

const HOST_ITEMS = [
  { value: "linux-box", title: "linux-box (primary)", group: "Compute" },
  { value: "edge-eu", title: "edge.example.com", group: "Compute" },
  { value: "staging", title: "staging.example.com", group: "Preview" },
  { value: "retired", title: "legacy-node (offline)", group: "Preview", disabled: true },
];

const FRAMEWORK_ITEMS = [
  { value: "shadcn-nsh", title: "shadcn-nsh" },
  { value: "nsh-core", title: "nsh-core" },
  { value: "nsh-base", title: "nsh-base" },
  { value: "theme-cli", title: "merge-theme.mjs" },
];

function SelectShowcase() {
  const selectedHost = signal<string | null>("linux-box");
  const nativeEnv = signal<string | null>("staging");
  const comboSingle = signal<string[]>(["shadcn-nsh"]);
  const comboMulti = signal<string[]>(["shadcn-nsh", "nsh-base"]);

  return (
    <View class="gap-6">
      <Section title="SELECT (GROUPED ITEMS)">
        <View class="gap-2">
          <Label htmlFor="pg-select-host" text="Deployment target" />
          <Row>
            <Select
              id="pg-select-host"
              testID="showcase:select:host"
              items={HOST_ITEMS}
              value={selectedHost()}
              placeholder="Choose target host"
              onChange={(e) => selectedHost.set(e.value)}
            />
            <Badge variant="outline">{`Selected: ${selectedHost() ?? "none"}`}</Badge>
          </Row>
        </View>
      </Section>

      <Section title="NATIVE SELECT">
        <View class="gap-2">
          <Label htmlFor="pg-native-env" text="Fallback environment" />
          <Row>
            <NativeSelect
              id="pg-native-env"
              testID="showcase:native-select:env"
              size="sm"
              items={HOST_ITEMS}
              value={nativeEnv()}
              placeholder="Select environment"
              onChange={(e) => nativeEnv.set(e.value)}
            />
            <Text size="xs" tone="muted">{`Native value: ${nativeEnv() ?? "none"}`}</Text>
          </Row>
        </View>
      </Section>

      <Section title="COMBOBOX (SINGLE & MULTI-CHIP)">
        <View class="gap-4">
          <View class="gap-2">
            <Label htmlFor="pg-combo-single" text="Primary package" />
            <Combobox
              id="pg-combo-single"
              inputTestID="showcase:combobox:single"
              items={FRAMEWORK_ITEMS}
              value={comboSingle()}
              cleanable
              placeholder="Search packages..."
              empty="No matching package."
              onChange={(e) => comboSingle.set(e.value)}
            />
            <Text size="xs" tone="muted">
              {`Chosen: ${comboSingle().join(", ") || "none"}`}
            </Text>
          </View>

          <View class="gap-2">
            <Label htmlFor="pg-combo-multi" text="Enabled modules" />
            <Combobox
              id="pg-combo-multi"
              inputTestID="showcase:combobox:multi"
              multiple
              indicator="checkbox"
              items={FRAMEWORK_ITEMS}
              value={comboMulti()}
              placeholder="Filter modules..."
              empty="No matching module."
              onChange={(e) => comboMulti.set(e.value)}
            />
            <Text size="xs" tone="muted">
              {`Modules (${comboMulti().length}): ${comboMulti().join(", ") || "none"}`}
            </Text>
          </View>
        </View>
      </Section>
    </View>
  );
}

export const selectPage: ShowcasePage = {
  id: "select",
  title: "Select & Combobox",
  group: "forms",
  description: "Select, NativeSelect, and searchable single/multi-select Combobox controls.",
  keywords: ["select", "nativeselect", "combobox", "dropdown", "picker", "autocomplete"],
  render: () => <SelectShowcase />,
};
