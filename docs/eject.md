# Ejecting Individual `shadcn-nsh` Controls

When L1 theme overrides and L2 composition cannot express a control change—such
as adding a custom `Brand` button variant with a built-in `loading` spinner or
an `Elevated` card variant—copy that single thin control into your application
and keep importing `shadcn-nsh`'s shared foundation modules.

## When to Eject

Choose the lowest layer that solves your requirement:

1. **L1 (`ThemeBuilder` / `theme.override.json`)**: global palette, brand
   accent, radius ladder, or font stacks. See
   [customization.md](customization.md).
2. **L2 (Composition + `class` / `style_with`)**: local spacing, width,
   dividers, slot order, or `testID`s.
3. **L3 (Local Ejection — this guide)**: new visual variants, new interactive
   states, custom press curves, or custom keyboard handling inside a specific
   control.

## Shared `TypeId` and Single Theme Authority

In `nsh-core`, cross-component context (`provide_context` / `use_context`) is
keyed by **Rust `TypeId`**, and every theme token reads from the single global
**`nsh_base::theme()`** singleton.

Because an ejected control imports its foundation from `shadcn_nsh` rather than
copying foundation code, it remains 100% interoperable with every stock control:

- A stock `shadcn_nsh::ui::ButtonGroup` stitches shared corners and borders
  between an ejected `AcmeButton` and a stock `Button` because both use
  `shadcn_nsh::joined::Group` (same `TypeId`).
- A stock `shadcn_nsh::ui::Icon` placed inside `AcmeButton` or
  `AcmeCardDescription` inherits tone and size because both use
  `shadcn_nsh::ink` (same `TypeId`).
- Both ejected and stock controls read `shadcn_nsh::theme::{color, number, shadow}`
  backed by the single global `nsh_base::theme()`, so light/dark switching and
  font scaling stay synchronized automatically.

### The Four Ejection Rules

1. **Never duplicate foundation modules**: always `use shadcn_nsh::{theme, style, press, slot, ink, has, joined, places, container, form, text_input};`. Duplicating `Marks` or `Ink` produces a different `TypeId` and silently disconnects context.
2. **Keep `nsh-base` / `shadcn_nsh::press` behavior primitives**: wrap interactive controls in `press::press_button()` or the corresponding `nsh-base` element so keyboard focus, activation, disabled cursor handling, and accessibility roles stay intact.
3. **Consume theme tokens only**: read colors, radii, type sizes, motion, and shadows from `shadcn_nsh::theme` instead of hardcoding colors or pixel radii.
4. **Keep a single Cargo dependency instance**: run `cargo tree -d` and confirm `shadcn-nsh`, `nsh-core`, and `nsh-base` each resolve to a single version in the workspace.

### Provenance Header

Add a short provenance header at the top of each ejected file so future
upstream updates can be diffed cleanly:

```rust
//! Ejected from: shadcn-nsh@0.1.43 (ui/button.rs, source-sha256: e1fe877c...)
//! Local modifications for acme (~/code/app): added `Brand` variant and `loading` prop.
```

---

## Template 1: Ejecting `Button` (`src/ui/acme_button.rs`)

This template ejects `Button` for the synthetic `acme` app (`~/code/app`) to:

- add `AcmeButtonVariant::Brand` with `theme::shadow::RAISED`,
- add `loading: Prop<bool>` that disables presses, sets `busy`, and renders a
  stock `shadcn_nsh::ui::spinner()`, and
- preserve full interoperability with stock `ButtonGroup`, `Field`, `InputGroup`,
  and `Icon`.

