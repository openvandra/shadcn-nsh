#!/usr/bin/env node
/**
 * Zero-dependency single-control ejection scaffold CLI for `shadcn-nsh`.
 *
 * Copies a single control (or tightly coupled compound family) into an
 * application workspace while continuing to import `shadcn-nsh`'s shared
 * foundation modules (`theme`, `slot`, `ink`, `has`, `joined`, `places`,
 * `press`, `popup`, `container`, `form`, `label`, `text_input`, `scroll`,
 * `style`, `platform`) so Rust `TypeId` contexts and the single global
 * `nsh_base::theme()` stay unified across stock and ejected controls.
 *
 * Usage:
 *   node scripts/shadcn-eject.mjs list
 *   node scripts/shadcn-eject.mjs add button --out ~/code/app/src/ui --prefix Acme
 *   node scripts/shadcn-eject.mjs add card --out ~/code/app/src/ui --prefix Acme --crate shadcn --dry-run
 *   node scripts/shadcn-eject.mjs --help
 */

import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

const SHADCN_VERSION = "0.1.44";

// ---------------------------------------------------------------------------
// 1. Naming & validation helpers
// ---------------------------------------------------------------------------

function toSnakeCase(ident) {
  return ident
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1_$2")
    .toLowerCase();
}

function validatePrefix(prefix) {
  if (typeof prefix !== "string" || !/^[A-Z][A-Za-z0-9]*$/.test(prefix)) {
    throw new Error(
      `Invalid --prefix "${prefix}". Expected a PascalCase Rust identifier (for example "Acme").`,
    );
  }
  return prefix;
}

function validateCrateAlias(crateAlias) {
  if (typeof crateAlias !== "string" || !/^[a-z_][a-z0-9_]*$/.test(crateAlias)) {
    throw new Error(
      `Invalid --crate "${crateAlias}". Expected a Rust crate identifier (for example "shadcn_nsh" or "shadcn").`,
    );
  }
  return crateAlias;
}

function normalizeOptions(options = {}) {
  const prefix = validatePrefix(options.prefix ?? "Acme");
  const crateAlias = validateCrateAlias(options.crateAlias ?? options.crate ?? "shadcn_nsh");
  const prefixSnake = toSnakeCase(prefix);
  return { prefix, prefixSnake, crateAlias };
}

// ---------------------------------------------------------------------------
// 2. Ejectable control templates (aligned with src/ui/*.rs)
// ---------------------------------------------------------------------------

function renderButton({ prefix, prefixSnake, crateAlias }) {
  return `//! Ejected from: shadcn-nsh@${SHADCN_VERSION} (ui/button.rs, source-sha256: e1fe877c67d8ad2e063dea158c4ccb12b268222b36fff4921d761a9e1547d58a)
//! Local modifications for ${prefixSnake} (~/code/app):
//! - Added \`${prefix}ButtonVariant::Brand\` using \`theme::shadow::RAISED\`
//! - Added \`loading: Prop<bool>\` with automatic \`busy\`, \`disabled\`, and inline \`Spinner\`
//! - Reuses \`${crateAlias}\` foundation modules so \`TypeId\` contexts and \`nsh_base::theme()\` stay unified
//!
//! Register under an application-owned namespace (for example \`#[native_module("${prefixSnake}/ui")]\`)
//! if exposed to TSX; never register under \`shadcn/native\` or \`agentui/native\`.

use nsh_core::{LineHeight, element::StyleRefinement, prelude::*};

use ${crateAlias}::{
    has, ink, joined, places, press, slot, style,
    theme::{color, number, shadow},
    ui::{self, ButtonSize, IconTone},
};

/// Visual variants for [\`${prefix}Button\`].
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, PropEnum)]
pub enum ${prefix}ButtonVariant {
    /// Standard primary button.
    #[default]
    Default,
    /// Raised brand action using \`theme::shadow::RAISED\`.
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

impl ${prefix}ButtonVariant {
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
                .text_color(color::secondary_foreground())
                .expanded(|s| {
                    s.bg(color::secondary())
                        .text_color(color::secondary_foreground())
                }),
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

    fn disabled_style(self, s: StyleRefinement) -> StyleRefinement {
        match self {
            Self::Default | Self::Brand => s
                .bg(color::muted())
                .text_color(color::muted_foreground())
                .opacity(1.0),
            Self::Outline | Self::Secondary | Self::Ghost | Self::Destructive | Self::Link => s,
        }
    }

    fn focus_visible_style(self, s: StyleRefinement) -> StyleRefinement {
        match self {
            Self::Default
            | Self::Brand
            | Self::Outline
            | Self::Secondary
            | Self::Ghost
            | Self::Link => s,
            Self::Destructive => s
                .border_color(color::destructive().opacity(0.4))
                .ring_color(color::destructive().opacity(0.2))
                .dark(|s| s.ring_color(color::destructive().opacity(0.4))),
        }
    }
}

/// Props for [\`${prefix}Button\`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct ${prefix}ButtonProps {
    /// Visual variant (default \`"default"\`).
    #[prop(default)]
    pub variant: Prop<${prefix}ButtonVariant>,
    /// Size step (default \`"default"\`).
    #[prop(default)]
    pub size: Prop<ButtonSize>,
    /// Disables presses, marks \`busy\`, and shows an inline stock \`Spinner\`.
    #[prop(default)]
    pub loading: Prop<bool>,
    /// Renders a destructive invalid border and ring (\`aria-invalid\`).
    #[prop(default)]
    pub invalid: Prop<bool>,
    /// Indicates this button opens a popup menu or dialog (\`aria-haspopup\`).
    #[prop(default)]
    pub has_popup: Prop<bool>,
    /// Disables pointer and keyboard activation.
    #[prop(default)]
    pub disabled: Prop<bool>,
    /// Explicit accessibility label for icon-only buttons (\`aria-label\`).
    pub accessibility_label: Prop<Option<SharedString>>,
    /// Toggle pressed state (\`aria-pressed\`).
    pub pressed: Prop<Option<bool>>,
    /// Marks the active item in a navigation or segmented group (\`aria-current\`).
    #[prop(default)]
    pub current: Prop<bool>,
    /// Expanded state for disclosure triggers (\`aria-expanded\`).
    pub expanded: Prop<Option<bool>>,
    /// Extra touch hit slop in points.
    #[prop(default)]
    pub hit_slop: Prop<f32>,
    /// Button label and icons.
    pub children: Prop<Children>,
}

/// Events emitted by [\`${prefix}Button\`].
#[derive(Debug, Clone, PartialEq, Event)]
pub enum ${prefix}ButtonEvent {
    /// Emitted when activated by pointer or keyboard.
    Press,
}

/// Locally ejected button that interoperates with stock \`ButtonGroup\`, \`Field\`, and \`Icon\`.
#[component]
pub fn ${prefix}Button(props: ${prefix}ButtonProps, cx: Scope<${prefix}ButtonEvent>) -> impl IntoElement {
    has::count("button", || true);
    let [has_icon_end, has_icon_start] =
        has::provide(["icon=inline-end", "icon=inline-start"]);
    slot::provide("button");
    let in_button_group = slot::inside("button-group");
    let has_button_foreground = slot::has_variant(slot::StyleVariant::ButtonForeground);
    let joined_part = joined::take();

    ink::provide(move || props.variant.get().icon_tone());
    ink::provide_size(16.0);

    let place = places::take::<places::FieldPlaces>(None, || 0, false);
    let place_node = place.as_ref().map(|(p, _)| p.node());

    let effective_disabled = computed(move || props.disabled.get() || props.loading.get());

    press::press_button()
        .has_popup(props.has_popup)
        .disabled(move || effective_disabled.get())
        .busy(props.loading)
        .on_press(move || cx.emit(${prefix}ButtonEvent::Press))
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
                    .dark(|s| {
                        s.border_color(color::destructive().opacity(0.5))
                            .ring_color(color::destructive().opacity(0.4))
                    })
            } else {
                s
            };
            let s = if let Some(j) = joined_part {
                apply_joined_corners(j, s)
            } else {
                s
            };
            if has_button_foreground {
                s.text_color(color::foreground())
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
        .focus_visible(|s| {
            s.style_with(move |s| {
                let s = style::focus_ring(s);
                props.variant.get().focus_visible_style(s)
            })
        })
        .disabled_style(|s| {
            s.pointer_events(PointerEvents::None)
                .opacity(0.5)
                .style_with(move |s| props.variant.get().disabled_style(s))
        })
        .child(when(move || props.loading.get(), ui::spinner))
        .children_each(props.children, move |child, _| -> AnyElement {
            if child.is_text() {
                text("")
                    .flex_shrink(1.0)
                    .min_w_0()
                    .child(child)
                    .into_element()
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
`;
}

