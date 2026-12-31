// Accordion (single and multiple modes) and Collapsible showcase page.
import { signal, View } from "nsh";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Badge,
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Icon,
  Text,
} from "shadcn/native";
import { Row, Section, type ShowcasePage } from "./types";

function AccordionShowcase() {
  const singleOpen = signal<string[]>(["setup"]);
  const multiOpen = signal<string[]>(["runtime", "theme"]);
  const detailsOpen = signal(false);

  return (
    <View class="gap-6">
      <Section title="SINGLE ACCORDION">
        <View class="gap-2">
          <Badge variant="outline" testID="showcase:accordion:single-state">
            {`Open: ${singleOpen().join(", ") || "none"}`}
          </Badge>
          <Accordion value={singleOpen()} onValueChange={(e) => singleOpen.set(e.value)}>
            <AccordionItem value="setup">
              <AccordionTrigger testID="showcase:accordion:setup">
                How does acme initialize on linux-box?
              </AccordionTrigger>
              <AccordionContent>
                <Text size="sm" tone="muted">
                  Run nsh check inside ~/code/app to generate typed bindings from shadcn/native.
                </Text>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="tokens">
              <AccordionTrigger testID="showcase:accordion:tokens">
                Where do theme tokens live?
              </AccordionTrigger>
              <AccordionContent>
                <Text size="sm" tone="muted">
                  Each app keeps a single theme.json next to nsh.json, compiled from
                  theme.override.json.
                </Text>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="disabled" disabled>
              <AccordionTrigger>Legacy adapter (disabled)</AccordionTrigger>
              <AccordionContent>
                <Text size="sm" tone="muted">
                  Disabled accordion items cannot be expanded.
                </Text>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </View>
      </Section>

      <Section title="MULTIPLE ACCORDION">
        <Accordion multiple value={multiOpen()} onValueChange={(e) => multiOpen.set(e.value)}>
          <AccordionItem value="runtime">
            <AccordionTrigger>Native Rust controls</AccordionTrigger>
            <AccordionContent>
              <Text size="sm" tone="muted">
                All components render natively through shadcn-nsh without webview wrappers.
              </Text>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="theme">
            <AccordionTrigger>Live light and dark appearance</AccordionTrigger>
            <AccordionContent>
              <Text size="sm" tone="muted">
                Switching appearance updates surface and foreground tokens across every control.
              </Text>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </Section>

      <Section title="COLLAPSIBLE">
        <Collapsible open={detailsOpen()} onOpenChange={(e) => detailsOpen.set(e.open)}>
          <View class="gap-3 rounded-lg border border-border p-4">
            <Row>
              <Text size="sm" weight="medium">
                Deployment logs for sam on linux-box
              </Text>
              <CollapsibleTrigger>
                <Button testID="showcase:collapsible:toggle" variant="outline" size="xs">
                  <Icon name={detailsOpen() ? "ArrowUp01" : "ArrowDown01"} />
                  {detailsOpen() ? "Hide logs" : "Show logs"}
                </Button>
              </CollapsibleTrigger>
            </Row>
            <CollapsibleContent>
              <View class="gap-1 rounded-md bg-muted p-3">
                <Text size="xs" mono>
                  [ok] built acme in ~/code/app
                </Text>
                <Text size="xs" mono>
                  [ok] verified https://example.com/acme
                </Text>
              </View>
            </CollapsibleContent>
          </View>
        </Collapsible>
      </Section>
    </View>
  );
}

export const accordionPage: ShowcasePage = {
  id: "accordion",
  title: "Accordion & Collapsible",
  group: "navigation-data",
  description: "Single-open and multi-open Accordion groups plus controlled Collapsible disclosure.",
  keywords: ["accordion", "collapsible", "disclosure", "expand", "collapse"],
  render: () => <AccordionShowcase />,
};
