// Separator showcase page (horizontal section breaks and vertical toolbar dividers).
import { View } from "nsh";
import { Badge, Separator, Text } from "shadcn/native";
import { Row, Section, type ShowcasePage } from "./types";

export const separatorPage: ShowcasePage = {
  id: "separator",
  title: "Separator",
  group: "foundations",
  description: "Horizontal section breaks and vertical inline dividers for toolbars.",
  keywords: ["divider", "rule", "line", "horizontal", "vertical", "toolbar"],
  render: (ctx) => (
    <View class="gap-6">
      <Section title="HORIZONTAL">
        <View
          class="gap-3 border border-border bg-card p-4"
          style={{ borderRadius: ctx.radiusPx() + 4 }}
        >
          <View class="gap-1">
            <Text size="sm" weight="medium">
              Acme Workspace
            </Text>
            <Text size="xs" tone="muted">
              Directory: ~/code/app
            </Text>
          </View>
          <Separator />
          <Text size="sm" tone="muted">
            Ready to build on linux-box for sam.
          </Text>
        </View>
      </Section>

      <Section title="VERTICAL TOOLBAR">
        <Row>
          <Text size="sm">sam</Text>
          <Separator orientation="vertical" />
          <Text size="sm">linux-box</Text>
          <Separator orientation="vertical" />
          <Text size="sm">example.com</Text>
          <Separator orientation="vertical" />
          <Badge variant="secondary">{ctx.idiom()}</Badge>
        </Row>
      </Section>
    </View>
  ),
};