```rust
//! Ejected from: shadcn-nsh@0.1.43 (ui/button.rs, source-sha256: e1fe877c67d8ad2e063dea158c4ccb12b268222b36fff4921d761a9e1547d58a)
//! Local modifications for acme (~/code/app):
//! - Added `AcmeButtonVariant::Brand` using `theme::shadow::RAISED`
//! - Added `loading: Prop<bool>` with automatic `busy`, `disabled`, and inline `Spinner`
//! - Removed upper-layer slot checks not needed by acme

use nsh_core::{LineHeight, element::StyleRefinement, prelude::*};

// Reuse shadcn_nsh's single foundation so TypeIds and nsh_base::theme() match stock controls.
use shadcn_nsh::{
    has, ink, joined, places, press, slot, style, text_input,
    theme::{color, number, shadow},
    ui::{self, ButtonSize, IconSize, IconTone},
};

/// Visual variants for [`AcmeButton`].
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, PropEnum)]
pub enum AcmeButtonVariant {
    /// Standard primary button.
    #[default]
    Default,
    /// Raised brand action using `theme::shadow::RAISED`.
    Brand,
    /// Bordered outline button.
    Outline,
    /// Secondary muted surface button.
    Secondary,
    /// Transparent ghost button.
    Ghost,
    /// Destructive action button.
    Destructive,
    /// Inline link-styled button.
    Link,
}

impl AcmeButtonVariant {
    fn icon_tone(self) -> IconTone {
        match self {
            Self::Default | Self::Brand => IconTone::PrimaryForeground,
            Self::Outline | Self::Ghost => IconTone::Default,
            Self::Secondary => IconTone::SecondaryForeground,
            Self::Destructive => IconTone::Destructive,
            Self::Link => IconTone::Primary,
        }
    }

    fn style(self, s: StyleRefinement) -> StyleRefinement {
        match self {
            Self::Default => s
                .bg(color::primary())
                .text_color(color::primary_foreground()),
            Self::Brand => s
                .bg(color::primary())
                .text_color(color::primary_foreground())
                .shadow(shadow::RAISED.layers()),
            Self::Outline => s
                .border_color(color::border())
                .bg(color::background())
                .expanded(|s| s.bg(color::muted()).text_color(color::foreground()))
                .dark(|s| s.bg(AdaptiveColor::TRANSPARENT)),
            Self::Secondary => s
                .bg(color::secondary())
                .text_color(color::secondary_foreground()),
            Self::Ghost => s.expanded(|s| s.bg(color::muted()).text_color(color::foreground())),
            Self::Destructive => s
                .bg(color::destructive().opacity(0.1))
                .text_color(color::destructive())
                .dark(|s| s.bg(color::destructive().opacity(0.2))),
            Self::Link => s.text_color(color::primary()),
        }
    }

    fn hover_style(self, s: StyleRefinement) -> StyleRefinement {
        match self {
            Self::Default | Self::Brand => s.bg(color::primary().opacity(0.85)),
            Self::Outline => s
                .bg(color::muted())
                .text_color(color::foreground())
                .dark(|s| s.bg(color::muted())),
            Self::Secondary => s.bg(color::secondary_hover()),
            Self::Ghost => s
                .bg(color::muted())
                .text_color(color::foreground())
                .dark(|s| s.bg(color::muted().opacity(0.5))),
            Self::Destructive => s
                .bg(color::destructive().opacity(0.2))
                .dark(|s| s.bg(color::destructive().opacity(0.3))),
            Self::Link => s.underline(),
        }
    }
}

/// Props for [`AcmeButton`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct AcmeButtonProps {
    /// Visual variant (default `"default"`).
    #[prop(default)]
    pub variant: Prop<AcmeButtonVariant>,
    /// Size step (default `"default"`).
    #[prop(default)]
    pub size: Prop<ButtonSize>,
    /// Disables presses, marks `busy`, and shows an inline spinner.
    #[prop(default)]
    pub loading: Prop<bool>,
    /// Renders an invalid ring when true.
    #[prop(default)]
    pub invalid: Prop<bool>,
    /// Indicates this button opens a popup menu or dialog.
    #[prop(default)]
    pub has_popup: Prop<bool>,
    /// Disables pointer and keyboard activation.
    #[prop(default)]
    pub disabled: Prop<bool>,
    /// Explicit accessibility label for icon-only buttons.
    pub accessibility_label: Prop<Option<SharedString>>,
    /// Toggle pressed state.
    pub pressed: Prop<Option<bool>>,
    /// Marks the active item in a navigation or segmented group.
    #[prop(default)]
    pub current: Prop<bool>,
    /// Expanded state for disclosure triggers.
    pub expanded: Prop<Option<bool>>,
    /// Extra touch hit slop in points.
    #[prop(default)]
    pub hit_slop: Prop<f32>,
    /// Button label and icons.
    pub children: Prop<Children>,
}

/// Events emitted by [`AcmeButton`].
#[derive(Debug, Clone, PartialEq, Event)]
pub enum AcmeButtonEvent {
    /// Emitted when activated by pointer or keyboard.
    Press,
}

/// Locally ejected button for `acme` that interoperates with stock `ButtonGroup`,
/// `Field`, `InputGroup`, and `Icon`.
#[component]
pub fn AcmeButton(props: AcmeButtonProps, cx: Scope<AcmeButtonEvent>) -> impl IntoElement {
    // 1. Preserve shared cross-component contexts via shadcn_nsh TypeIds.
    has::count("button", || true);
    let [has_icon_end, has_icon_start] =
        has::provide(["icon=inline-end", "icon=inline-start"]);
    slot::provide("button");
    let in_button_group = slot::inside("button-group");
    let joined_part = joined::take();

    // 2. Stock icons inside AcmeButton inherit tone and 16pt size.
    ink::provide(move || props.variant.get().icon_tone());
    ink::provide_size(16.0);

    // 3. Field placement and InputGroup addon support.
    let place = places::take::<places::FieldPlaces>(None, || 0, false);
    let place_node = place.as_ref().map(|(p, _)| p.node());
    text_input::addon_child(true, cx.__host());

    let effective_disabled = computed(move || props.disabled.get() || props.loading.get());

    // 4. Delegate press/a11y behavior to shadcn_nsh::press::press_button().
    press::press_button()
        .has_popup(props.has_popup)
        .disabled(move || effective_disabled.get())
        .busy(props.loading)
        .on_press(move || cx.emit(AcmeButtonEvent::Press))
        .accessibility_label(props.accessibility_label)
        .pressed(props.pressed)
        .selected(props.current)
        .expanded(props.expanded)
        .hit_slop(props.hit_slop)
        .style_with(move |s| {
            let s = s
                .text_color(color::foreground())
                .flex_row()
                .flex_shrink_0()
                .items_center()
                .justify_center()
                .rounded(px(number::radius_lg()))
                .border_1()
                .border_color(AdaptiveColor::TRANSPARENT)
                .text_size(px(number::text_sm()))
                .line_height(LineHeight::Points(px(number::leading_sm())))
                .font_weight(FontWeight::MEDIUM)
                .whitespace_nowrap()
                .outline_none();
            let s = props.variant.get().style(s);
            let s = apply_button_size(props.size.get(), in_button_group, s);
            let s = apply_icon_padding(
                props.size.get(),
                has_icon_start.get() > 0,
                has_icon_end.get() > 0,
                s,
            );
            let s = if props.invalid.get() {
                s.border_color(color::destructive())
                    .ring(px(3.0))
                    .ring_color(color::destructive().opacity(0.2))
            } else {
                s
            };
            if let Some(j) = joined_part {
                apply_joined_corners(j, s)
            } else {
                s
            }
        })
        .hover(|s| s.style_with(move |s| props.variant.get().hover_style(s)))
        .active(|s| {
            s.style_with(move |s| {
                if !props.has_popup.get() && !props.loading.get() {
                    s.translate_y(px(1.0))
                } else {
                    s
                }
            })
        })
        .focus_visible(|s| s.style_with(style::focus_ring))
        .disabled_style(|s| s.pointer_events(PointerEvents::None).opacity(0.5))
        .child(when(
            move || props.loading.get(),
            move || {
                ui::spinner()
                    .size(IconSize::Sm)
                    .tone(move || props.variant.get().icon_tone())
            },
        ))
        .children_each(props.children, move |child, _| -> AnyElement {
            if child.is_text() {
                text("").flex_shrink(1.0).min_w_0().child(child).into_element()
            } else {
                child.into_element()
            }
        })
        .when_some(place_node, |e, n| e.element_ref(&n))
        .when_some(place, |e, p| e.style_with(move |s| places::style(&p, s)))
}

fn apply_button_size(size: ButtonSize, in_group: bool, s: StyleRefinement) -> StyleRefinement {
    let compact_radius = if in_group {
        number::radius_lg()
    } else {
        number::radius_md()
    };
    match size {
        ButtonSize::Default => s.h_8().gap_2().px_3(),
        ButtonSize::Xs => s
            .h_6()
            .gap_1()
            .rounded(px(compact_radius))
            .px_2()
            .text_size(px(number::text_xs()))
            .line_height(LineHeight::Points(px(number::leading_xs()))),
        ButtonSize::Sm => s
            .h_7()
            .gap_1()
            .rounded(px(compact_radius))
            .px_2()
            .text_size(px(number::text_2sm()))
            .line_height(LineHeight::Points(px(number::leading_2sm()))),
        ButtonSize::Lg => s.h_9().gap_2().px_3(),
        ButtonSize::Icon => s.size_8(),
        ButtonSize::IconXs => s.size_6().rounded(px(compact_radius)),
        ButtonSize::IconSm => s.size_7().rounded(px(compact_radius)),
        ButtonSize::IconLg => s.size_9(),
    }
}

fn apply_icon_padding(
    size: ButtonSize,
    start: bool,
    end: bool,
    mut s: StyleRefinement,
) -> StyleRefinement {
    match size {
        ButtonSize::Default | ButtonSize::Lg => {
            if start {
                s = s.pl_2();
            }
            if end {
                s = s.pr_2();
            }
        }
        ButtonSize::Xs | ButtonSize::Sm => {
            if start {
                s = s.pl_1();
            }
            if end {
                s = s.pr_1();
            }
        }
        _ => {}
    }
    s
}

fn apply_joined_corners(j: joined::Part, mut s: StyleRefinement) -> StyleRefinement {
    if j.vertical() {
        if !j.last() {
            s = s.rounded_b(px(0.0));
        }
        if !j.first() {
            s = s.rounded_t(px(0.0)).border_t(px(0.0));
        }
    } else {
        if !j.last() {
            s = s.rounded_r(px(0.0));
        }
        if !j.first() {
            s = s.rounded_l(px(0.0)).border_l(px(0.0));
        }
    }
    s
}
```

