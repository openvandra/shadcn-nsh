// Command and CommandDialog showcase page (searchable grouped commands and shortcuts).
import { signal, View } from "nsh";
import {
  Badge,
  Button,
  Command,
  CommandDialog,
  type CommandItem,
  Icon,
  Text,
} from "shadcn/native";
import { Row, Section, type ShowcasePage } from "./types";

const COMMAND_ITEMS: CommandItem[] = [
  {
    id: "deploy-linux-box",
    label: "Deploy acme to linux-box",
    keywords: ["release", "ship", "host"],
    group: "Workspace",
    shortcut: "mod+shift+d",
  },
  {
    id: "open-workspace",
    label: "Open ~/code/app",
    keywords: ["folder", "project", "directory"],
    group: "Workspace",
    shortcut: "mod+o",
  },
  {
    id: "audit-theme",
    label: "Run theme audit (--strict)",
    keywords: ["tokens", "merge", "colors"],
    group: "Theme",
    shortcut: "mod+shift+t",
    checked: true,
  },
  {
    id: "copy-override",
    label: "Export theme.override.json",
    keywords: ["clipboard", "json", "preset"],
    group: "Theme",
  },
  {
    id: "open-docs",
    label: "Visit example.com/acme",
    keywords: ["help", "guide", "sam"],
    group: "Links",
  },
  {
    id: "legacy-sync",
    label: "Sync deprecated adapter",
    group: "Links",
    disabled: true,
  },
];

function CommandShowcase(props: { radiusPx: () => number }) {
  const query = signal("");
  const lastSelected = signal("None yet");
  const dialogOpen = signal(false);

  return (
    <View class="gap-6">
      <Section title="INLINE COMMAND PALETTE">
        <View class="gap-3">
          <Row>
            <Badge variant="outline" testID="showcase:command:selected">
              {`Last command: ${lastSelected()}`}
            </Badge>
            <Button
              testID="showcase:command:open-dialog"
              variant="outline"
              size="sm"
              style={{ borderRadius: props.radiusPx() }}
              onPress={() => dialogOpen.set(true)}
            >
              <Icon name="CommandLine" />
              Open CommandDialog
            </Button>
          </Row>

          <View class="rounded-lg border border-border bg-popover">
            <Command
              testID="showcase:command:inline"
              items={COMMAND_ITEMS}
              query={query()}
              placeholder="Type a command or keyword (e.g. theme, deploy)..."
              emptyLabel="No matching acme command."
              loop
              onQueryChange={(e) => query.set(e.query)}
              onSelect={(e) => lastSelected.set(e.id)}
            />
          </View>
          <Text size="xs" tone="muted">
            Type to filter across labels and keywords; groups and shortcuts update natively.
          </Text>
        </View>
      </Section>

      <CommandDialog
        testID="showcase:command:dialog"
        open={dialogOpen()}
        showCloseButton
        title="Acme Command Palette"
        description="Search workspace commands for sam on linux-box."
        onOpenChange={(e) => dialogOpen.set(e.open)}
      >
        <Command
          items={COMMAND_ITEMS}
          autoFocus
          placeholder="Run acme action..."
          onSelect={(e) => {
            lastSelected.set(`${e.id} (dialog)`);
            dialogOpen.set(false);
          }}
        />
      </CommandDialog>
    </View>
  );
}

export const commandPage: ShowcasePage = {
  id: "command",
  title: "Command",
  group: "actions",
  description: "Virtualised searchable Command palette and modal CommandDialog with groups and shortcuts.",
  keywords: ["command", "cmdk", "palette", "search", "shortcuts", "menu"],
  render: (ctx) => <CommandShowcase radiusPx={ctx.radiusPx} />,
};
