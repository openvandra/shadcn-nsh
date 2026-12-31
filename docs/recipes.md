# `shadcn-nsh` Minimal Recipes

Copy-paste minimal examples (each 20 lines or fewer) for the six core base
controls: `Separator`, `Button`, `Card`, `Dialog`, `Field`, and `Tabs`.

All snippets use synthetic sample data (`acme`, `sam`, `~/code/app`,
`linux-box`, `example.com`).

## Setup & Import Paths

- **Single theme rule:** keep one `theme.json` beside `nsh.json`. Pure Rust apps
  can also start without a file using `shadcn::theme::snapshot_tokens()`.
- **Rust imports:** add `shadcn = { package = "shadcn-nsh", path = "..." }` and
  import `use shadcn::ui;`.
- **TSX imports:** enable `features = ["native-module"]` on `shadcn-nsh` in
  `nsh.json` and import base controls directly from `"shadcn/native"`.
- **Stable `testID` convention:** name composite controls with `<root>` plus
  `:trigger`, `:content`, `:close`, and `:backdrop` suffixes.

---

## 1. Separator

Horizontal section divider and vertical inline divider.

### Rust (16 lines)

```rust
use nsh_core::prelude::*;
use shadcn::ui::{self, SeparatorOrientation};

#[component]
pub fn AcmeDivider() -> impl IntoElement {
    view()
        .gap_3()
        .child(text("acme — ~/code/app"))
        .child(ui::separator())
        .child(
            view().flex_row().items_center().gap_2()
                .child(text("sam"))
                .child(ui::separator().orientation(SeparatorOrientation::Vertical))
                .child(text("linux-box")),
        )
}
```

### TSX (16 lines)

```tsx
import { View } from "nsh";
import { Separator, Text } from "shadcn/native";

export function AcmeDivider() {
  return (
    <View class="gap-3">
      <Text>acme — ~/code/app</Text>
      <Separator />
      <View class="flex-row items-center gap-2">
        <Text>sam</Text>
        <Separator orientation="vertical" />
        <Text>linux-box</Text>
      </View>
    </View>
  );
}
```

---

## 2. Button

Primary button (automatically tinting child `<Icon />` via inherited ink) paired
with a secondary outline action.

### Rust (19 lines)

```rust
use nsh_core::{element::ComponentBuilder, prelude::*};
use shadcn::ui::{self, ButtonSize, ButtonVariant, IconName};

#[component]
pub fn AcmeActions() -> impl IntoElement {
    let runs = signal(0_u32);
    view().flex_row().items_center().gap_2()
        .child(
            ui::button().test_id("run-acme")
                .child(ui::icon().name(IconName::Add01))
                .child("Run acme")
                .on_press(move || runs.update(|n| *n += 1)),
        )
        .child(
            ui::button().variant(ButtonVariant::Outline).size(ButtonSize::Sm)
                .child(text(move || format!("Reset ({})", runs.get())))
                .on_press(move || runs.set(0)),
        )
}
```

### TSX (17 lines)

```tsx
import { signal, View } from "nsh";
import { Button, Icon } from "shadcn/native";

export function AcmeActions() {
  const runs = signal(0);
  return (
    <View class="flex-row items-center gap-2">
      <Button testID="run-acme" onPress={() => runs.set(runs() + 1)}>
        <Icon name="Add01" />
        Run acme
      </Button>
      <Button variant="outline" size="sm" onPress={() => runs.set(0)}>
        {`Reset (${runs()})`}
      </Button>
    </View>
  );
}
```

---

## 3. Card

Composed card surface (`CardHeader`, `CardTitle`, `CardDescription`,
`CardContent`, `CardFooter`) in compact `sm` density.

### Rust (18 lines)

```rust
use nsh_core::prelude::*;
use shadcn::ui::{self, ButtonVariant, CardSize};

#[component]
pub fn AcmeProjectCard() -> impl IntoElement {
    ui::card()
        .size(CardSize::Sm)
        .child(
            ui::card_header()
                .child(ui::card_title().child("Acme Node"))
                .child(ui::card_description().child("Running on linux-box")),
        )
        .child(ui::card_content().child("Workspace: ~/code/app"))
        .child(
            ui::card_footer()
                .child(ui::button().variant(ButtonVariant::Outline).child("Open")),
        )
}
```

### TSX (18 lines)

```tsx
import { Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Text } from "shadcn/native";

export function AcmeProjectCard() {
  return (
    <Card size="sm" class="w-96 max-w-full">
      <CardHeader>
        <CardTitle>Acme Node</CardTitle>
        <CardDescription>Running on linux-box</CardDescription>
      </CardHeader>
      <CardContent>
        <Text>Workspace: ~/code/app</Text>
      </CardContent>
      <CardFooter>
        <Button variant="outline">Open</Button>
      </CardFooter>
    </Card>
  );
}
```

---

## 4. Dialog

Controlled confirmation dialog: centered on desktop, bottom sheet on phone
(`sheet = true`). Passing `testID="deploy"` derives `deploy:backdrop`.

### Rust (18 lines)