### Mixing `AcmeButton` with Stock Controls

```rust
shadcn_nsh::ui::button_group()
    .child(
        acme_button()
            .test_id("deploy-linux-box")
            .variant(AcmeButtonVariant::Brand)
            .loading(move || deploying.get())
            .child(shadcn_nsh::ui::icon().name(shadcn_nsh::ui::IconName::Upload01))
            .child("Deploy to linux-box")
            .on_press(move || start_deploy()),
    )
    .child(
        shadcn_nsh::ui::button()
            .test_id("deploy-options")
            .variant(shadcn_nsh::ui::ButtonVariant::Outline)
            .size(ButtonSize::Icon)
            .child(shadcn_nsh::ui::icon().name(shadcn_nsh::ui::IconName::ArrowDown01)),
    )
```

### Exposing Ejected Controls to TSX

- If you only need a loading spinner or preset props, prefer an **L2 TSX
  wrapper** composing stock `<Button>` and `<Spinner>` without writing Rust.
- If you do eject in Rust and need TSX access, register the control in an
  application-owned module namespace so it never collides with `shadcn/native`
  or `agentui/native`:

```rust
#[native_module("acme/ui")]
pub fn register_acme_ui(registry: &mut Registry) {
    registry.register::<AcmeButton>();
}
```

