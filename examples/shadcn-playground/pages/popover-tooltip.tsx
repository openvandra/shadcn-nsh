// Popover, HoverCard, and Tooltip showcase page.
import { signal, View } from "nsh";
import {
  Avatar,
  Badge,
  Button,
  Field,
  FieldLabel,
  HoverCard,
  Icon,
  Input,
  Popover,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  Text,
  Tooltip,
  TooltipText,
} from "shadcn/native";
import { Row, Section, type ShowcasePage } from "./types";

function PopoverTooltipShowcase(props: { radiusPx: () => number }) {
  const popoverOpen = signal(false);
  const hostName = signal("linux-box");

  return (
    <View class="gap-6">
      <Section title="POPOVER (CONTROLLED)">
        <Row>
          <Popover
            testID="showcase:popover"
            open={popoverOpen()}
            onOpenChange={(e) => popoverOpen.set(e.open)}
            trigger={
              <Button
                testID="showcase:popover:trigger"
                variant="outline"
                size="sm"
                style={{ borderRadius: props.radiusPx() }}
              >
                <Icon name="SlidersHorizontal" />
                Configure Node
              </Button>
            }
          >
            <View class="w-64 gap-3">
              <PopoverHeader>
                <PopoverTitle text="Node settings" />
                <PopoverDescription text="Update host target for ~/code/app." />
              </PopoverHeader>
              <Field>
                <FieldLabel htmlFor="popover-host" text="Hostname" />
                <Input
                  id="popover-host"
                  size="sm"
                  value={hostName()}
                  onValueChange={(e) => hostName.set(e.value)}
                />
              </Field>
              <Button size="xs" onPress={() => popoverOpen.set(false)}>
                Done
              </Button>
            </View>
          </Popover>

          <Badge variant="outline">{`Host: ${hostName()}`}</Badge>
        </Row>
      </Section>

      <Section title="HOVER CARD">
        <Row>
          <HoverCard
            testID="showcase:hover-card"
            delay={150}
            trigger={
              <Button variant="link" size="sm">
                @sam
              </Button>
            }
          >
            <View class="flex-row items-start gap-3">
              <Avatar name="Sam Acme" size="default" />
              <View class="gap-1 flex-1">
                <Text size="sm" weight="semibold">
                  sam
                </Text>
                <Text size="xs" tone="muted">
                  Maintainer of acme at ~/code/app (sam@example.com).
                </Text>
                <Text size="2xs" tone="subtle">
                  Active on linux-box
                </Text>
              </View>
            </View>
          </HoverCard>
          <Text size="xs" tone="muted">
            Hover @sam to inspect maintainer details.
          </Text>
        </Row>
      </Section>

      <Section title="TOOLTIP">
        <Row>
          <Button
            variant="outline"
            size="sm"
            style={{ borderRadius: props.radiusPx() }}
            tooltip={<Tooltip>Deploy acme to linux-box</Tooltip>}
          >
            <Icon name="CloudServer" />
            Top Tooltip
          </Button>

          <Button
            variant="outline"
            size="sm"
            style={{ borderRadius: props.radiusPx() }}
            tooltip={
              <Tooltip side="bottom">
                <TooltipText>Verify theme.json</TooltipText>
                <TooltipText muted>--strict</TooltipText>
              </Tooltip>
            }
          >
            <Icon name="SecurityCheck" />
            Bottom Rich Tooltip
          </Button>

          <Button
            variant="outline"
            size="icon-sm"
            accessibilityLabel="Workspace info"
            tooltip={<Tooltip side="right">https://example.com/acme</Tooltip>}
          >
            <Icon name="InformationCircle" />
          </Button>
        </Row>
      </Section>
    </View>
  );
}

export const popoverTooltipPage: ShowcasePage = {
  id: "popover-tooltip",
  title: "Popover & Tooltip",
  group: "overlays",
  description: "Anchored Popover panels, HoverCard previews, and inverted Tooltip hints.",
  keywords: ["popover", "hovercard", "tooltip", "overlay", "hint", "floating"],
  render: (ctx) => <PopoverTooltipShowcase radiusPx={ctx.radiusPx} />,
};