function renderCard({ prefix, prefixSnake, crateAlias }) {
  return `//! Ejected from: shadcn-nsh@${SHADCN_VERSION} (ui/card.rs, source-sha256: f216ce69be822536ff0b4279c4c96796c6a6d0b75c55f909ec1325d39d972bcd)
//! Local modifications for ${prefixSnake} (~/code/app):
//! - Whole 7-part family ejected together so private spacing/header/footer contexts stay synchronized
//! - Added \`${prefix}CardVariant::{Outlined, Elevated, Subtle}\` using \`theme::shadow::RAISED\`
//! - Added \`${prefix}CardSize::Compact\` (8pt spacing) alongside \`Default\` (16pt) and \`Sm\` (12pt)
//! - Reuses \`${crateAlias}::{slot, container, ink, theme}\` for full stock interoperability

use nsh_core::{LineHeight, prelude::*};

use ${crateAlias}::{
    container, ink, slot,
    theme::{color, number, shadow},
    ui::IconTone,
};

#[derive(Clone, Copy)]
struct ${prefix}CardVars {
    spacing: Memo<f32>,
    size: Prop<${prefix}CardSize>,
}

#[derive(Clone, Copy)]
struct ${prefix}CardParts {
    footer_count: Signal<u32>,
}

#[derive(Clone, Copy)]
struct ${prefix}CardHeaderParts {
    action_count: Signal<u32>,
    description_count: Signal<u32>,
}

/// Surface variants for [\`${prefix}Card\`].
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, PropEnum)]
pub enum ${prefix}CardVariant {
    /// Standard hairline-ringed card surface.
    #[default]
    Outlined,
    /// Raised card using \`theme::shadow::RAISED\` across light and dark modes.
    Elevated,
    /// Subtle muted panel for secondary host metrics (for example \`linux-box\`).
    Subtle,
}

/// Density steps for [\`${prefix}Card\`].
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, PropEnum)]
pub enum ${prefix}CardSize {
    /// Standard 16pt spacing.
    #[default]
    Default,
    /// Small 12pt spacing.
    Sm,
    /// Compact 8pt spacing for dense dashboards.
    Compact,
}

/// Props for [\`${prefix}Card\`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct ${prefix}CardProps {
    /// Surface variant (default \`"outlined"\`).
    #[prop(default)]
    pub variant: Prop<${prefix}CardVariant>,
    /// Spacing density (default \`"default"\`).
    #[prop(default)]
    pub size: Prop<${prefix}CardSize>,
    /// Flush top edge when the first child is an image.
    #[prop(default)]
    pub first_image: Prop<bool>,
    /// Clips the last child to the card's bottom corners when it is an image.
    #[prop(default)]
    pub last_image: Prop<bool>,
    /// Card parts (header, content, footer).
    pub children: Prop<Children>,
}

/// Locally ejected root card sharing the stock \`"card"\` slot mark.
#[component]
pub fn ${prefix}Card(props: ${prefix}CardProps) -> impl IntoElement {
    slot::provide("card");

    let spacing = computed(move || match props.size.get() {
        ${prefix}CardSize::Default => 16.0,
        ${prefix}CardSize::Sm => 12.0,
        ${prefix}CardSize::Compact => 8.0,
    });
    provide_context(${prefix}CardVars {
        spacing,
        size: props.size,
    });
    let footer_count = signal(0u32);
    provide_context(${prefix}CardParts { footer_count });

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
                ${prefix}CardVariant::Outlined => s
                    .bg(color::card())
                    .ring(px(1.0))
                    .ring_color(color::foreground().opacity(0.1)),
                ${prefix}CardVariant::Elevated => {
                    s.bg(color::card()).shadow(shadow::RAISED.layers())
                }
                ${prefix}CardVariant::Subtle => s
                    .bg(color::muted().opacity(0.45))
                    .border_1()
                    .border_color(color::border()),
            };
            let s = if props.first_image.get() { s.pt_0() } else { s };
            if footer_count.get() > 0 { s.pb_0() } else { s }
        })
        .children_each(props.children, move |child, at| -> AnyElement {
            if child.is_text() {
                text("")
                    .flex_shrink(1.0)
                    .min_w_0()
                    .child(child)
                    .into_element()
            } else if at.index() + 1 == at.count() {
                when(
                    move || props.last_image.get(),
                    move || {
                        view()
                            .overflow_hidden()
                            .rounded_b(px(number::radius_xl()))
                            .child(child)
                    },
                )
                .otherwise(move || child)
                .into_element()
            } else {
                child.into_element()
            }
        })
}

/// Props for [\`${prefix}CardHeader\`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct ${prefix}CardHeaderProps {
    /// Optional utility classes (supports \`"border-b"\` divider padding).
    pub class: Prop<Option<SharedString>>,
    /// Title, description, and optional action slot.
    pub children: Prop<Children>,
}

/// Header grid for [\`${prefix}Card\`].
#[component]
pub fn ${prefix}CardHeader(props: ${prefix}CardHeaderProps) -> impl IntoElement {
    let action_count = signal(0u32);
    let description_count = signal(0u32);
    provide_context(${prefix}CardHeaderParts {
        action_count,
        description_count,
    });
    let header_width = container::provide("card-header");
    let vars = use_context::<${prefix}CardVars>();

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
        .children_each(props.children, move |child, _| -> AnyElement {
            if child.is_text() {
                text("")
                    .flex_shrink(1.0)
                    .min_w_0()
                    .child(child)
                    .into_element()
            } else {
                child.into_element()
            }
        })
}

/// Props for [\`${prefix}CardTitle\`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct ${prefix}CardTitleProps {
    /// Title text or inline elements.
    pub children: Prop<Children>,
}

/// Title part inside [\`${prefix}CardHeader\`].
#[component]
pub fn ${prefix}CardTitle(props: ${prefix}CardTitleProps) -> impl IntoElement {
    let vars = use_context::<${prefix}CardVars>();
    view()
        .style_with(move |s| {
            let compact = vars.is_some_and(|v| v.size.get() != ${prefix}CardSize::Default);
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
                text("")
                    .flex_shrink(1.0)
                    .min_w_0()
                    .child(child)
                    .into_element()
            } else {
                child.into_element()
            }
        })
}

/// Props for [\`${prefix}CardDescription\`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct ${prefix}CardDescriptionProps {
    /// Muted description text or inline icons.
    pub children: Prop<Children>,
}

/// Description part inside [\`${prefix}CardHeader\`]; shares \`${crateAlias}::ink\` so stock
/// \`Icon\` children automatically inherit \`IconTone::Muted\`.
#[component]
pub fn ${prefix}CardDescription(props: ${prefix}CardDescriptionProps) -> impl IntoElement {
    if let Some(h) = use_context::<${prefix}CardHeaderParts>() {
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
                text("")
                    .flex_shrink(1.0)
                    .min_w_0()
                    .child(child)
                    .into_element()
            } else {
                child.into_element()
            }
        })
}

/// Props for [\`${prefix}CardAction\`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct ${prefix}CardActionProps {
    /// Trailing header action (for example a badge or icon button).
    pub children: Prop<Children>,
}

/// Trailing header action aligned to column 2 of [\`${prefix}CardHeader\`].
#[component]
pub fn ${prefix}CardAction(props: ${prefix}CardActionProps) -> impl IntoElement {
    if let Some(h) = use_context::<${prefix}CardHeaderParts>() {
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
        .children_each(props.children, move |child, _| -> AnyElement {
            if child.is_text() {
                text("")
                    .flex_shrink(1.0)
                    .min_w_0()
                    .child(child)
                    .into_element()
            } else {
                child.into_element()
            }
        })
}

/// Props for [\`${prefix}CardContent\`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct ${prefix}CardContentProps {
    /// Body content.
    pub children: Prop<Children>,
}

/// Body container inside [\`${prefix}Card\`] sharing the stock \`"card-content"\` slot mark.
#[component]
pub fn ${prefix}CardContent(props: ${prefix}CardContentProps) -> impl IntoElement {
    slot::provide("card-content");
    let vars = use_context::<${prefix}CardVars>();
    view()
        .px(move || px(vars.map_or(16.0, |v| v.spacing.get())))
        .style_with(move |s| s.text_color(color::foreground()))
        .children_each(props.children, move |child, _| -> AnyElement {
            if child.is_text() {
                text("")
                    .flex_shrink(1.0)
                    .min_w_0()
                    .child(child)
                    .into_element()
            } else {
                child.into_element()
            }
        })
}

/// Props for [\`${prefix}CardFooter\`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct ${prefix}CardFooterProps {
    /// Footer actions or metadata.
    pub children: Prop<Children>,
}

/// Footer band inside [\`${prefix}Card\`]; signals [\`${prefix}Card\`] to drop redundant bottom padding.
#[component]
pub fn ${prefix}CardFooter(props: ${prefix}CardFooterProps) -> impl IntoElement {
    if let Some(p) = use_context::<${prefix}CardParts>() {
        p.footer_count.update(|n| *n += 1);
        cleanup(move || {
            if let Some(n) = p.footer_count.try_get() {
                p.footer_count.try_set(n.saturating_sub(1));
            }
        });
    }
    let vars = use_context::<${prefix}CardVars>();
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
        .children_each(props.children, move |child, _| -> AnyElement {
            if child.is_text() {
                text("")
                    .flex_shrink(1.0)
                    .min_w_0()
                    .child(child)
                    .into_element()
            } else {
                child.into_element()
            }
        })
}
`;
}