---

## Template 2: Ejecting the `Card` Compound Family (`src/ui/acme_card.rs`)

### Public Foundation Contexts vs Private Family Contexts

Compound controls like `Card` combine two kinds of context:

| Context | Visibility | Ejection rule |
| --- | --- | --- |
| `slot::provide("card")` / `slot::provide("card-content")` | Public foundation (`shadcn_nsh::slot`) | **Reuse `shadcn_nsh::slot`** so nested stock controls see `slot::inside("card")`. |
| `container::provide("card-header")` | Public foundation (`shadcn_nsh::container`) | **Reuse `shadcn_nsh::container`**. |
| `ink::provide_fixed(IconTone::Muted)` | Public foundation (`shadcn_nsh::ink`) | **Reuse `shadcn_nsh::ink`** so stock `Icon` inside `AcmeCardDescription` inherits muted tone. |
| `CardVars`, `CardParts`, `CardCardGroup`, `CardHeaderParts` | Private to `ui::card` | Coordinate `card_spacing`, `CardSize`, `CardFooter` bottom padding, and `CardHeader` grid tracks. |

Because those four structs are private to `ui::card`, ejecting only the root
`Card` while keeping stock `CardHeader` / `CardFooter` children disconnects
spacing and footer bottom-padding coordination. When changing `Card`'s surface
variants or density ladder, **eject the entire 7-part family together** while
reusing `shadcn_nsh::{theme, slot, container, ink}` inside every part.

