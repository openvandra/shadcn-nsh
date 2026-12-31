// Alert and Empty state showcase page.
import { signal, View } from "nsh";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  Icon,
  Text,
} from "shadcn/native";
import { Section, type ShowcasePage } from "./types";

function AlertEmptyShowcase(props: { accentHex: () => string; radiusPx: () => number }) {
  const createdCount = signal(0);
  const dismissed = signal(false);

  return (
    <View class="gap-6">
      <Section title="ALERTS (DEFAULT, DESTRUCTIVE, SEMANTIC)">
        <View class="gap-3">
          <If when={!dismissed()}>
            <Alert>
              <Icon name="InformationCircle" />
              <AlertTitle>Workspace synchronized</AlertTitle>
              <AlertDescription>
                acme synced ~/code/app with linux-box for sam.
              </AlertDescription>
              <AlertAction>
                <Button variant="ghost" size="xs" onPress={() => dismissed.set(true)}>
                  Dismiss
                </Button>
              </AlertAction>
            </Alert>
          </If>

          <Alert variant="destructive">
            <Icon name="Alert02" />
            <AlertTitle>Token audit warning</AlertTitle>
            <AlertDescription>
              Run merge-theme.mjs --strict before publishing example.com release assets.
            </AlertDescription>
          </Alert>

          <Alert variant="success">
            <Icon name="CheckmarkCircle02" />
            <AlertTitle>All checks passed</AlertTitle>
            <AlertDescription>
              Zero agentui-nsh dependencies detected in shadcn-playground.
            </AlertDescription>
          </Alert>
        </View>
      </Section>

      <Section title="EMPTY STATE">
        <View class="rounded-xl border border-border">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Icon name="FolderOpen" />
              </EmptyMedia>
              <EmptyTitle>No queued releases</EmptyTitle>
              <EmptyDescription>
                Create a release artifact for acme in ~/code/app to deploy on linux-box.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <View class="flex-row items-center gap-2">
                <Button
                  testID="showcase:empty:create"
                  size="sm"
                  style={{
                    backgroundColor: props.accentHex(),
                    borderRadius: props.radiusPx(),
                  }}
                  onPress={() => createdCount.set(createdCount() + 1)}
                >
                  <Icon name="Add01" />
                  Create Release
                </Button>
                <Badge variant="outline">{`Created: ${createdCount()}`}</Badge>
              </View>
            </EmptyContent>
          </Empty>
        </View>
        <If when={dismissed()}>
          <Button variant="link" size="sm" onPress={() => dismissed.set(false)}>
            Restore dismissed alert
          </Button>
        </If>
      </Section>
    </View>
  );
}

export const alertPage: ShowcasePage = {
  id: "alert",
  title: "Alert & Empty",
  group: "navigation-data",
  description: "Inline status Alerts (default, destructive, success) and Empty state guidance.",
  keywords: ["alert", "empty", "banner", "notice", "destructive", "placeholder"],
  render: (ctx) => <AlertEmptyShowcase accentHex={ctx.accentHex} radiusPx={ctx.radiusPx} />,
};