function renderBadge({ prefix, prefixSnake, crateAlias }) {
  return `//! Ejected from: shadcn-nsh@${SHADCN_VERSION} (ui/badge.rs, source-sha256: cfae91afd24bb3255fc926b91f6d0aea3a499ee9649f6ba53bd01c7e641b14ab)
//! Local modifications for ${prefixSnake} (~/code/app):
//! - Added \`${prefix}BadgeVariant::Brand\` backed by \`theme::color::primary()\`
//! - Preserves link (\`href\`), pressable (\`pressable\`), and static modes plus \`${crateAlias}::ink\`

use nsh_core::{LineHeight, element::StyleRefinement, prelude::*};

use ${crateAlias}::{
    has, ink, press,
    style::PartTestId,
    theme::{color, number},
    ui::IconTone,
};

/// Visual variants for [\`${prefix}Badge\`].
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, PropEnum)]
pub enum ${prefix}BadgeVariant {
    /// Standard primary badge.
    #[default]
    Default,
    /// Subtle brand-tinted badge for local status highlights.
    Brand,
    /// Secondary muted badge.
    Secondary,
    /// Destructive status badge.
    Destructive,
    /// Success status badge.
    Success,
    /// Warning status badge.
    Warning,
    /// Informational status badge.
    Info,
    /// Bordered outline badge.
    Outline,
    /// Transparent ghost badge.
    Ghost,
    /// Inline link-styled badge.
    Link,
}

impl ${prefix}BadgeVariant {
    fn icon_tone(self) -> IconTone {
        match self {
            Self::Default => IconTone::PrimaryForeground,
            Self::Brand | Self::Link => IconTone::Primary,
            Self::Secondary => IconTone::SecondaryForeground,
            Self::Destructive => IconTone::Destructive,
            Self::Success => IconTone::Success,
            Self::Warning => IconTone::Warning,
            Self::Info => IconTone::Info,
            Self::Outline | Self::Ghost => IconTone::Default,
        }
    }

    fn style(self, s: StyleRefinement) -> StyleRefinement {
        match self {
            Self::Default => s
                .bg(color::primary())
                .text_color(color::primary_foreground()),
            Self::Brand => s
                .bg(color::primary().opacity(0.12))
                .border_color(color::primary().opacity(0.25))
                .text_color(color::primary())
                .dark(|s| {
                    s.bg(color::primary().opacity(0.2))
                        .border_color(color::primary().opacity(0.35))
                }),
            Self::Secondary => s
                .bg(color::secondary())
                .text_color(color::secondary_foreground()),
            Self::Destructive => s
                .bg(color::destructive().opacity(0.1))
                .text_color(color::destructive())
                .dark(|s| s.bg(color::destructive().opacity(0.2))),
            Self::Success => s
                .bg(color::success().opacity(0.1))
                .text_color(color::success())
                .dark(|s| s.bg(color::success().opacity(0.2))),
            Self::Warning => s
                .bg(color::warning().opacity(0.1))
                .text_color(color::warning())
                .dark(|s| s.bg(color::warning().opacity(0.2))),
            Self::Info => s
                .bg(color::info().opacity(0.1))
                .text_color(color::info())
                .dark(|s| s.bg(color::info().opacity(0.2))),
            Self::Outline => s
                .border_color(color::border())
                .text_color(color::foreground()),
            Self::Ghost => s,
            Self::Link => s.text_color(color::primary()),
        }
    }

    fn focus_visible_style(self, s: StyleRefinement) -> StyleRefinement {
        match self {
            Self::Default
            | Self::Brand
            | Self::Secondary
            | Self::Outline
            | Self::Ghost
            | Self::Link => s,
            Self::Destructive => s
                .ring_color(color::destructive().opacity(0.2))
                .dark(|s| s.ring_color(color::destructive().opacity(0.4))),
            Self::Success => s
                .ring_color(color::success().opacity(0.2))
                .dark(|s| s.ring_color(color::success().opacity(0.4))),
            Self::Warning => s
                .ring_color(color::warning().opacity(0.2))
                .dark(|s| s.ring_color(color::warning().opacity(0.4))),
            Self::Info => s
                .ring_color(color::info().opacity(0.2))
                .dark(|s| s.ring_color(color::info().opacity(0.4))),
        }
    }

    fn hover_style(self, s: StyleRefinement) -> StyleRefinement {
        match self {
            Self::Brand => s.bg(color::primary().opacity(0.18)),
            Self::Ghost => s
                .bg(color::muted())
                .text_color(color::muted_foreground())
                .dark(|s| s.bg(color::muted().opacity(0.5))),
            Self::Link => s.underline(),
            _ => s,
        }
    }

    fn link_hover_style(self, s: StyleRefinement) -> StyleRefinement {
        match self {
            Self::Default => s.bg(color::primary().opacity(0.8)),
            Self::Brand => s.bg(color::primary().opacity(0.22)),
            Self::Secondary => s.bg(color::secondary().opacity(0.8)),
            Self::Destructive => s.bg(color::destructive().opacity(0.2)),
            Self::Success => s.bg(color::success().opacity(0.2)),
            Self::Warning => s.bg(color::warning().opacity(0.2)),
            Self::Info => s.bg(color::info().opacity(0.2)),
            Self::Outline => s.bg(color::muted()).text_color(color::muted_foreground()),
            Self::Ghost => s
                .bg(color::muted())
                .text_color(color::muted_foreground())
                .dark(|s| s.bg(color::muted().opacity(0.5))),
            Self::Link => s.underline(),
        }
    }
}

/// Props for [\`${prefix}Badge\`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct ${prefix}BadgeProps {
    /// Visual variant (default \`"default"\`).
    #[prop(default)]
    pub variant: Prop<${prefix}BadgeVariant>,
    /// Renders as a link when present.
    pub href: Prop<Option<SharedString>>,
    /// Test identifier forwarded to whichever branch renders.
    #[prop(rename = "testID")]
    pub test_id: Prop<Option<SharedString>>,
    /// Utility classes forwarded to whichever branch renders.
    pub class: Prop<Option<SharedString>>,
    /// Renders as an interactive button when true.
    #[prop(default)]
    pub pressable: Prop<bool>,
    /// Disables presses on link or pressable badges.
    #[prop(default)]
    pub disabled: Prop<bool>,
    /// Screen-reader label (\`aria-label\`).
    pub accessibility_label: Prop<Option<SharedString>>,
    /// Badge label and optional leading/trailing icons.
    pub children: Prop<Children>,
}

/// Events emitted by [\`${prefix}Badge\`].
#[derive(Debug, Clone, PartialEq, Event)]
pub enum ${prefix}BadgeEvent {
    /// Emitted when a link or pressable badge is activated.
    Press,
}

/// Locally ejected badge sharing \`${crateAlias}::ink\` (12pt icon size) and \`has\`.
#[component]
pub fn ${prefix}Badge(props: ${prefix}BadgeProps, cx: Scope<${prefix}BadgeEvent>) -> impl IntoElement {
    has::count("variant=ghost", move || {
        props.variant.get() == ${prefix}BadgeVariant::Ghost
    });
    ink::provide(move || props.variant.get().icon_tone());
    ink::provide_size(12.0);

    when(
        move || props.href.get().is_some(),
        move || {
            nsh_base::link()
                .href(move || props.href.get())
                .app_class(props.class)
                .part_test_id(props.test_id)
                .on_press(move || cx.emit(${prefix}BadgeEvent::Press))
                .accessibility_label(props.accessibility_label)
                .disabled(props.disabled)
                .flex_row()
                .h_5()
                .self_start()
                .flex_shrink_0()
                .items_center()
                .justify_center()
                .gap_1()
                .overflow_hidden()
                .rounded_full()
                .border_1()
                .border_color(AdaptiveColor::TRANSPARENT)
                .px_2()
                .font_weight(FontWeight::MEDIUM)
                .whitespace_nowrap()
                .style_with(move |s| {
                    let s = s
                        .text_size(px(number::text_xs()))
                        .line_height(LineHeight::Points(px(number::leading_xs())));
                    props.variant.get().style(s)
                })
                .hover(|s| s.style_with(move |s| props.variant.get().link_hover_style(s)))
                .focus_visible(|s| {
                    s.ring(px(3.0)).style_with(move |s| {
                        let s = s
                            .border_color(color::ring())
                            .ring_color(color::ring().opacity(0.5));
                        props.variant.get().focus_visible_style(s)
                    })
                })
                .children_each(props.children, render_badge_child)
        },
    )
    .otherwise(move || {
        when(props.pressable, move || {
            press::button()
                .app_class(props.class)
                .part_test_id(props.test_id)
                .disabled(props.disabled)
                .on_press(move || cx.emit(${prefix}BadgeEvent::Press))
                .accessibility_label(props.accessibility_label)
                .flex_row()
                .h_5()
                .self_start()
                .flex_shrink_0()
                .items_center()
                .justify_center()
                .gap_1()
                .overflow_hidden()
                .rounded_full()
                .border_1()
                .border_color(AdaptiveColor::TRANSPARENT)
                .px_2()
                .font_weight(FontWeight::MEDIUM)
                .whitespace_nowrap()
                .style_with(move |s| {
                    let s = s
                        .text_color(color::foreground())
                        .text_size(px(number::text_xs()))
                        .line_height(LineHeight::Points(px(number::leading_xs())));
                    props.variant.get().style(s)
                })
                .hover(|s| s.style_with(move |s| props.variant.get().hover_style(s)))
                .focus_visible(|s| {
                    s.ring(px(3.0)).style_with(move |s| {
                        let s = s
                            .border_color(color::ring())
                            .ring_color(color::ring().opacity(0.5));
                        props.variant.get().focus_visible_style(s)
                    })
                })
                .children_each(props.children, render_badge_child)
        })
        .otherwise(move || {
            view()
                .app_class(props.class)
                .part_test_id(props.test_id)
                .flex_row()
                .h_5()
                .self_start()
                .flex_shrink_0()
                .items_center()
                .justify_center()
                .gap_1()
                .overflow_hidden()
                .rounded_full()
                .border_1()
                .border_color(AdaptiveColor::TRANSPARENT)
                .px_2()
                .font_weight(FontWeight::MEDIUM)
                .whitespace_nowrap()
                .style_with(move |s| {
                    let s = s
                        .text_color(color::foreground())
                        .text_size(px(number::text_xs()))
                        .line_height(LineHeight::Points(px(number::leading_xs())));
                    props.variant.get().style(s)
                })
                .hover(|s| s.style_with(move |s| props.variant.get().hover_style(s)))
                .focus_visible(|s| {
                    s.ring(px(3.0)).style_with(move |s| {
                        let s = s
                            .border_color(color::ring())
                            .ring_color(color::ring().opacity(0.5));
                        props.variant.get().focus_visible_style(s)
                    })
                })
                .children_each(props.children, render_badge_child)
        })
    })
}

fn render_badge_child(child: nsh_core::element::Child, at: Position) -> AnyElement {
    if child.is_text() {
        text("")
            .flex_shrink(1.0)
            .min_w_0()
            .child(child)
            .into_element()
    } else if at.index() == 0 {
        view().ml(px(-4.0)).child(child).into_element()
    } else if at.index() + 1 == at.count() {
        view().mr(px(-4.0)).child(child).into_element()
    } else {
        child.into_element()
    }
}
`;
}