```rust
//! Ejected from: shadcn-nsh@0.1.43 (ui/card.rs, source-sha256: f216ce69be822536ff0b4279c4c96796c6a6d0b75c55f909ec1325d39d972bcd)
//! Local modifications for acme (~/code/app):
//! - Added `AcmeCardVariant::{Outlined, Elevated, Subtle}` using `theme::shadow::RAISED`
//! - Added `AcmeCardSize::Compact` (8pt spacing) alongside `Default` (16pt) and `Sm` (12pt)

use nsh_core::{LineHeight, prelude::*};

use shadcn_nsh::{
    container, ink, slot,
    theme::{color, number, shadow},
    ui::IconTone,
};

#[derive(Clone, Copy)]
struct AcmeCardVars {
    spacing: Memo<f32>,
    size: Prop<AcmeCardSize>,
}

#[derive(Clone, Copy)]
struct AcmeCardParts {
    footer_count: Signal<u32>,
}

#[derive(Clone, Copy)]
struct AcmeCardHeaderParts {
    action_count: Signal<u32>,
    description_count: Signal<u32>,
}

/// Surface variants for [`AcmeCard`].
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, PropEnum)]
pub enum AcmeCardVariant {
    /// Standard hairline-ringed card surface.
    #[default]
    Outlined,
    /// Raised card using `theme::shadow::RAISED` across light and dark modes.
    Elevated,
    /// Subtle muted panel for secondary host metrics (for example `linux-box`).
    Subtle,
}

/// Density steps for [`AcmeCard`].
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, PropEnum)]
pub enum AcmeCardSize {
    /// Standard 16pt spacing.
    #[default]
    Default,
    /// Small 12pt spacing.
    Sm,
    /// Compact 8pt spacing for dense dashboards.
    Compact,
}

/// Props for [`AcmeCard`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct AcmeCardProps {
    /// Surface variant (default `"outlined"`).
    #[prop(default)]
    pub variant: Prop<AcmeCardVariant>,
    /// Spacing density (default `"default"`).
    #[prop(default)]
    pub size: Prop<AcmeCardSize>,
    /// Card parts (`AcmeCardHeader`, `AcmeCardContent`, `AcmeCardFooter`).
    pub children: Prop<Children>,
}

/// Locally ejected root card sharing the stock `"card"` slot mark.
#[component]
pub fn AcmeCard(props: AcmeCardProps) -> impl IntoElement {
    slot::provide("card");

    let spacing = computed(move || match props.size.get() {
        AcmeCardSize::Default => 16.0,
        AcmeCardSize::Sm => 12.0,
        AcmeCardSize::Compact => 8.0,
    });
    provide_context(AcmeCardVars {
        spacing,
        size: props.size,
    });
    let footer_count = signal(0u32);
    provide_context(AcmeCardParts { footer_count });

    view()
        .gap(move || px(spacing.get()))
        .overflow_hidden()
        .py(move || px(spacing.get()))
        .style_with(move |s| {
            let s = s
                .rounded(px(number::radius_xl()))
                .text_size(px(number::text_sm()))
                .line_height(LineHeight::Points(px(number::leading_sm())))
                .text_color(color::card_foreground());
            let s = match props.variant.get() {
                AcmeCardVariant::Outlined => s
                    .bg(color::card())
                    .ring(px(1.0))
                    .ring_color(color::foreground().opacity(0.1)),
                AcmeCardVariant::Elevated => {
                    s.bg(color::card()).shadow(shadow::RAISED.layers())
                }
                AcmeCardVariant::Subtle => s
                    .bg(color::muted().opacity(0.45))
                    .border_1()
                    .border_color(color::border()),
            };
            if footer_count.get() > 0 { s.pb_0() } else { s }
        })
        .child(props.children)
}

/// Props for [`AcmeCardHeader`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct AcmeCardHeaderProps {
    /// Optional utility classes (supports `"border-b"` divider padding).
    pub class: Prop<Option<SharedString>>,
    /// Title, description, and optional action slot.
    pub children: Prop<Children>,
}

/// Header grid for [`AcmeCard`].
#[component]
pub fn AcmeCardHeader(props: AcmeCardHeaderProps) -> impl IntoElement {
    let action_count = signal(0u32);
    let description_count = signal(0u32);
    provide_context(AcmeCardHeaderParts {
        action_count,
        description_count,
    });
    let header_width = container::provide("card-header");
    let vars = use_context::<AcmeCardVars>();

    view()
        .on_layout(move |b: &Bounds<Points>| header_width.set(b.size.width.0))
        .grid()
        .items_start()
        .gap_1()
        .px(move || px(vars.map_or(16.0, |v| v.spacing.get())))
        .pb(move || {
            let has_divider = props
                .class
                .get()
                .is_some_and(|c| c.split_whitespace().any(|t| t == "border-b"));
            px(if has_divider {
                vars.map_or(16.0, |v| v.spacing.get())
            } else {
                0.0
            })
        })
        .app_class(move || {
            Some(SharedString::from(format!(
                "auto-rows-min {}",
                props.class.get().as_deref().unwrap_or_default()
            )))
        })
        .style_with(move |s| {
            let s = s
                .text_color(color::foreground())
                .rounded_t(px(number::radius_xl()));
            let s = if action_count.get() > 0 {
                s.grid_template_columns("1fr auto")
            } else {
                s
            };
            if description_count.get() > 0 {
                s.grid_template_rows("auto auto")
            } else {
                s
            }
        })
        .child(props.children)
}

/// Props for [`AcmeCardTitle`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct AcmeCardTitleProps {
    /// Title text or inline elements.
    pub children: Prop<Children>,
}

/// Title part inside [`AcmeCardHeader`].
#[component]
pub fn AcmeCardTitle(props: AcmeCardTitleProps) -> impl IntoElement {
    let vars = use_context::<AcmeCardVars>();
    view()
        .style_with(move |s| {
            let compact = vars.is_some_and(|v| v.size.get() != AcmeCardSize::Default);
            if compact {
                s.text_size(px(number::text_sm()))
                    .line_height(LineHeight::Points(px(number::leading_sm())))
                    .font_weight(FontWeight::MEDIUM)
            } else {
                s.text_size(px(number::text_base()))
                    .line_height(LineHeight::Points(px(number::leading_base())))
                    .font_weight(FontWeight::MEDIUM)
            }
        })
        .children_each(props.children, move |child, _| -> AnyElement {
            if child.is_text() {
                text("").flex_shrink(1.0).min_w_0().child(child).into_element()
            } else {
                child.into_element()
            }
        })
}

/// Props for [`AcmeCardDescription`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct AcmeCardDescriptionProps {
    /// Muted description text or inline icons.
    pub children: Prop<Children>,
}

/// Description part inside [`AcmeCardHeader`]; shares `shadcn_nsh::ink` so stock
/// `Icon` children automatically inherit `IconTone::Muted`.
#[component]
pub fn AcmeCardDescription(props: AcmeCardDescriptionProps) -> impl IntoElement {
    if let Some(h) = use_context::<AcmeCardHeaderParts>() {
        h.description_count.update(|n| *n += 1);
        cleanup(move || {
            if let Some(n) = h.description_count.try_get() {
                h.description_count.try_set(n.saturating_sub(1));
            }
        });
    }
    ink::provide_fixed(IconTone::Muted);
    view()
        .style_with(move |s| {
            s.text_size(px(number::text_sm()))
                .line_height(LineHeight::Points(px(number::leading_sm())))
                .text_color(color::muted_foreground())
        })
        .children_each(props.children, move |child, _| -> AnyElement {
            if child.is_text() {
                text("").flex_shrink(1.0).min_w_0().child(child).into_element()
            } else {
                child.into_element()
            }
        })
}

/// Props for [`AcmeCardAction`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct AcmeCardActionProps {
    /// Trailing header action (for example a badge or icon button).
    pub children: Prop<Children>,
}

/// Trailing header action aligned to column 2 of [`AcmeCardHeader`].
#[component]
pub fn AcmeCardAction(props: AcmeCardActionProps) -> impl IntoElement {
    if let Some(h) = use_context::<AcmeCardHeaderParts>() {
        h.action_count.update(|n| *n += 1);
        cleanup(move || {
            if let Some(n) = h.action_count.try_get() {
                h.action_count.try_set(n.saturating_sub(1));
            }
        });
    }
    view()
        .col_start(2)
        .row_span(2)
        .row_start(1)
        .self_start()
        .app_class(Some(SharedString::from("justify-self-end")))
        .child(props.children)
}

/// Props for [`AcmeCardContent`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct AcmeCardContentProps {
    /// Body content.
    pub children: Prop<Children>,
}

/// Body container inside [`AcmeCard`] sharing the stock `"card-content"` slot mark.
#[component]
pub fn AcmeCardContent(props: AcmeCardContentProps) -> impl IntoElement {
    slot::provide("card-content");
    let vars = use_context::<AcmeCardVars>();
    view()
        .px(move || px(vars.map_or(16.0, |v| v.spacing.get())))
        .style_with(move |s| s.text_color(color::foreground()))
        .child(props.children)
}

/// Props for [`AcmeCardFooter`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct AcmeCardFooterProps {
    /// Footer actions or metadata.
    pub children: Prop<Children>,
}

/// Footer band inside [`AcmeCard`]; signals [`AcmeCard`] to drop redundant bottom padding.
#[component]
pub fn AcmeCardFooter(props: AcmeCardFooterProps) -> impl IntoElement {
    if let Some(p) = use_context::<AcmeCardParts>() {
        p.footer_count.update(|n| *n += 1);
        cleanup(move || {
            if let Some(n) = p.footer_count.try_get() {
                p.footer_count.try_set(n.saturating_sub(1));
            }
        });
    }
    let vars = use_context::<AcmeCardVars>();
    view()
        .flex_row()
        .items_center()
        .border_t(px(1.0))
        .p(move || px(vars.map_or(16.0, |v| v.spacing.get())))
        .style_with(move |s| {
            s.rounded_b(px(number::radius_xl()))
                .border_color(color::border())
                .bg(color::muted().opacity(0.5))
        })
        .child(props.children)
}
```