```rust
use nsh_core::{element::ComponentBuilder, prelude::*};
use shadcn::ui::{self, ButtonVariant};

#[component]
pub fn AcmeConfirmDialog() -> impl IntoElement {
    let open = signal(false);
    view()
        .child(ui::button().test_id("deploy:trigger").child("Deploy").on_press(move || open.set(true)))
        .child(
            ui::dialog().test_id("deploy").open(move || Some(open.get())).on_open_change(move |v: &bool| open.set(*v))
                .child(ui::dialog_header()
                    .child(ui::dialog_title().text("Deploy acme"))
                    .child(ui::dialog_description().text("Push ~/code/app to linux-box.")))
                .child(ui::dialog_footer()
                    .child(ui::button().variant(ButtonVariant::Outline).child("Cancel").on_press(move || open.set(false)))
                    .child(ui::button().child("Confirm").on_press(move || open.set(false)))),
        )
}
```

### TSX (19 lines)

```tsx
import { signal } from "nsh";
import { Button, Dialog, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "shadcn/native";

export function AcmeConfirmDialog() {
  const open = signal(false);
  return (
    <Dialog testID="deploy" open={open()} onOpenChange={(e) => open.set(e.open)}
      trigger={<Button testID="deploy:trigger">Deploy</Button>}>
      <DialogHeader>
        <DialogTitle text="Deploy acme" />
        <DialogDescription text="Push ~/code/app to linux-box." />
      </DialogHeader>
      <DialogFooter>
        <Button variant="outline" onPress={() => open.set(false)}>Cancel</Button>
        <Button onPress={() => open.set(false)}>Confirm</Button>
      </DialogFooter>
    </Dialog>
  );
}
```

---

## 5. Field

Validated form field with accessible label association (`htmlFor` -> `id`),
helper description, and reactive error message.

### Rust (19 lines)

```rust
use nsh_core::prelude::*;
use shadcn::ui::{self, FieldErrorItem};

#[component]
pub fn AcmeEmailField() -> impl IntoElement {
    let email = signal(SharedString::from("sam@example.com"));
    let invalid = computed(move || !email.get().contains('@'));
    ui::field().invalid(move || invalid.get())
        .child(ui::field_label().html_for("acme-email").text("Contact email"))
        .child(ui::input().id("acme-email").invalid(move || invalid.get())
            .value(move || Some(email.get()))
            .on_value_change(move |v: &SharedString| email.set(v.clone())))
        .child(ui::field_description().child("Notifications for acme."))
        .child(ui::field_error().errors(move || if invalid.get() {
            vec![FieldErrorItem { message: Some("Enter a valid example.com email.".into()) }]
        } else {
            Vec::new()
        }))
}
```

### TSX (16 lines)

```tsx
import { signal } from "nsh";
import { Field, FieldDescription, FieldError, FieldLabel, Input } from "shadcn/native";

export function AcmeEmailField() {
  const email = signal("sam@example.com");
  const invalid = () => !email().includes("@");
  return (
    <Field invalid={invalid()}>
      <FieldLabel htmlFor="acme-email" text="Contact email" />
      <Input id="acme-email" invalid={invalid()} value={email()}
        onValueChange={(e) => email.set(e.value)} />
      <FieldDescription>Notifications for acme.</FieldDescription>
      <FieldError errors={invalid() ? [{ message: "Enter a valid example.com email." }] : []} />
    </Field>
  );
}
```

---

## 6. Tabs

Underline-indicator tabs with accessible group labeling and automatic RTL arrow
reversal inside `DirectionProvider`.

### Rust (14 lines)

```rust
use nsh_core::prelude::*;
use shadcn::ui::{self, TabsListVariant};

#[component]
pub fn AcmeWorkspaceTabs() -> impl IntoElement {
    ui::tabs().default_value("overview")
        .child(
            ui::tabs_list().variant(TabsListVariant::Line).rule(true).accessibility_label("Sections")
                .child(ui::tabs_trigger().value("overview").child("Overview"))
                .child(ui::tabs_trigger().value("hosts").child("Hosts")),
        )
        .child(ui::tabs_content().value("overview").child("Path: ~/code/app"))
        .child(ui::tabs_content().value("hosts").child("Host: linux-box"))
}
```

### TSX (18 lines)

```tsx
import { Tabs, TabsContent, TabsList, TabsTrigger, Text } from "shadcn/native";

export function AcmeWorkspaceTabs() {
  return (
    <Tabs defaultValue="overview">
      <TabsList variant="line" rule accessibilityLabel="Sections">
        <TabsTrigger testID="ws-tabs:trigger:overview" value="overview">Overview</TabsTrigger>
        <TabsTrigger testID="ws-tabs:trigger:hosts" value="hosts">Hosts</TabsTrigger>
      </TabsList>
      <TabsContent testID="ws-tabs:content:overview" value="overview">
        <Text>Path: ~/code/app</Text>
      </TabsContent>
      <TabsContent testID="ws-tabs:content:hosts" value="hosts">
        <Text>Host: linux-box</Text>
      </TabsContent>
    </Tabs>
  );
}
```