function renderInput({ prefix, prefixSnake, crateAlias }) {
  return `//! Ejected from: shadcn-nsh@${SHADCN_VERSION} (ui/input.rs, source-sha256: 60059f65f8c7ff1672424c37f083aee09ad27fe8c570c148ceda4c8bbf31def6)
//! Local modifications for ${prefixSnake} (~/code/app):
//! - Added \`${prefix}InputSize::Lg\` alongside \`Default\` and \`Sm\`
//! - Preserves \`TextInputMethods\`, \`FieldGroup\`, \`Label\` association, \`Form\` submit, and \`joined\` corners

use nsh_core::{LineHeight, element::Idiom, prelude::*};

use ${crateAlias}::{
    form, joined, label, places,
    platform::idiom,
    text_input::{self, TextInputMethods},
    theme::{color, number},
};

/// Size steps for [\`${prefix}Input\`].
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, PropEnum)]
pub enum ${prefix}InputSize {
    /// Standard control height.
    #[default]
    Default,
    /// Compact small height.
    Sm,
    /// Large height for prominent forms.
    Lg,
}

/// Props for [\`${prefix}Input\`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct ${prefix}InputProps {
    /// Control size step (default \`"default"\`).
    #[prop(default)]
    pub size: Prop<${prefix}InputSize>,
    /// Controlled text value (uncontrolled via \`default_value\` when \`None\`).
    pub value: Prop<Option<SharedString>>,
    /// Disables editing and pointer interaction.
    #[prop(default)]
    pub disabled: Prop<bool>,
    /// Screen-reader label (\`aria-label\`).
    pub accessibility_label: Prop<Option<SharedString>>,
    /// Placeholder text shown while empty.
    pub placeholder: Prop<Option<SharedString>>,
    /// Input type (\`"password"\`, \`"email"\`, \`"tel"\`, \`"url"\`, \`"number"\`).
    pub r#type: Prop<Option<SharedString>>,
    /// Renders destructive invalid border and ring (\`aria-invalid\`).
    #[prop(default)]
    pub invalid: Prop<bool>,
    /// Prevents edits while keeping the text selectable.
    #[prop(default)]
    pub read_only: Prop<bool>,
    /// Soft-keyboard hint (\`"numeric"\`, \`"decimal"\`, \`"email"\`, \`"tel"\`, \`"url"\`).
    pub input_mode: Prop<Option<SharedString>>,
    /// Return key label (\`"done"\`, \`"go"\`, \`"next"\`, \`"search"\`, \`"send"\`).
    pub enter_key_hint: Prop<Option<SharedString>>,
    /// Auto-capitalization mode (\`"none"\`, \`"sentences"\`, \`"words"\`, \`"characters"\`).
    pub auto_capitalize: Prop<Option<SharedString>>,
    /// Spell-check toggle (\`"off"\` disables autocorrect).
    pub auto_correct: Prop<Option<SharedString>>,
    /// Initial uncontrolled text value.
    #[prop(default)]
    pub default_value: Prop<SharedString>,
    /// Element id associated with a stock \`Label\` / \`FieldLabel\` via \`html_for\`.
    pub id: Prop<Option<SharedString>>,
}

/// Events emitted by [\`${prefix}Input\`].
#[derive(Debug, Clone, PartialEq, Event)]
pub enum ${prefix}InputEvent {
    /// Emitted whenever the text value changes.
    #[args(value)]
    ValueChange(SharedString),
    /// Emitted when Return is pressed in the field.
    #[args(value)]
    Submit(SharedString),
    /// Emitted when the field gains keyboard focus.
    Focus,
    /// Emitted when the field loses keyboard focus.
    Blur,
}

/// Locally ejected text input that interoperates with stock \`Field\`, \`Label\`, \`InputGroup\`, and \`ButtonGroup\`.
#[component(methods = TextInputMethods)]
pub fn ${prefix}Input(props: ${prefix}InputProps, cx: Scope<${prefix}InputEvent>) -> impl IntoElement {
    let joined_part = joined::take();
    let value_own = signal(untracked(|| props.default_value.get()));
    let current_form = form::current();
    let control = element_ref();
    let focused = signal(false);

    cx.methods(TextInputMethods::new(control, focused, move || {
        value_own.set(Default::default());
    }));
    text_input::join_group(
        control,
        false,
        move || props.disabled.get(),
        move || props.invalid.get(),
    );
    let labelled = label::control(
        move || props.id.get(),
        move || props.disabled.get(),
        move || {
            control.focus();
        },
    );
    let place = places::take::<places::FieldPlaces>(Some(control), || 0, false);

    nsh_core::element::input()
        .element_ref(&control)
        .value(move || {
            props
                .value
                .get()
                .unwrap_or_else(|| value_own.get())
                .to_string()
        })
        .on_change(move |v: &str| {
            value_own.set(SharedString::from(v.to_owned()));
            cx.emit(${prefix}InputEvent::ValueChange(SharedString::from(
                v.to_owned(),
            )))
        })
        .disabled(props.disabled)
        .optional_label(move || props.accessibility_label.get().or_else(|| labelled.get()))
        .placeholder(move || props.placeholder.get().unwrap_or_default().to_string())
        .masked(move || props.r#type.get().as_deref() == Some("password"))
        .keyboard_type(move || {
            text_input::keyboard(
                props.r#type.get().as_deref(),
                props.input_mode.get().as_deref(),
            )
        })
        .readonly(props.read_only)
        .return_key_type(move || text_input::return_key(props.enter_key_hint.get().as_deref()))
        .auto_capitalize(move || text_input::capitalize(props.auto_capitalize.get().as_deref()))
        .auto_correct(move || props.auto_correct.get().as_deref() != Some("off"))
        .on_submit(move |v: &str| {
            form::submit(current_form);
            cx.emit(${prefix}InputEvent::Submit(SharedString::from(v.to_owned())))
        })
        .on_focus(move || {
            focused.set(true);
            cx.emit(${prefix}InputEvent::Focus)
        })
        .on_blur(move || {
            focused.set(false);
            cx.emit(${prefix}InputEvent::Blur)
        })
        .style_with(|s| s.placeholder_color(color::muted_foreground()))
        .style_with(move |s| {
            let is_phone = matches!(idiom(), Idiom::Phone);
            let s = s
                .h_8()
                .w_full()
                .min_w_0()
                .rounded(px(number::radius_lg()))
                .border_1()
                .border_color(color::field())
                .bg(AdaptiveColor::TRANSPARENT)
                .px_3()
                .py_1()
                .text_size(px(number::text_base()))
                .line_height(LineHeight::Points(px(number::leading_base())))
                .outline_none();
            let s = if !is_phone {
                s.text_size(px(number::text_sm()))
                    .line_height(LineHeight::Points(px(number::leading_sm())))
            } else {
                s
            };
            let s = match props.size.get() {
                ${prefix}InputSize::Default => s,
                ${prefix}InputSize::Sm => {
                    let s = s.h_7().rounded(px(number::radius_md())).px_2();
                    if is_phone {
                        s.h_9()
                    } else {
                        s.text_size(px(number::text_2sm()))
                            .line_height(LineHeight::Points(px(number::leading_2sm())))
                    }
                }
                ${prefix}InputSize::Lg => s
                    .h_10()
                    .px_3()
                    .text_size(px(number::text_base()))
                    .line_height(LineHeight::Points(px(number::leading_base()))),
            };
            let s = if props.invalid.get() {
                s.border_color(color::destructive())
                    .ring(px(3.0))
                    .ring_color(color::destructive().opacity(0.2))
                    .dark(|s| {
                        s.border_color(color::destructive().opacity(0.5))
                            .ring_color(color::destructive().opacity(0.4))
                    })
            } else {
                s
            };
            let s = if let Some(j) = joined_part {
                let s = if j.vertical() {
                    let s = if !j.last() { s.rounded_b(px(0.0)) } else { s };
                    if !j.first() {
                        s.rounded_t(px(0.0)).border_t(px(0.0))
                    } else {
                        s
                    }
                } else {
                    let s = if !j.last() { s.rounded_r(px(0.0)) } else { s };
                    if !j.first() {
                        s.rounded_l(px(0.0)).border_l(px(0.0))
                    } else {
                        s
                    }
                };
                s.flex_1()
            } else {
                s
            };
            s
        })
        .focus_visible(|s| {
            s.ring(px(3.0)).style_with(move |s| {
                s.border_color(color::ring())
                    .ring_color(color::ring().opacity(0.5))
            })
        })
        .disabled_style(|s| {
            s.pointer_events(PointerEvents::None)
                .opacity(0.5)
                .style_with(move |s| {
                    s.bg(color::input().opacity(0.5))
                        .dark(|s| s.bg(color::input().opacity(0.8)))
                })
        })
        .when_some(place, |e, p| e.style_with(move |s| places::style(&p, s)))
}
`;
}