### Composing `AcmeCard` with `AcmeButton` and Stock Controls

```rust
acme_card()
    .test_id("acme-node-card")
    .variant(AcmeCardVariant::Elevated)
    .size(AcmeCardSize::Compact)
    .child(
        acme_card_header()
            .class(Some("border-b".into()))
            .child(acme_card_title().child("linux-box"))
            .child(
                acme_card_description()
                    .child(shadcn_nsh::ui::icon().name(shadcn_nsh::ui::IconName::Globe02))
                    .child("example.com · maintained by sam"),
            )
            .child(
                acme_card_action()
                    .child(shadcn_nsh::ui::badge().child("Online")),
            ),
    )
    .child(acme_card_content().child("Workspace: ~/code/app"))
    .child(
        acme_card_footer().child(
            acme_button()
                .test_id("acme-node-card:sync")
                .variant(AcmeButtonVariant::Brand)
                .size(ButtonSize::Sm)
                .child("Sync now"),
        ),
    )
```

---

## Verification and Rollback Checklist

1. **Single dependency check**: run `cargo tree -d` and verify zero duplicate
   versions of `shadcn-nsh`, `nsh-core`, or `nsh-base`.
2. **Theme parity**: toggle light and dark appearances to verify no hardcoded
   colors remain in the ejected control.
3. **Context interop**: place the ejected control inside stock `ButtonGroup`,
   `Field`, or `Dialog` and confirm focus rings, icon tone inheritance, and
   spacing stay intact.
4. **Testability**: assign `<scope>:<part>` `testID`s and verify headless
   `nsh test` queries match.
5. **Lossless rollback**: if upstream `shadcn-nsh` later adds the feature you
   needed, delete `src/ui/acme_<control>.rs` and switch imports back to
   `shadcn_nsh::ui::<Control>` with zero theme or state migration.
