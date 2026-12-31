// Tabs showcase page (controlled switching, line & raised variants, disabled items, vertical).
import { signal, View } from "nsh";
import { Badge, Icon, Tabs, TabsContent, TabsList, TabsTrigger, Text } from "shadcn/native";
import { Row, Section, type ShowcasePage } from "./types";
import type { DirectionChoice } from "../presets";

function TabsShowcase(props: { direction: () => DirectionChoice; radiusPx: () => number }) {
  const activeTab = signal("overview");

  return (
    <View class="gap-6">
      <Section title="CONTROLLED LINE TABS WITH DISABLED ITEM">
        <View class="gap-3">
          <Row>
            <Badge variant="outline" testID="showcase:tabs:active">
              {`Active: ${activeTab()}`}
            </Badge>
          </Row>
          <Tabs value={activeTab()} onValueChange={(e) => activeTab.set(e.value)}>
            <TabsList variant="line" rule accessibilityLabel="Workspace tabs">
              <TabsTrigger testID="showcase:tabs:overview" value="overview">
                Overview
              </TabsTrigger>
              <TabsTrigger testID="showcase:tabs:hosts" value="hosts">
                Hosts
              </TabsTrigger>
              <TabsTrigger testID="showcase:tabs:archived" value="archived" disabled>
                Archived
              </TabsTrigger>
            </TabsList>
            <TabsContent testID="showcase:tabs:content:overview" value="overview">
              <View class="pt-3">
                <Text size="sm">Workspace path: ~/code/app (maintained by sam).</Text>
              </View>
            </TabsContent>
            <TabsContent testID="showcase:tabs:content:hosts" value="hosts">
              <View class="pt-3">
                <Text size="sm">Primary node: linux-box (https://example.com/acme).</Text>
              </View>
            </TabsContent>
          </Tabs>
        </View>
      </Section>

      <Section title="DEFAULT VARIANT WITH ICONS">
        <Tabs defaultValue="preview">
          <TabsList accessibilityLabel="View mode">
            <TabsTrigger value="preview">
              <Icon name="Browser" />
              Preview
            </TabsTrigger>
            <TabsTrigger value="code">
              <Icon name="Code" />
              Code
            </TabsTrigger>
          </TabsList>
          <TabsContent value="preview">
            <View class="pt-3">
              <Text size="sm" tone="muted">
                {`Active direction: ${props.direction().toUpperCase()} (arrow keys reverse in RTL).`}
              </Text>
            </View>
          </TabsContent>
          <TabsContent value="code">
            <View class="pt-3">
              <Text size="xs" mono>
                {'<Tabs value={tab()} onValueChange={(e) => tab.set(e.value)}>...</Tabs>'}
              </Text>
            </View>
          </TabsContent>
        </Tabs>
      </Section>

      <Section title="VERTICAL ORIENTATION">
        <Tabs orientation="vertical" defaultValue="general">
          <TabsList accessibilityLabel="Settings sections">
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="tokens">Tokens</TabsTrigger>
          </TabsList>
          <TabsContent value="general">
            <Text size="sm">General configuration for acme.</Text>
          </TabsContent>
          <TabsContent value="tokens">
            <Text size="sm">{`Base radius preview: ${props.radiusPx()}px.`}</Text>
          </TabsContent>
        </Tabs>
      </Section>
    </View>
  );
}

export const tabsPage: ShowcasePage = {
  id: "tabs",
  title: "Tabs",
  group: "navigation-data",
  description: "Controlled tab switching, underline and pill variants, disabled triggers, and vertical layout.",
  keywords: ["tabs", "tablist", "tabpanel", "navigation", "switch"],
  render: (ctx) => <TabsShowcase direction={ctx.direction} radiusPx={ctx.radiusPx} />,
};
