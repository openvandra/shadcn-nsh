// Avatar, Badge, Kbd, Label, and Text showcase page.
import { View } from "nsh";
import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  Badge,
  Icon,
  Kbd,
  KbdGroup,
  Label,
  Text,
} from "shadcn/native";
import { Row, Section, type ShowcasePage } from "./types";

const BADGE_VARIANTS = [
  "default",
  "secondary",
  "outline",
  "destructive",
  "success",
  "warning",
  "info",
  "ghost",
] as const;

export const avatarBadgePage: ShowcasePage = {
  id: "avatar-badge",
  title: "Avatar, Badge & Text",
  group: "foundations",
  description: "Avatar sizes and stacks, Badge variants, Kbd shortcuts, Label, and Text typography.",
  keywords: ["avatar", "badge", "kbd", "keyboard", "label", "text", "typography", "pill"],
  render: () => (
    <View class="gap-6">
      <Section title="AVATARS & AVATAR GROUP">
        <Row>
          <Avatar size="sm" name="Sam Acme">
            <AvatarBadge variant="success" />
          </Avatar>
          <Avatar size="default" name="Sam Acme">
            <AvatarBadge variant="info" />
          </Avatar>
          <Avatar size="lg" name="Acme Bot" fallback={<AvatarFallback>AB</AvatarFallback>}>
            <AvatarBadge variant="warning" />
          </Avatar>

          <AvatarGroup limit={3} total={5} overflow={<AvatarGroupCount>+2</AvatarGroupCount>}>
            <Avatar name="Sam Lee" />
            <Avatar name="Acme Ops" />
            <Avatar name="Linux Box" />
          </AvatarGroup>
        </Row>
      </Section>

      <Section title="BADGE VARIANTS">
        <Row>
          {BADGE_VARIANTS.map((variant) => (
            <Badge variant={variant}>
              <Icon name="Sparkles" size="xs" />
              {variant}
            </Badge>
          ))}
        </Row>
      </Section>

      <Section title="KEYBOARD SHORTCUTS (KBD)">
        <Row>
          <KbdGroup>
            <Kbd>Cmd</Kbd>
            <Kbd>K</Kbd>
          </KbdGroup>
          <Text size="xs" tone="muted">
            Command palette
          </Text>
          <KbdGroup>
            <Kbd>Cmd</Kbd>
            <Kbd>Shift</Kbd>
            <Kbd>P</Kbd>
          </KbdGroup>
          <Text size="xs" tone="muted">
            Deploy acme
          </Text>
        </Row>
      </Section>

      <Section title="LABEL & TYPOGRAPHY SCALE">
        <View class="gap-2">
          <Label text="Workspace profile — sam@example.com" />
          <Text size="lg" weight="semibold">
            Heading Large (lg / semibold)
          </Text>
          <Text size="base" weight="medium">
            Body Base (base / medium) — ~/code/app on linux-box
          </Text>
          <Text size="sm" tone="muted">
            Muted Secondary (sm / muted) — https://example.com/acme
          </Text>
          <Text size="xs" mono tone="subtle">
            Monospace Readout (xs / mono) — shadcn-nsh@0.1.44
          </Text>
        </View>
      </Section>
    </View>
  ),
};
