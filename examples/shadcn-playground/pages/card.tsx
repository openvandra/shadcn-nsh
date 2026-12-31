// Card compound family showcase page (Header, Title, Description, Action, Content, Footer).
import { signal, View } from "nsh";
import {
  Badge,
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Icon,
  Text,
} from "shadcn/native";
import { Section, type ShowcasePage } from "./types";

function CardShowcase(props: { accentHex: () => string; radiusPx: () => number }) {
  const status = signal("Healthy");

  return (
    <View class="gap-6">
      <Section title="DEFAULT DENSITY">
        <Card class="w-full" style={{ borderRadius: props.radiusPx() + 4 }}>
          <CardHeader>
            <CardTitle>Acme Node</CardTitle>
            <CardDescription>~/code/app on linux-box — maintained by sam</CardDescription>
            <CardAction>
              <Badge variant="secondary">{status()}</Badge>
            </CardAction>
          </CardHeader>
          <CardContent class="gap-2">
            <Text size="sm">
              Cards compose Header, Title, Description, Action, Content, and Footer using shared
              surface and border tokens.
            </Text>
          </CardContent>
          <CardFooter class="justify-between">
            <Text size="xs" tone="muted">
              https://example.com/acme
            </Text>
            <Button
              size="sm"
              style={{
                backgroundColor: props.accentHex(),
                borderRadius: props.radiusPx(),
              }}
              onPress={() => status.set(status() === "Healthy" ? "Syncing" : "Healthy")}
            >
              <Icon name="Refresh" />
              Toggle Status
            </Button>
          </CardFooter>
        </Card>
      </Section>

      <Section title="COMPACT (SM)">
        <Card size="sm" class="w-full" style={{ borderRadius: props.radiusPx() + 2 }}>
          <CardHeader>
            <CardTitle>Release Health</CardTitle>
            <CardDescription>All shadcn-nsh base token checks passing</CardDescription>
            <CardAction>
              <Badge variant="success">Passing</Badge>
            </CardAction>
          </CardHeader>
          <CardContent>
            <Text size="sm" tone="muted">
              Single app theme verified for acme at ~/code/app.
            </Text>
          </CardContent>
          <CardFooter class="justify-end gap-2">
            <Button variant="outline" size="sm" style={{ borderRadius: props.radiusPx() }}>
              Inspect
            </Button>
          </CardFooter>
        </Card>
      </Section>
    </View>
  );
}

export const cardPage: ShowcasePage = {
  id: "card",
  title: "Card",
  group: "foundations",
  description: "Composed Card surfaces with Header, Title, Description, Action, Content, and Footer.",
  keywords: ["card", "header", "footer", "surface", "container", "panel"],
  render: (ctx) => <CardShowcase accentHex={ctx.accentHex} radiusPx={ctx.radiusPx} />,
};