function renderDialog({ prefix, prefixSnake, crateAlias }) {
  return `//! Ejected from: shadcn-nsh@${SHADCN_VERSION} (ui/dialog.rs, source-sha256: fbe6f087f18547e052245ccecad6c08dbe53ce2fbb15e8b647c592cf51561d16)
//! Local modifications for ${prefixSnake} (~/code/app):
//! - Whole 7-part family ejected together so private footer/header/close-button state stays coordinated
//! - Reuses \`${crateAlias}::{popup, scroll, platform, style, slot, ink, theme, ui}\` so modal focus,
//!   Escape dismissal, phone bottom-sheet layout, and backdrop naming remain intact

use nsh_core::{LineHeight, element::Idiom, prelude::*};

use ${crateAlias}::{
    ink,
    platform::idiom,
    popup::{self, ModalLook, ModalPlace, Naming, Popup, PopupParts},
    scroll::scroll,
    slot,
    style::{PartTestId, pb_safe_or, safe_top_plus},
    theme::{color, number, shadow},
    ui::{self, ButtonSize, ButtonVariant, IconName, IconTone, glyph_stroked},
};

#[derive(Clone, Copy)]
struct ${prefix}DialogParts {
    dialog_footer: Signal<u32>,
}

#[derive(Clone, Copy)]
struct ${prefix}DialogState {
    show_close_button: Prop<bool>,
    size: Prop<${prefix}DialogSize>,
}

/// Size steps for [\`${prefix}Dialog\`].
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, PropEnum)]
pub enum ${prefix}DialogSize {
    /// Compact centered dialog (or phone bottom sheet when \`sheet = true\`).
    #[default]
    Default,
    /// Wide 768pt desktop modal (fullscreen on phone).
    Wide,
    /// Full-bleed modal inset by 32pt on desktop (fullscreen on phone).
    Full,
}

/// Props for [\`${prefix}DialogClose\`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct ${prefix}DialogCloseProps {
    /// Optional custom render element that closes the dialog on press.
    pub render: Prop<Option<Slot>>,
    /// Close button content when \`render\` is omitted.
    pub children: Prop<Children>,
}

/// Closes the enclosing [\`${prefix}Dialog\`] when pressed.
#[component]
pub fn ${prefix}DialogClose(props: ${prefix}DialogCloseProps) -> impl IntoElement {
    popup::close(Popup::current(), props.render, props.children)
}

/// Props for [\`${prefix}Dialog\`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct ${prefix}DialogProps {
    /// Shows the pinned top-right close button (default \`true\`).
    #[prop(default = true)]
    pub show_close_button: Prop<bool>,
    /// Accessibility label for the pinned close button (default \`"Close"\`).
    #[prop(default = "Close".into())]
    pub close_label: Prop<SharedString>,
    /// Size preset (default \`"default"\`).
    #[prop(default)]
    pub size: Prop<${prefix}DialogSize>,
    /// Presents as a bottom sheet on phones for \`Default\` size (default \`true\`).
    #[prop(default = true)]
    pub sheet: Prop<bool>,
    /// Test identifier on the dialog popup (\`<id>:backdrop\` is derived for the backdrop).
    #[prop(rename = "testID")]
    pub test_id: Prop<Option<SharedString>>,
    /// Optional utility classes split between outer chrome and inner scroll spacing.
    pub class: Prop<Option<SharedString>>,
    /// Optional trigger element that opens the dialog.
    pub trigger: Prop<Option<Slot>>,
    /// Controlled open state (\`default_open\` used when \`None\`).
    pub open: Prop<Option<bool>>,
    /// Initial uncontrolled open state.
    #[prop(default)]
    pub default_open: Prop<bool>,
    /// Dialog parts rendered lazily while open.
    #[prop(lazy)]
    pub children: Prop<Children>,
}

/// Events emitted by [\`${prefix}Dialog\`].
#[derive(Debug, Clone, PartialEq, Event)]
pub enum ${prefix}DialogEvent {
    /// Emitted after the dialog opens and mounts its content.
    Open,
    /// Emitted when the dialog opens or closes.
    #[args(open)]
    OpenChange(bool),
}

fn dialog_class(class: Option<SharedString>, inside: bool) -> Option<SharedString> {
    let tokens = class
        .as_deref()?
        .split_whitespace()
        .filter(|token| {
            let name = token
                .rsplit(':')
                .next()
                .unwrap_or_default()
                .trim_start_matches('!');
            matches!(
                name.split('-').next(),
                Some("p" | "pt" | "pb" | "pl" | "pr" | "ps" | "pe" | "px" | "py" | "gap")
            ) == inside
        })
        .collect::<Vec<_>>();
    (!tokens.is_empty()).then(|| tokens.join(" ").into())
}

/// Locally ejected modal dialog backed by \`${crateAlias}::popup::modal\`.
#[component]
pub fn ${prefix}Dialog(props: ${prefix}DialogProps, cx: Scope<${prefix}DialogEvent>) -> impl IntoElement {
    let dlg = Popup::held(
        move || props.open.get(),
        untracked(|| props.default_open.get()),
        move |open| cx.emit(${prefix}DialogEvent::OpenChange(open)),
        false,
    );
    let has_dialog_footer = signal(0u32);
    provide_context(${prefix}DialogParts {
        dialog_footer: has_dialog_footer,
    });
    provide_context(${prefix}DialogState {
        show_close_button: props.show_close_button,
        size: props.size,
    });

    view()
        .child(popup::held_trigger(dlg, props.trigger, false))
        .child(popup::modal(
            Some(dlg),
            ModalLook {
                alert: false,
                backdrop: "bg-overlay",
                backdrop_id: props.test_id,
            },
            move || {
                if matches!(idiom(), Idiom::Phone) {
                    if props.size.get() == ${prefix}DialogSize::Default && props.sheet.get() {
                        ModalPlace::Bottom
                    } else if props.size.get() != ${prefix}DialogSize::Default {
                        ModalPlace::Screen
                    } else {
                        ModalPlace::CENTER
                    }
                } else if props.size.get() == ${prefix}DialogSize::Full {
                    ModalPlace::Fill(32.0)
                } else if props.size.get() == ${prefix}DialogSize::Wide {
                    ModalPlace::Center { x: 16.0, y: 32.0 }
                } else {
                    ModalPlace::CENTER
                }
            },
            move || cx.emit(${prefix}DialogEvent::Open),
            move |place| {
                view()
                    .relative()
                    .flex_col()
                    .overflow_hidden()
                    .popup_modal()
                    .part_test_id(props.test_id)
                    .ring(px(1.0))
                    .style_with(move |s| {
                        let is_phone = matches!(idiom(), Idiom::Phone);
                        let sz = props.size.get();
                        let s = s
                            .shadow(shadow::DIALOG.layers())
                            .rounded(px(number::radius_xl()))
                            .bg(color::popover())
                            .text_size(px(number::text_sm()))
                            .line_height(LineHeight::Points(px(number::leading_sm())))
                            .text_color(color::popover_foreground())
                            .ring_color(color::foreground().opacity(0.1));
                        let s = if !is_phone { s.max_w_96() } else { s };
                        let s = if sz != ${prefix}DialogSize::Default && is_phone {
                            s.max_w(Length::Auto).max_h(Length::Auto).rounded_none()
                        } else {
                            s
                        };
                        let s = if sz == ${prefix}DialogSize::Wide && !is_phone {
                            s.max_w(px(768.0)).h(px(640.0))
                        } else {
                            s
                        };
                        let s = if sz == ${prefix}DialogSize::Full && !is_phone {
                            s.max_w(Length::Auto).max_h(Length::Auto)
                        } else {
                            s
                        };
                        if sz == ${prefix}DialogSize::Default && props.sheet.get() && is_phone {
                            s.max_w(Length::Auto)
                                .rounded_b(px(0.0))
                                .rounded_t(px(number::radius_xl()))
                        } else {
                            s
                        }
                    })
                    .app_class(move || dialog_class(props.class.get(), false))
                    .style_with(move |s| popup::place_popup(s, place.get()))
                    .style_with(move |s| {
                        if props.size.get() == ${prefix}DialogSize::Default
                            && matches!(idiom(), Idiom::Phone)
                            && has_dialog_footer.get() > 0
                        {
                            s.pb_0()
                        } else {
                            s
                        }
                    })
                    .child(
                        scroll()
                            .w_full()
                            .min_h_0()
                            .gap_4()
                            .p_4()
                            .style_with(move |s| match place.get() {
                                ModalPlace::Screen => s.pt_0().pb_0(),
                                ModalPlace::Bottom if keyboard_height().0 <= 0.0 => s.pb_0(),
                                _ => s,
                            })
                            .app_class(move || dialog_class(props.class.get(), true))
                            .style_with(move |s| {
                                let is_phone = matches!(idiom(), Idiom::Phone);
                                let definite_height = matches!(
                                    place.get(),
                                    ModalPlace::Screen | ModalPlace::Fill(_)
                                ) || (props.size.get() == ${prefix}DialogSize::Wide && !is_phone);
                                let s = if definite_height {
                                    s.flex_1()
                                } else {
                                    s.flex_shrink(1.0)
                                };
                                let s = if props.size.get() == ${prefix}DialogSize::Default
                                    && props.sheet.get()
                                    && is_phone
                                    && keyboard_height().0 > 0.0
                                {
                                    s.pb_4()
                                } else {
                                    s
                                };
                                if props.size.get() == ${prefix}DialogSize::Default
                                    && is_phone
                                    && has_dialog_footer.get() > 0
                                {
                                    s.pb_0()
                                } else {
                                    s
                                }
                            })
                            .child(props.children),
                    )
                    .child(when(
                        move || props.show_close_button.get(),
                        move || {
                            let current = Popup::current();
                            ui::button()
                                .variant(ButtonVariant::Ghost)
                                .size(ButtonSize::Icon)
                                .accessibility_label(move || Some(props.close_label.get()))
                                .absolute()
                                .top_2()
                                .right_2()
                                .style_with(move |s| {
                                    if props.size.get() != ${prefix}DialogSize::Default
                                        && matches!(idiom(), Idiom::Phone)
                                    {
                                        s.top(safe_top_plus(8.0))
                                    } else {
                                        s
                                    }
                                })
                                .child(
                                    glyph_stroked(move || IconName::Cancel01, None, "2")
                                        .size(px(16.0)),
                                )
                                .on_press(move || {
                                    if let Some(p) = current {
                                        p.set_open(false);
                                    }
                                })
                                .z_index(1)
                        },
                    ))
                    .into_element()
            },
        ))
}

/// Props for [\`${prefix}DialogBody\`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct ${prefix}DialogBodyProps {
    /// Scrollable body content.
    pub children: Prop<Children>,
}

/// Scrollable body band inside [\`${prefix}Dialog\`].
#[component]
pub fn ${prefix}DialogBody(props: ${prefix}DialogBodyProps) -> impl IntoElement {
    scroll()
        .mx(px(-16.0))
        .my(px(-4.0))
        .min_h_0()
        .gap_4()
        .px_4()
        .py_1()
        .outline_none()
        .style_with(move |s| s.text_color(color::foreground()))
        .focus_visible(|s| {
            s.ring(px(3.0))
                .ring_inset()
                .style_with(move |s| s.ring_color(color::ring().opacity(0.5)))
        })
        .children_each(props.children, move |child, _| -> AnyElement {
            if child.is_text() {
                text("")
                    .flex_shrink(1.0)
                    .min_w_0()
                    .child(child)
                    .into_element()
            } else {
                child.into_element()
            }
        })
}

/// Props for [\`${prefix}DialogHeader\`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct ${prefix}DialogHeaderProps {
    /// Title and description parts.
    pub children: Prop<Children>,
}

/// Header stack inside [\`${prefix}Dialog\`].
#[component]
pub fn ${prefix}DialogHeader(props: ${prefix}DialogHeaderProps) -> impl IntoElement {
    view().gap_2().child(props.children)
}

/// Props for [\`${prefix}DialogFooter\`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct ${prefix}DialogFooterProps {
    /// Appends a default outline close button when true.
    #[prop(default)]
    pub show_close_button: Prop<bool>,
    /// Label for the optional close button (default \`"Close"\`).
    #[prop(default = "Close".into())]
    pub close_label: Prop<SharedString>,
    /// Footer action buttons.
    pub children: Prop<Children>,
}

/// Sticky action footer inside [\`${prefix}Dialog\`].
#[component]
pub fn ${prefix}DialogFooter(props: ${prefix}DialogFooterProps) -> impl IntoElement {
    if let Some(h) = use_context::<${prefix}DialogParts>() {
        h.dialog_footer.update(|n| *n += 1);
        cleanup(move || {
            if let Some(n) = h.dialog_footer.try_get() {
                h.dialog_footer.try_set(n.saturating_sub(1));
            }
        });
    }
    let state = use_context::<${prefix}DialogState>();
    view()
        .style_with(move |s| {
            let is_phone = matches!(idiom(), Idiom::Phone);
            let is_default_size =
                state.is_some_and(|g| g.size.get() == ${prefix}DialogSize::Default);
            let s = s.flex_row().flex_col_reverse().gap_2().pt_2();
            let s = if !is_phone || window().height.0 <= 480.0 {
                s.flex_row().justify_end()
            } else {
                s
            };
            let s = if is_default_size {
                s.sticky()
                    .bottom(px(0.0))
                    .mx(px(-16.0))
                    .mb(px(-16.0))
                    .bg(color::popover())
                    .px_4()
                    .pb_4()
            } else {
                s
            };
            if is_default_size && is_phone {
                s.bottom_0().mb_0().pb(pb_safe_or(16.0))
            } else {
                s
            }
        })
        .child(props.children)
        .child(when(
            move || props.show_close_button.get(),
            move || {
                let current = Popup::current();
                ui::button()
                    .variant(ButtonVariant::Outline)
                    .child(nsh_core::prelude::text(move || props.close_label.get()))
                    .on_press(move || {
                        if let Some(p) = current {
                            p.set_open(false);
                        }
                    })
            },
        ))
}

/// Props for [\`${prefix}DialogTitle\`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct ${prefix}DialogTitleProps {
    /// Accessible title text registered on the modal popup.
    pub text: Prop<Option<SharedString>>,
    /// Optional inline title elements.
    pub children: Prop<Children>,
}

/// Accessible title inside [\`${prefix}DialogHeader\`].
#[component]
pub fn ${prefix}DialogTitle(props: ${prefix}DialogTitleProps) -> impl IntoElement {
    popup::naming(Naming::Title, move || props.text.get());
    let state = use_context::<${prefix}DialogState>();
    view()
        .role(AccessibilityRole::Header)
        .font_weight(FontWeight::MEDIUM)
        .style_with(move |s| {
            let s = s
                .text_color(color::foreground())
                .text_size(px(number::text_base()))
                .line_height(LineHeight::Points(px(number::leading_base())))
                .line_height(LineHeight::Multiple(1.0));
            if state.is_some_and(|g| g.show_close_button.get()) {
                s.pe_8()
            } else {
                s
            }
        })
        .child(when(
            move || props.text.get().is_some(),
            move || nsh_core::prelude::text(move || props.text.get().unwrap_or_default()),
        ))
        .children_each(props.children, move |child, _| -> AnyElement {
            if child.is_text() {
                text("")
                    .flex_shrink(1.0)
                    .min_w_0()
                    .child(child)
                    .into_element()
            } else {
                child.into_element()
            }
        })
}

/// Props for [\`${prefix}DialogDescription\`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct ${prefix}DialogDescriptionProps {
    /// Accessible description text registered on the modal popup.
    pub text: Prop<Option<SharedString>>,
    /// Optional inline description elements.
    pub children: Prop<Children>,
}

/// Accessible muted description inside [\`${prefix}DialogHeader\`].
#[component]
pub fn ${prefix}DialogDescription(props: ${prefix}DialogDescriptionProps) -> impl IntoElement {
    popup::naming(Naming::Description, move || props.text.get());
    slot::provide("marker-content");
    ink::provide_fixed(IconTone::Muted);
    view()
        .style_with(move |s| {
            s.text_size(px(number::text_sm()))
                .line_height(LineHeight::Points(px(number::leading_sm())))
                .text_color(color::muted_foreground())
        })
        .child(when(
            move || props.text.get().is_some(),
            move || nsh_core::prelude::text(move || props.text.get().unwrap_or_default()),
        ))
        .children_each(props.children, move |child, _| -> AnyElement {
            if child.is_text() {
                text("")
                    .flex_shrink(1.0)
                    .min_w_0()
                    .child(child)
                    .into_element()
            } else {
                child.into_element()
            }
        })
}
`;
}

