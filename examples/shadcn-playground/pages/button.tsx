// Button, ButtonGroup, Toggle, and ToggleGroup showcase page.
import { signal, View } from "nsh";
import {
  Badge,
  Button,
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
  Icon,
  Spinner,
  Text,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
} from "shadcn/native";
import { Row, Section, type ShowcasePage } from "./types";

const VARIANTS = ["default", "outline", "secondary", "ghost", "destructive", "link"] as const;
const SIZES = ["xs", "sm", "default", "lg"] as const;

function ButtonShowcase(props: {
  accentHex: () => string;
  accentForegroundHex: () => string;
  radiusPx: () => number;
}) {
  const runs = signal(0);
  const pinned = signal(false);
  const formats = signal<string[]>(["bold"]);
  const alignment = signal<string[]>(["left"]);

  return (
    <View class="gap-6">
      <Section title="LIVE PRESET & COUNTER">
        <Row>
          <Button
            testID="showcase:button:primary"
            style={{
              backgroundColor: props.accentHex(),
              borderRadius: props.radiusPx(),
            }}
            onPress={() => runs.set(runs() + 1)}
          >
            <Icon name="Add01" />
            Deploy acme
          </Button>
          <Button
            testID="showcase:button:reset"
            variant="outline"
            style={{ borderRadius: props.radiusPx() }}
            onPress={() => runs.set(0)}
          >
            {`Reset (${runs()})`}
          </Button>
          <Button variant="destructive" style={{ borderRadius: props.radiusPx() }}>
            Delete
          </Button>
          <Badge variant="outline" testID="showcase:button:count">
            {`Runs: ${runs()}`}
          </Badge>
        </Row>
      </Section>

      <Section title="VARIANTS">
        <Row>
          {VARIANTS.map((variant) => (
            <Button
              testID={`showcase:button:variant:${variant}`}
              variant={variant}
              style={{ borderRadius: props.radiusPx() }}
            >
              {variant}
            </Button>
          ))}
        </Row>
      </Section>

      <Section title="SIZES & DISABLED">
        <Row>
          {SIZES.map((size) => (
            <Button variant="outline" size={size} style={{ borderRadius: props.radiusPx() }}>
              {`Size ${size}`}
            </Button>
          ))}
          <Button variant="outline" size="icon-sm" accessibilityLabel="Refresh acme">
            <Icon name="Refresh" />
          </Button>
          <Button variant="secondary" disabled style={{ borderRadius: props.radiusPx() }}>
            <Spinner />
            Building acme
          </Button>
        </Row>
      </Section>

      <Section title="BUTTON GROUP">
        <Row>
          <ButtonGroup>
            <ButtonGroupText>linux-box</ButtonGroupText>
            <Button variant="outline" size="sm" onPress={() => runs.set(runs() + 1)}>
              <Icon name="Play" />
              Run
            </Button>
            <ButtonGroupSeparator />
            <Button variant="outline" size="sm" onPress={() => runs.set(0)}>
              <Icon name="Stop" />
              Stop
            </Button>
          </ButtonGroup>
        </Row>
      </Section>

      <Section title="TOGGLE & TOGGLE GROUP">
        <Row>
          <Toggle
            testID="showcase:toggle:pin"
            variant="outline"
            pressed={pinned()}
            onPressedChange={(e) => pinned.set(e.pressed)}
          >
            <Icon name={pinned() ? "Pin" : "PinOff"} />
            {pinned() ? "Pinned" : "Pin"}
          </Toggle>

          <ToggleGroup
            variant="outline"
            size="sm"
            spacing={0}
            multiple
            value={formats()}
            onValueChange={(e) => formats.set(e.value)}
          >
            <ToggleGroupItem value="bold" accessibilityLabel="Bold">
              <Icon name="TextBold" />
            </ToggleGroupItem>
            <ToggleGroupItem value="italic" accessibilityLabel="Italic">
              <Icon name="TextItalic" />
            </ToggleGroupItem>
            <ToggleGroupItem value="underline" accessibilityLabel="Underline">
              <Icon name="TextUnderline" />
            </ToggleGroupItem>
          </ToggleGroup>

          <ToggleGroup
            variant="outline"
            size="sm"
            value={alignment()}
            onValueChange={(e) => alignment.set(e.value)}
          >
            <ToggleGroupItem value="left">Left</ToggleGroupItem>
            <ToggleGroupItem value="center">Center</ToggleGroupItem>
            <ToggleGroupItem value="right">Right</ToggleGroupItem>
          </ToggleGroup>
        </Row>
        <Text size="xs" tone="muted">
          {`Formats: ${formats().join(", ") || "none"} · Align: ${alignment()[0] ?? "none"}`}
        </Text>
      </Section>
    </View>
  );
}

export const buttonPage: ShowcasePage = {
  id: "button",
  title: "Button & Toggle",
  group: "actions",
  description: "Buttons, ButtonGroup, Toggle, and ToggleGroup across variants, sizes, and states.",
  keywords: ["button", "buttongroup", "toggle", "togglegroup", "action", "icon", "disabled"],
  render: (ctx) => (
    <ButtonShowcase
      accentHex={ctx.accentHex}
      accentForegroundHex={ctx.accentForegroundHex}
      radiusPx={ctx.radiusPx}
    />
  ),
};
