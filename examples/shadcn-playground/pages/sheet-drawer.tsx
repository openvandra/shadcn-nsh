// Sheet and Drawer showcase page (side panels and swipeable bottom drawers).
import { signal, View } from "nsh";
import {
  Badge,
  Button,
  Drawer,
  DrawerClose,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  Field,
  FieldLabel,
  Icon,
  Input,
  Sheet,
  SheetClose,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  type SheetSide,
  Text,
} from "shadcn/native";
import { Row, Section, type ShowcasePage } from "./types";

function SheetDrawerShowcase(props: { accentHex: () => string; radiusPx: () => number }) {
  const sheetOpen = signal(false);
  const sheetSide = signal<SheetSide>("right");
  const drawerOpen = signal(false);
  const profileName = signal("sam");
  const lastSaved = signal("No changes saved");

  return (
    <View class="gap-6">
      <Section title="SHEET (SIDE OVERLAYS)">
        <Row>
          {(["right", "left", "bottom"] as const).map((side) => (
            <Button
              testID={`showcase:sheet:trigger:${side}`}
              variant={side === "right" ? "default" : "outline"}
              size="sm"
              style={
                side === "right"
                  ? { backgroundColor: props.accentHex(), borderRadius: props.radiusPx() }
                  : { borderRadius: props.radiusPx() }
              }
              onPress={() => {
                sheetSide.set(side);
                sheetOpen.set(true);
              }}
            >
              <Icon name={side === "left" ? "SidebarLeft" : "SidebarRight"} />
              {`Open ${side} sheet`}
            </Button>
          ))}
        </Row>
      </Section>

      <Section title="DRAWER (SWIPEABLE BOTTOM PANEL)">
        <Row>
          <Button
            testID="showcase:drawer:trigger"
            variant="outline"
            size="sm"
            style={{ borderRadius: props.radiusPx() }}
            onPress={() => drawerOpen.set(true)}
          >
            <Icon name="ArrowUp01" />
            Open Bottom Drawer
          </Button>
          <Badge variant="outline" testID="showcase:sheet-drawer:status">
            {lastSaved()}
          </Badge>
        </Row>
      </Section>

      <Sheet
        testID="showcase:sheet"
        side={sheetSide()}
        open={sheetOpen()}
        onOpenChange={(e) => sheetOpen.set(e.open)}
      >
        <SheetHeader>
          <SheetTitle text={`Workspace Sheet (${sheetSide()})`} />
          <SheetDescription text="Inspect or update acme settings for ~/code/app." />
        </SheetHeader>
        <View class="gap-4 px-4 py-2">
          <Field>
            <FieldLabel htmlFor="sheet-owner" text="Maintainer" />
            <Input
              id="sheet-owner"
              value={profileName()}
              onValueChange={(e) => profileName.set(e.value)}
            />
          </Field>
          <Text size="xs" tone="muted">
            Host: linux-box · Domain: example.com
          </Text>
        </View>
        <SheetFooter>
          <SheetClose render={<Button variant="outline">Close</Button>} />
          <Button
            testID="showcase:sheet:save"
            style={{ backgroundColor: props.accentHex(), borderRadius: props.radiusPx() }}
            onPress={() => {
              lastSaved.set(`Saved sheet (${profileName()})`);
              sheetOpen.set(false);
            }}
          >
            Save
          </Button>
        </SheetFooter>
      </Sheet>

      <Drawer
        testID="showcase:drawer"
        open={drawerOpen()}
        showSwipeHandle
        snapPoints={[0.45, 0.8]}
        onOpenChange={(e) => drawerOpen.set(e.open)}
      >
        <DrawerHeader>
          <DrawerTitle text="Deploy Checklist" />
          <DrawerDescription text="Verify acme on linux-box before publishing to example.com." />
        </DrawerHeader>
        <View class="gap-2 px-4 py-2">
          <Text size="sm">1. Run nsh check in ~/code/app</Text>
          <Text size="sm">2. Run nsh test across playground suites</Text>
          <Text size="sm">3. Audit theme.json with merge-theme.mjs --strict</Text>
        </View>
        <DrawerFooter>
          <DrawerClose render={<Button variant="outline">Dismiss</Button>} />
          <Button
            testID="showcase:drawer:confirm"
            style={{ backgroundColor: props.accentHex(), borderRadius: props.radiusPx() }}
            onPress={() => {
              lastSaved.set("Checklist approved");
              drawerOpen.set(false);
            }}
          >
            Approve
          </Button>
        </DrawerFooter>
      </Drawer>
    </View>
  );
}

export const sheetDrawerPage: ShowcasePage = {
  id: "sheet-drawer",
  title: "Sheet & Drawer",
  group: "overlays",
  description: "Directional Sheet side panels and swipeable bottom Drawer overlays.",
  keywords: ["sheet", "drawer", "panel", "sidebar", "bottom-sheet", "overlay"],
  render: (ctx) => <SheetDrawerShowcase accentHex={ctx.accentHex} radiusPx={ctx.radiusPx} />,
};