const TEMPLATES = Object.freeze({
  button: {
    name: "button",
    source: "src/ui/button.rs",
    family: false,
    parts: ["Button"],
    filesCount: 1,
    foundationModules: ["has", "ink", "joined", "places", "press", "slot", "style", "theme", "ui"],
    summary: "Button with Brand shadow variant and inline loading Spinner.",
    filename: ({ prefixSnake }) => `${prefixSnake}_button.rs`,
    render: renderButton,
  },
  card: {
    name: "card",
    source: "src/ui/card.rs",
    family: true,
    parts: [
      "Card",
      "CardHeader",
      "CardTitle",
      "CardDescription",
      "CardAction",
      "CardContent",
      "CardFooter",
    ],
    filesCount: 1,
    foundationModules: ["container", "ink", "slot", "theme", "ui"],
    summary: "Whole 7-part Card family with Outlined/Elevated/Subtle variants and Compact size.",
    filename: ({ prefixSnake }) => `${prefixSnake}_card.rs`,
    render: renderCard,
  },
  badge: {
    name: "badge",
    source: "src/ui/badge.rs",
    family: false,
    parts: ["Badge"],
    filesCount: 1,
    foundationModules: ["has", "ink", "press", "style", "theme", "ui"],
    summary: "Badge with Brand variant supporting static, pressable, and href link modes.",
    filename: ({ prefixSnake }) => `${prefixSnake}_badge.rs`,
    render: renderBadge,
  },
  input: {
    name: "input",
    source: "src/ui/input.rs",
    family: false,
    parts: ["Input"],
    filesCount: 1,
    foundationModules: ["form", "joined", "label", "places", "platform", "text_input", "theme"],
    summary: "Input with Lg size, TextInputMethods, Label html_for, Form submit, and joined corners.",
    filename: ({ prefixSnake }) => `${prefixSnake}_input.rs`,
    render: renderInput,
  },
  dialog: {
    name: "dialog",
    source: "src/ui/dialog.rs",
    family: true,
    parts: [
      "Dialog",
      "DialogClose",
      "DialogBody",
      "DialogHeader",
      "DialogFooter",
      "DialogTitle",
      "DialogDescription",
    ],
    filesCount: 1,
    foundationModules: ["ink", "platform", "popup", "scroll", "slot", "style", "theme", "ui"],
    summary: "Whole 7-part Dialog family backed by popup::modal, sticky footer, and phone bottom sheet.",
    filename: ({ prefixSnake }) => `${prefixSnake}_dialog.rs`,
    render: renderDialog,
  },
});

