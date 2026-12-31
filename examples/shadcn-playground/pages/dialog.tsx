// Dialog and AlertDialog showcase page (controlled modals, form dialog, destructive confirm).
import { signal, View } from "nsh";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  Badge,
  Button,
  Dialog,
  DialogBody,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldLabel,
  Icon,
  Input,
  Text,
} from "shadcn/native";
import { Row, Section, type ShowcasePage } from "./types";
import type { IdiomChoice } from "../presets";

type DialogSizeChoice = "default" | "wide" | "full";

function DialogShowcase(props: {
  accentHex: () => string;
  radiusPx: () => number;
  idiom: () => IdiomChoice;
}) {
  const open = signal(false);
  const size = signal<DialogSizeChoice>("default");
  const releaseTag = signal("v0.2.0");
  const alertOpen = signal(false);
  const lastOutcome = signal("Not yet confirmed");

  return (
    <View class="gap-6">
      <Section title="FORM DIALOG (CONTROLLED)">
        <Row>
          {(["default", "wide", "full"] as const).map((choice) => (
            <Button
              testID={`deploy-dialog:trigger:${choice}`}
              variant={choice === "default" ? "default" : "outline"}
              style={
                choice === "default"
                  ? { backgroundColor: props.accentHex(), borderRadius: props.radiusPx() }
                  : { borderRadius: props.radiusPx() }
              }
              onPress={() => {
                size.set(choice);
                open.set(true);
              }}
            >
              {`Open Dialog (${choice})`}
            </Button>
          ))}
        </Row>

        <Row>
          <Badge variant="outline" testID="deploy-dialog:status">
            {lastOutcome()}
          </Badge>
          <Text size="xs" tone="muted">
            {props.idiom() === "phone"
              ? "Phone idiom active: default size presents as a bottom sheet."
              : "Desktop/Pad idiom active: dialog centers on the stage."}
          </Text>
        </Row>
      </Section>

      <Section title="ALERT DIALOG (DESTRUCTIVE CONFIRM)">
        <Row>
          <Button
            testID="purge-alert:trigger"
            variant="destructive"
            style={{ borderRadius: props.radiusPx() }}
            onPress={() => alertOpen.set(true)}
          >
            <Icon name="Alert02" />
            Reset Staging Cache
          </Button>
        </Row>
      </Section>

      <Dialog
        testID="deploy-dialog"
        size={size()}
        open={open()}
        onOpenChange={(e) => open.set(e.open)}
      >
        <DialogHeader>
          <DialogTitle text="Deploy acme to linux-box" />
          <DialogDescription text="Release ~/code/app for sam using the active theme tokens." />
        </DialogHeader>
        <DialogBody class="gap-3">
          <Field>
            <FieldLabel htmlFor="dialog-release-tag" text="Release tag" />
            <Input
              id="dialog-release-tag"
              testID="deploy-dialog:tag"
              value={releaseTag()}
              onValueChange={(e) => releaseTag.set(e.value)}
            />
          </Field>
          <Text size="xs" tone="muted">
            Destination: https://example.com/acme
          </Text>
        </DialogBody>
        <DialogFooter>
          <Button
            testID="deploy-dialog:cancel"
            variant="outline"
            style={{ borderRadius: props.radiusPx() }}
            onPress={() => {
              lastOutcome.set("Cancelled dialog");
              open.set(false);
            }}
          >
            Cancel
          </Button>
          <Button
            testID="deploy-dialog:confirm"
            style={{ backgroundColor: props.accentHex(), borderRadius: props.radiusPx() }}
            onPress={() => {
              lastOutcome.set(`Deployed ${releaseTag()} (${size()})`);
              open.set(false);
            }}
          >
            Confirm Deploy
          </Button>
        </DialogFooter>
      </Dialog>

      <AlertDialog
        testID="purge-alert"
        size="sm"
        open={alertOpen()}
        onOpenChange={(e) => alertOpen.set(e.open)}
      >
        <AlertDialogHeader>
          <AlertDialogMedia>
            <Icon name="Alert02" tone="destructive" />
          </AlertDialogMedia>
          <AlertDialogTitle text="Reset acme cache?" />
          <AlertDialogDescription text="This clears temporary build artifacts on linux-box for sam." />
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            testID="purge-alert:cancel"
            onPress={() => {
              lastOutcome.set("Alert cancelled");
              alertOpen.set(false);
            }}
          >
            Keep Cache
          </AlertDialogCancel>
          <AlertDialogAction
            testID="purge-alert:confirm"
            variant="destructive"
            onPress={() => {
              lastOutcome.set("Staging cache cleared");
              alertOpen.set(false);
            }}
          >
            Clear Cache
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialog>
    </View>
  );
}

export const dialogPage: ShowcasePage = {
  id: "dialog",
  title: "Dialog & AlertDialog",
  group: "overlays",
  description: "Controlled form modals, size presets, phone sheet adaptation, and AlertDialog confirmations.",
  keywords: ["dialog", "alertdialog", "modal", "confirm", "popup", "form"],
  render: (ctx) => (
    <DialogShowcase accentHex={ctx.accentHex} radiusPx={ctx.radiusPx} idiom={ctx.idiom} />
  ),
};
