// DropdownMenu, ContextMenu, Menubar, Toolbar, and NavigationMenu showcase page.
import { signal, View } from "nsh";
import {
  Badge,
  Button,
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  Icon,
  Menubar,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarShortcut,
  MenubarTrigger,
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  Separator,
  Text,
  Toolbar,
} from "shadcn/native";
import { Row, Section, type ShowcasePage } from "./types";

function MenusShowcase(props: { radiusPx: () => number }) {
  const lastAction = signal("Select a menu action");
  const showLogs = signal(true);
  const wrapLines = signal(false);
  const branch = signal("main");

  return (
    <View class="gap-6">
      <Section title="DROPDOWN MENU & CONTEXT MENU">
        <View class="gap-3">
          <Row>
            <DropdownMenu
              title="Acme Actions"
              trigger={
                <Button
                  testID="showcase:menus:dropdown-trigger"
                  variant="outline"
                  size="sm"
                  style={{ borderRadius: props.radiusPx() }}
                >
                  <Icon name="Menu01" />
                  Actions Menu
                </Button>
              }
            >
              <DropdownMenuLabel>Workspace (~/code/app)</DropdownMenuLabel>
              <DropdownMenuGroup>
                <DropdownMenuItem onPress={() => lastAction.set("Dropdown: Deploy acme")}>
                  <Icon name="Play" />
                  Deploy to linux-box
                  <DropdownMenuShortcut>Cmd+D</DropdownMenuShortcut>
                </DropdownMenuItem>
                <DropdownMenuCheckboxItem
                  checked={showLogs()}
                  onCheckedChange={(e) => {
                    showLogs.set(e.checked);
                    lastAction.set(`Show logs: ${e.checked ? "on" : "off"}`);
                  }}
                >
                  Stream build logs
                </DropdownMenuCheckboxItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Target Branch</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={branch()}
                onValueChange={(e) => {
                  branch.set(e.value);
                  lastAction.set(`Branch: ${e.value}`);
                }}
              >
                <DropdownMenuRadioItem value="main">main</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="release">release</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onPress={() => lastAction.set("Dropdown: Prune cache")}
              >
                <Icon name="Cancel01" />
                Prune cache
              </DropdownMenuItem>
            </DropdownMenu>

            <ContextMenu
              title="Node Context"
              trigger={
                <View
                  testID="showcase:menus:context-surface"
                  class="rounded-lg border border-dashed border-border bg-muted px-4 py-2"
                >
                  <Text size="xs" tone="muted">
                    Right-click (or long-press) linux-box card
                  </Text>
                </View>
              }
            >
              <ContextMenuLabel>linux-box</ContextMenuLabel>
              <ContextMenuItem onPress={() => lastAction.set("Context: Inspect host")}>
                Inspect host
                <ContextMenuShortcut>Cmd+I</ContextMenuShortcut>
              </ContextMenuItem>
              <ContextMenuCheckboxItem
                checked={wrapLines()}
                onCheckedChange={(e) => {
                  wrapLines.set(e.checked);
                  lastAction.set(`Wrap lines: ${e.checked ? "on" : "off"}`);
                }}
              >
                Wrap terminal lines
              </ContextMenuCheckboxItem>
              <ContextMenuSeparator />
              <ContextMenuItem
                variant="destructive"
                onPress={() => lastAction.set("Context: Disconnect")}
              >
                Disconnect
              </ContextMenuItem>
            </ContextMenu>

            <Badge variant="outline" testID="showcase:menus:status">
              {lastAction()}
            </Badge>
          </Row>
        </View>
      </Section>

      <Section title="MENUBAR">
        <Menubar accessibilityLabel="Acme application menu">
          <MenubarMenu trigger={<MenubarTrigger>File</MenubarTrigger>}>
            <MenubarItem onPress={() => lastAction.set("Menubar: New workspace")}>
              New Workspace
              <MenubarShortcut>Cmd+N</MenubarShortcut>
            </MenubarItem>
            <MenubarItem onPress={() => lastAction.set("Menubar: Export theme")}>
              Export Theme
              <MenubarShortcut>Cmd+E</MenubarShortcut>
            </MenubarItem>
            <MenubarSeparator />
            <MenubarItem onPress={() => lastAction.set("Menubar: Close window")}>
              Close
            </MenubarItem>
          </MenubarMenu>
          <MenubarMenu trigger={<MenubarTrigger>Edit</MenubarTrigger>}>
            <MenubarItem onPress={() => lastAction.set("Menubar: Undo")}>
              Undo
              <MenubarShortcut>Cmd+Z</MenubarShortcut>
            </MenubarItem>
            <MenubarItem onPress={() => lastAction.set("Menubar: Copy path")}>
              Copy ~/code/app
            </MenubarItem>
          </MenubarMenu>
          <MenubarMenu trigger={<MenubarTrigger>View</MenubarTrigger>}>
            <MenubarItem onPress={() => lastAction.set("Menubar: Toggle inspector")}>
              Toggle Inspector
            </MenubarItem>
          </MenubarMenu>
        </Menubar>
      </Section>

      <Section title="TOOLBAR">
        <View class="self-start rounded-lg border border-border p-1">
          <Toolbar accessibilityLabel="Editor formatting actions">
            <Button
              variant="ghost"
              size="xs"
              onPress={() => lastAction.set("Toolbar: Bold")}
            >
              <Icon name="TextBold" />
              Bold
            </Button>
            <Button
              variant="ghost"
              size="xs"
              onPress={() => lastAction.set("Toolbar: Italic")}
            >
              <Icon name="TextItalic" />
              Italic
            </Button>
            <Separator orientation="vertical" />
            <Button
              variant="ghost"
              size="xs"
              onPress={() => lastAction.set("Toolbar: Format code")}
            >
              <Icon name="Code" />
              Format
            </Button>
          </Toolbar>
        </View>
      </Section>

      <Section title="NAVIGATION MENU">
        <NavigationMenu accessibilityLabel="Primary sections">
          <NavigationMenuList>
            <NavigationMenuItem>
              <NavigationMenuContent
                trigger={<NavigationMenuTrigger>Getting Started</NavigationMenuTrigger>}
              >
                <View class="w-64 gap-1 p-2">
                  <NavigationMenuLink
                    openWith="app"
                    onPress={() => lastAction.set("Nav: Quickstart")}
                  >
                    <View class="gap-0.5">
                      <Text size="sm" weight="medium">
                        Quickstart
                      </Text>
                      <Text size="xs" tone="muted">
                        Bootstrap acme in ~/code/app with shadcn/native.
                      </Text>
                    </View>
                  </NavigationMenuLink>
                  <NavigationMenuLink
                    openWith="app"
                    onPress={() => lastAction.set("Nav: Theme Tokens")}
                  >
                    <View class="gap-0.5">
                      <Text size="sm" weight="medium">
                        Theme Tokens
                      </Text>
                      <Text size="xs" tone="muted">
                        Compile theme.override.json via merge-theme.mjs.
                      </Text>
                    </View>
                  </NavigationMenuLink>
                </View>
              </NavigationMenuContent>
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuLink
                openWith="app"
                onPress={() => lastAction.set("Nav: example.com Docs")}
              >
                Documentation
              </NavigationMenuLink>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
      </Section>
    </View>
  );
}

export const menusPage: ShowcasePage = {
  id: "menus",
  title: "Menus & Toolbars",
  group: "actions",
  description: "DropdownMenu, ContextMenu, Menubar, Toolbar, and NavigationMenu controls.",
  keywords: ["menu", "dropdown", "contextmenu", "menubar", "toolbar", "navigationmenu", "nav"],
  render: (ctx) => <MenusShowcase radiusPx={ctx.radiusPx} />,
};