// ---------------------------------------------------------------------------
// 3. Exported pure API for scripted verification and tooling
// ---------------------------------------------------------------------------

/**
 * Returns metadata for every ejectable `shadcn-nsh` control template.
 */
export function listTemplates() {
  return Object.values(TEMPLATES).map((tpl) => ({
    name: tpl.name,
    source: tpl.source,
    family: tpl.family,
    parts: [...tpl.parts],
    filesCount: tpl.filesCount,
    foundationModules: [...tpl.foundationModules],
    summary: tpl.summary,
  }));
}

/**
 * Renders a single template into in-memory file records without touching disk.
 */
export function renderTemplate(name, options = {}) {
  const key = String(name ?? "").trim().toLowerCase();
  const tpl = TEMPLATES[key];
  if (!tpl) {
    throw new Error(
      `Unknown template "${name}". Available templates: ${Object.keys(TEMPLATES).join(", ")}.`,
    );
  }
  const normalized = normalizeOptions(options);
  const filename = tpl.filename(normalized);
  const content = tpl.render(normalized);
  return {
    template: {
      name: tpl.name,
      source: tpl.source,
      family: tpl.family,
      parts: tpl.parts.map((part) => `${normalized.prefix}${part}`),
      filesCount: tpl.filesCount,
      foundationModules: [...tpl.foundationModules],
      summary: tpl.summary,
    },
    prefix: normalized.prefix,
    crateAlias: normalized.crateAlias,
    files: [{ filename, content }],
  };
}

/**
 * Ejects a template to `options.outDir` (or previews it when `options.dryRun` is true).
 * Refuses to overwrite existing files unless `options.force` is true.
 */
export function ejectComponent(name, options = {}) {
  const { outDir, dryRun = false, force = false } = options;
  if (!outDir || typeof outDir !== "string") {
    throw new Error("Missing required output directory (--out <dir>).");
  }
  const rendered = renderTemplate(name, options);
  const resolvedOutDir = resolve(outDir);
  const planned = rendered.files.map((file) => {
    const path = join(resolvedOutDir, file.filename);
    return {
      filename: file.filename,
      path,
      existed: existsSync(path),
      content: file.content,
    };
  });

  if (!dryRun) {
    const collisions = planned.filter((file) => file.existed);
    if (collisions.length > 0 && !force) {
      const paths = collisions.map((file) => file.path).join(", ");
      throw new Error(`Refusing to overwrite existing file(s): ${paths}. Re-run with --force to replace.`);
    }
    mkdirSync(resolvedOutDir, { recursive: true });
    for (const file of planned) {
      mkdirSync(dirname(file.path), { recursive: true });
      writeFileSync(file.path, file.content, "utf8");
    }
  }

  return {
    ...rendered,
    outDir: resolvedOutDir,
    dryRun,
    force,
    written: !dryRun,
    files: planned,
  };
}

// ---------------------------------------------------------------------------
// 4. CLI entry point
// ---------------------------------------------------------------------------

const USAGE = [
  "Usage:",
  "  node scripts/shadcn-eject.mjs list",
  "  node scripts/shadcn-eject.mjs add <name> --out <dir> [--prefix Acme] [--crate shadcn_nsh] [--dry-run] [--force]",
  "  node scripts/shadcn-eject.mjs --help",
  "",
  "Templates:",
  "  button, card, badge, input, dialog",
  "",
  "Options for `add`:",
  "  --out <dir>       Destination directory for ejected Rust module(s) (required)",
  "  --prefix <Ident>  PascalCase prefix for ejected components/types (default: Acme)",
  "  --crate <ident>   Cargo crate alias for shadcn-nsh (default: shadcn_nsh)",
  "  --dry-run         Print target paths and rendered source without writing files",
  "  --force           Overwrite existing files in --out",
  "  -h, --help        Show this help message",
].join("\n");

function requireValue(argv, index, flag) {
  const value = argv[index + 1];
  if (value === undefined || value.startsWith("-")) {
    throw new Error(`Missing value for ${flag}.`);
  }
  return value;
}

function parseArgs(argv) {
  if (argv.length === 0) {
    return { command: "help" };
  }
  if (argv[0] === "--help" || argv[0] === "-h") {
    return { command: "help" };
  }
  const command = argv[0];
  if (command === "list") {
    if (argv.includes("--help") || argv.includes("-h")) {
      return { command: "help" };
    }
    if (argv.length > 1) {
      throw new Error(`Unexpected argument for list: ${argv[1]}`);
    }
    return { command: "list" };
  }
  if (command === "add") {
    const parsed = {
      command: "add",
      name: null,
      outDir: null,
      prefix: "Acme",
      crateAlias: "shadcn_nsh",
      dryRun: false,
      force: false,
    };
    for (let i = 1; i < argv.length; i++) {
      const token = argv[i];
      if (token === "--help" || token === "-h") {
        return { command: "help" };
      } else if (token === "--out") {
        parsed.outDir = requireValue(argv, i, token);
        i++;
      } else if (token === "--prefix") {
        parsed.prefix = requireValue(argv, i, token);
        i++;
      } else if (token === "--crate") {
        parsed.crateAlias = requireValue(argv, i, token);
        i++;
      } else if (token === "--dry-run") {
        parsed.dryRun = true;
      } else if (token === "--force") {
        parsed.force = true;
      } else if (token.startsWith("-")) {
        throw new Error(`Unknown flag: ${token}`);
      } else if (parsed.name === null) {
        parsed.name = token;
      } else {
        throw new Error(`Unexpected positional argument: ${token}`);
      }
    }
    if (!parsed.name) {
      throw new Error("Missing template name for `add`. Run `list` to see available templates.");
    }
    if (!parsed.outDir) {
      throw new Error("Missing required flag `--out <dir>` for `add`.");
    }
    return parsed;
  }
  throw new Error(`Unknown command "${command}". Expected "list" or "add".`);
}

function formatList() {
  const templates = listTemplates();
  const lines = [
    `Ejectable shadcn-nsh templates (v${SHADCN_VERSION}):`,
    "",
  ];
  for (const tpl of templates) {
    const scope = tpl.family
      ? `whole family (${tpl.parts.length} parts: ${tpl.parts.join(", ")})`
      : `single control (${tpl.parts.join(", ")})`;
    lines.push(`  ${tpl.name}`);
    lines.push(`    Files:      ${tpl.filesCount} (${scope})`);
    lines.push(`    Foundation: ${tpl.foundationModules.join(", ")}`);
    lines.push(`    Source:     ${tpl.source}`);
    lines.push(`    Notes:      ${tpl.summary}`);
    lines.push("");
  }
  lines.push("Example:");
  lines.push("  node scripts/shadcn-eject.mjs add button --out ~/code/app/src/ui --prefix Acme --dry-run");
  return lines.join("\n");
}

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`Error: ${err.message}\n\n${USAGE}`);
    process.exit(2);
  }

  if (args.command === "help") {
    console.log(USAGE);
    return;
  }

  if (args.command === "list") {
    console.log(formatList());
    return;
  }

  try {
    const result = ejectComponent(args.name, {
      outDir: args.outDir,
      prefix: args.prefix,
      crateAlias: args.crateAlias,
      dryRun: args.dryRun,
      force: args.force,
    });

    if (result.dryRun) {
      for (const file of result.files) {
        const status = file.existed ? "exists (would require --force)" : "new";
        console.log(`[dry-run] ${file.path} (${status})`);
        console.log("--- preview ---");
        console.log(file.content);
        console.log("--- end preview ---");
      }
      return;
    }

    for (const file of result.files) {
      const action = file.existed ? "Overwrote" : "Wrote";
      console.log(`${action} ${file.path}`);
    }
    console.log(
      `Ejected "${result.template.name}" (${result.template.parts.join(", ")}) importing foundation from \`${result.crateAlias}\`.`,
    );
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main();
}
