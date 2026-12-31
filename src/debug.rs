//! Read-only runtime diagnostic probes for `shadcn-nsh`.
//!
//! Gated behind `#[cfg(feature = "debug-inspector")]` so production builds pay
//! zero runtime, memory, or binary-size cost. Depends only on `nsh-core`,
//! `nsh-base`, and `std` (zero `serde` / `serde_json` dependencies).

use std::fmt::Write as _;

use nsh_core::{element::Idiom, prelude::*};

use crate::{
    ink::{self, IconBox, Ink},
    platform::{self, idiom, shell},
    runtime::slot,
    theme::{color, number},
    ui::{
        direction::{Direction, use_direction},
        icon::IconTone,
    },
};

/// Entry pairing a semantic color token name with its theme accessor.
pub type ColorTokenSpec = (&'static str, fn() -> AdaptiveColor);

/// Entry pairing a numeric token name with its theme accessor.
pub type NumberTokenSpec = (&'static str, fn() -> f32);

/// Core shadcn semantic color tokens inspected by [`snapshot`] and [`audit_theme`].
pub const INSPECTED_COLOR_TOKENS: &[ColorTokenSpec] = &[
    ("background", color::background),
    ("foreground", color::foreground),
    ("card", color::card),
    ("card-foreground", color::card_foreground),
    ("popover", color::popover),
    ("popover-foreground", color::popover_foreground),
    ("primary", color::primary),
    ("primary-foreground", color::primary_foreground),
    ("secondary", color::secondary),
    ("secondary-foreground", color::secondary_foreground),
    ("muted", color::muted),
    ("muted-foreground", color::muted_foreground),
    ("accent", color::accent),
    ("accent-foreground", color::accent_foreground),
    ("destructive", color::destructive),
    ("border", color::border),
    ("input", color::input),
    ("ring", color::ring),
];

/// Core shadcn numeric tokens (in points) inspected by [`snapshot`] and [`audit_theme`].
pub const INSPECTED_NUMBER_TOKENS: &[NumberTokenSpec] = &[
    ("radius", number::radius),
    ("radius-xs", number::radius_xs),
    ("radius-sm", number::radius_sm),
    ("radius-md", number::radius_md),
    ("radius-lg", number::radius_lg),
    ("radius-xl", number::radius_xl),
    ("text-xs", number::text_xs),
    ("text-sm", number::text_sm),
    ("text-base", number::text_base),
    ("leading-xs", number::leading_xs),
    ("leading-sm", number::leading_sm),
    ("leading-base", number::leading_base),
];

/// Where a resolved theme token came from at snapshot time.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TokenSource {
    /// Defined explicitly in the active app theme (`nsh_base::theme()`).
    AppTheme,
    /// Missing from the app theme; resolved from the embedded snapshot fallback.
    SnapshotFallback,
}

impl TokenSource {
    /// Stable lowercase label used in summaries and JSON output.
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::AppTheme => "app-theme",
            Self::SnapshotFallback => "snapshot-fallback",
        }
    }
}

/// Inherited icon ink (`currentColor` equivalent from `crate::ink`).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct InheritedInk {
    /// Resolved [`IconTone`] variant.
    pub tone: IconTone,
    /// Canonical semantic token name for `tone`.
    pub tone_name: &'static str,
    /// `true` when provided via reactive `Ink::Bound`, `false` for `Ink::Fixed`.
    pub reactive: bool,
    /// Active sRGB hex string in the current light/dark appearance.
    pub active_hex: String,
    /// Active 8-bit sRGB channels `[r, g, b, a]`.
    pub active_rgba: [u8; 4],
}

/// Device idiom state observed for the inspected subtree.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct IdiomSnapshot {
    /// Effective control idiom (`crate::platform::idiom()`).
    pub effective: Idiom,
    /// Shell layout idiom (`crate::platform::shell::idiom()`).
    pub shell: Idiom,
    /// Native host idiom reported by `nsh_core::prelude::idiom()`.
    pub host: Idiom,
    /// `true` when an ancestor installed `see_idiom` or `IdiomProvider`.
    pub overridden: bool,
}

/// Runtime appearance and accessibility environment.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct AppearanceSnapshot {
    /// Whether dark appearance is currently active.
    pub dark: bool,
    /// Reader/platform font scale multiplier.
    pub font_scale: f32,
    /// Whether reduced motion is requested.
    pub reduce_motion: bool,
}

/// Resolved semantic color token value in light, dark, and active appearances.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ResolvedColorToken {
    /// CSS variable token name (e.g. `"primary"`, `"muted-foreground"`).
    pub name: &'static str,
    /// Whether the token came from the app theme or the embedded fallback.
    pub source: TokenSource,
    /// Resolved sRGB hex in light appearance (`#RRGGBB` or `#RRGGBBAA`).
    pub light_hex: String,
    /// Resolved sRGB hex in dark appearance (`#RRGGBB` or `#RRGGBBAA`).
    pub dark_hex: String,
    /// Active sRGB hex matching [`AppearanceSnapshot::dark`].
    pub active_hex: String,
    /// Active 8-bit sRGB channels `[r, g, b, a]`.
    pub active_rgba: [u8; 4],
}

/// Resolved numeric token value in points.
#[derive(Debug, Clone, PartialEq)]
pub struct ResolvedNumberToken {
    /// CSS variable token name (e.g. `"radius-md"`, `"text-sm"`).
    pub name: &'static str,
    /// Whether the token came from the app theme or the embedded fallback.
    pub source: TokenSource,
    /// Effective value in points.
    pub value_pt: f32,
}

/// Point-in-time read-only diagnostic snapshot of the current component subtree.
#[derive(Debug, Clone, PartialEq)]
pub struct DebugSnapshot {
    /// Ancestor slot chain from outermost to innermost (`runtime::slot::active_marks`).
    pub slots: Vec<&'static str>,
    /// Inherited icon ink (`crate::ink::current`), if an ancestor provided one.
    pub inherited_ink: Option<InheritedInk>,
    /// Inherited icon side length in points (`crate::ink::current_size`), if any.
    pub inherited_icon_size_pt: Option<f32>,
    /// Effective, shell, and host device idioms.
    pub idiom: IdiomSnapshot,
    /// Active reading direction from `DirectionProvider` / `use_direction`.
    pub direction: Direction,
    /// Active appearance, font scale, and reduced-motion settings.
    pub appearance: AppearanceSnapshot,
    /// Resolved values for [`INSPECTED_COLOR_TOKENS`].
    pub colors: Vec<ResolvedColorToken>,
    /// Resolved values for [`INSPECTED_NUMBER_TOKENS`].
    pub numbers: Vec<ResolvedNumberToken>,
}

/// Result of auditing an `nsh_base::Theme` against core shadcn base tokens.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ThemeAuditReport {
    /// Base color tokens missing from `theme.json` (falling back to snapshot).
    pub missing_colors: Vec<&'static str>,
    /// Base numeric tokens missing from `theme.json` (falling back to snapshot).
    pub missing_numbers: Vec<&'static str>,
}

impl ThemeAuditReport {
    /// Returns `true` when every inspected base color and numeric token is present.
    pub fn is_complete(&self) -> bool {
        self.missing_colors.is_empty() && self.missing_numbers.is_empty()
    }
}

/// Captures a diagnostic snapshot of the current `shadcn-nsh` component subtree.
///
/// Reading this inside a `computed` or reactive view subscribes to `dark()`,
/// `use_direction()`, reactive `Ink::Bound`, reactive `IdiomProvider`, and
/// `nsh_base::theme()`. For one-off logs or test assertions, wrap the call in
/// `untracked(debug::snapshot)`.
pub fn snapshot() -> DebugSnapshot {
    let is_dark = dark();
    let app_theme = nsh_base::theme();
    let slots = slot::active_marks();

    let inherited_ink = ink::current().map(|current| {
        let tone = current.get();
        let active = resolve_adaptive(tone.color(), is_dark);
        InheritedInk {
            tone,
            tone_name: icon_tone_name(tone),
            reactive: matches!(current, Ink::Bound(_)),
            active_hex: hsla_to_hex(active),
            active_rgba: hsla_to_rgba8(active),
        }
    });

    let inherited_icon_size_pt = ink::current_size().map(IconBox::points);

    let host = nsh_core::prelude::idiom();
    let effective = idiom();
    let shell_idiom = shell::idiom();
    let overridden = platform::seen_idiom().is_some();

    let colors = INSPECTED_COLOR_TOKENS
        .iter()
        .map(|&(name, fetch)| {
            let adaptive = fetch();
            let active = resolve_adaptive(adaptive, is_dark);
            ResolvedColorToken {
                name,
                source: if app_theme.color(name).is_some() {
                    TokenSource::AppTheme
                } else {
                    TokenSource::SnapshotFallback
                },
                light_hex: hsla_to_hex(adaptive.light),
                dark_hex: hsla_to_hex(adaptive.dark),
                active_hex: hsla_to_hex(active),
                active_rgba: hsla_to_rgba8(active),
            }
        })
        .collect();

    let numbers = INSPECTED_NUMBER_TOKENS
        .iter()
        .map(|&(name, fetch)| ResolvedNumberToken {
            name,
            source: if app_theme.number(name).is_some() {
                TokenSource::AppTheme
            } else {
                TokenSource::SnapshotFallback
            },
            value_pt: fetch(),
        })
        .collect();

    DebugSnapshot {
        slots,
        inherited_ink,
        inherited_icon_size_pt,
        idiom: IdiomSnapshot {
            effective,
            shell: shell_idiom,
            host,
            overridden,
        },
        direction: use_direction(),
        appearance: AppearanceSnapshot {
            dark: is_dark,
            font_scale: nsh_core::element::font_scale(),
            reduce_motion: reduce_motion(),
        },
        colors,
        numbers,
    }
}

/// Audits `app_theme` for core base tokens that would silently fall back to
/// the embedded snapshot.
pub fn audit_theme(app_theme: &nsh_base::Theme) -> ThemeAuditReport {
    let missing_colors = INSPECTED_COLOR_TOKENS
        .iter()
        .filter_map(|&(name, _)| app_theme.color(name).is_none().then_some(name))
        .collect();

    let missing_numbers = INSPECTED_NUMBER_TOKENS
        .iter()
        .filter_map(|&(name, _)| app_theme.number(name).is_none().then_some(name))
        .collect();

    ThemeAuditReport {
        missing_colors,
        missing_numbers,
    }
}

/// Formats a compact human-readable diagnostic summary for logs and assertions.
pub fn format_summary(snap: &DebugSnapshot) -> String {
    let mut out = String::with_capacity(768);
    let _ = writeln!(
        out,
        "appearance={} font_scale={:.2} reduce_motion={} dir={} idiom={} (shell={}, host={}, overridden={})",
        if snap.appearance.dark {
            "dark"
        } else {
            "light"
        },
        snap.appearance.font_scale,
        snap.appearance.reduce_motion,
        direction_name(snap.direction),
        idiom_name(snap.idiom.effective),
        idiom_name(snap.idiom.shell),
        idiom_name(snap.idiom.host),
        snap.idiom.overridden,
    );
    let slots = if snap.slots.is_empty() {
        "<none>".to_owned()
    } else {
        snap.slots.join(" > ")
    };
    let _ = writeln!(out, "slots={slots}");
    match &snap.inherited_ink {
        Some(ink) => {
            let _ = writeln!(
                out,
                "ink={} ({}, reactive={}) icon_size={:?}",
                ink.tone_name, ink.active_hex, ink.reactive, snap.inherited_icon_size_pt,
            );
        }
        None => {
            let _ = writeln!(
                out,
                "ink=<none> icon_size={:?}",
                snap.inherited_icon_size_pt,
            );
        }
    }
    for token in &snap.colors {
        let _ = writeln!(
            out,
            "  color  {:<20} active={} [light={} dark={}] ({})",
            token.name,
            token.active_hex,
            token.light_hex,
            token.dark_hex,
            token.source.as_str(),
        );
    }
    for token in &snap.numbers {
        let _ = writeln!(
            out,
            "  number {:<20} {:.1}pt ({})",
            token.name,
            token.value_pt,
            token.source.as_str(),
        );
    }
    out
}

/// Serializes `snap` into formatted JSON without depending on `serde_json`.
pub fn to_json_pretty(snap: &DebugSnapshot) -> String {
    let mut out = String::with_capacity(1536);
    out.push_str("{\n");
    let _ = writeln!(
        out,
        "  \"appearance\": {{ \"dark\": {}, \"fontScale\": {:.2}, \"reduceMotion\": {} }},",
        snap.appearance.dark, snap.appearance.font_scale, snap.appearance.reduce_motion,
    );
    let _ = writeln!(
        out,
        "  \"direction\": \"{}\",",
        direction_name(snap.direction),
    );
    let _ = writeln!(
        out,
        "  \"idiom\": {{ \"effective\": \"{}\", \"shell\": \"{}\", \"host\": \"{}\", \"overridden\": {} }},",
        idiom_name(snap.idiom.effective),
        idiom_name(snap.idiom.shell),
        idiom_name(snap.idiom.host),
        snap.idiom.overridden,
    );
    out.push_str("  \"slots\": [");
    for (idx, mark) in snap.slots.iter().enumerate() {
        if idx > 0 {
            out.push_str(", ");
        }
        push_json_escaped(&mut out, mark);
    }
    out.push_str("],\n");
    match &snap.inherited_ink {
        Some(ink) => {
            let [r, g, b, a] = ink.active_rgba;
            out.push_str("  \"inheritedInk\": { \"tone\": ");
            push_json_escaped(&mut out, ink.tone_name);
            let _ = writeln!(
                out,
                ", \"activeHex\": \"{}\", \"activeRgba\": [{r}, {g}, {b}, {a}], \"reactive\": {} }},",
                ink.active_hex, ink.reactive,
            );
        }
        None => out.push_str("  \"inheritedInk\": null,\n"),
    }
    match snap.inherited_icon_size_pt {
        Some(pt) => {
            let _ = writeln!(out, "  \"inheritedIconSizePt\": {pt:.1},");
        }
        None => out.push_str("  \"inheritedIconSizePt\": null,\n"),
    }
    out.push_str("  \"colors\": [\n");
    for (idx, token) in snap.colors.iter().enumerate() {
        let comma = if idx + 1 == snap.colors.len() {
            ""
        } else {
            ","
        };
        let [r, g, b, a] = token.active_rgba;
        out.push_str("    { \"name\": ");
        push_json_escaped(&mut out, token.name);
        let _ = writeln!(
            out,
            ", \"source\": \"{}\", \"activeHex\": \"{}\", \"activeRgba\": [{r}, {g}, {b}, {a}], \"lightHex\": \"{}\", \"darkHex\": \"{}\" }}{comma}",
            token.source.as_str(),
            token.active_hex,
            token.light_hex,
            token.dark_hex,
        );
    }
    out.push_str("  ],\n");
    out.push_str("  \"numbers\": [\n");
    for (idx, token) in snap.numbers.iter().enumerate() {
        let comma = if idx + 1 == snap.numbers.len() {
            ""
        } else {
            ","
        };
        out.push_str("    { \"name\": ");
        push_json_escaped(&mut out, token.name);
        let _ = writeln!(
            out,
            ", \"source\": \"{}\", \"valuePt\": {:.1} }}{comma}",
            token.source.as_str(),
            token.value_pt,
        );
    }
    out.push_str("  ]\n}\n");
    out
}

fn resolve_adaptive(color: AdaptiveColor, is_dark: bool) -> Hsla {
    if is_dark { color.dark } else { color.light }
}

fn hsla_to_rgba8(color: Hsla) -> [u8; 4] {
    let rgb = color.to_rgb();
    let to_u8 = |channel: f32| -> u8 { (channel.clamp(0.0, 1.0) * 255.0).round() as u8 };
    [to_u8(rgb.r), to_u8(rgb.g), to_u8(rgb.b), to_u8(rgb.a)]
}

fn hsla_to_hex(color: Hsla) -> String {
    let [r, g, b, a] = hsla_to_rgba8(color);
    if a == 255 {
        format!("#{r:02X}{g:02X}{b:02X}")
    } else {
        format!("#{r:02X}{g:02X}{b:02X}{a:02X}")
    }
}

fn push_json_escaped(out: &mut String, s: &str) {
    out.push('"');
    for ch in s.chars() {
        match ch {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            c if (c as u32) < 0x20 => {
                let _ = write!(out, "\\u{:04x}", c as u32);
            }
            c => out.push(c),
        }
    }
    out.push('"');
}

const fn direction_name(dir: Direction) -> &'static str {
    match dir {
        Direction::Ltr => "ltr",
        Direction::Rtl => "rtl",
    }
}

const fn idiom_name(idiom: Idiom) -> &'static str {
    match idiom {
        Idiom::Phone => "phone",
        Idiom::Pad => "pad",
        Idiom::Desktop => "desktop",
        Idiom::Mac => "mac",
        Idiom::Tv => "tv",
        Idiom::Terminal => "terminal",
    }
}

const fn icon_tone_name(tone: IconTone) -> &'static str {
    match tone {
        IconTone::Default => "foreground",
        IconTone::Muted => "muted-foreground",
        IconTone::Subtle => "subtle-foreground",
        IconTone::Destructive => "destructive",
        IconTone::Success => "success",
        IconTone::Warning => "warning",
        IconTone::Info => "info",
        IconTone::Primary => "primary",
        IconTone::PrimaryForeground => "primary-foreground",
        IconTone::SecondaryForeground => "secondary-foreground",
        IconTone::AccentForeground => "accent-foreground",
        IconTone::SidebarForeground => "sidebar-foreground",
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::ui;
    use nsh_core::platform::Os;
    use nsh_engine::EngineConfig;
    use nsh_testing::Headless;

    #[test]
    fn hsla_conversion_formats_opaque_and_translucent_colors() {
        let opaque = Hsla::from(Rgba {
            r: 1.0,
            g: 0.0,
            b: 0.5,
            a: 1.0,
        });
        assert_eq!(hsla_to_rgba8(opaque), [255, 0, 128, 255]);
        assert_eq!(hsla_to_hex(opaque), "#FF0080");

        let translucent = Hsla::from(Rgba {
            r: 0.0,
            g: 0.5,
            b: 1.0,
            a: 0.5,
        });
        assert_eq!(hsla_to_rgba8(translucent), [0, 128, 255, 128]);
        assert_eq!(hsla_to_hex(translucent), "#0080FF80");
    }

    #[test]
    fn audit_theme_reports_complete_snapshot_and_missing_tokens() {
        let full = nsh_base::Theme::from_json(crate::theme::THEME_JSON)
            .expect("embedded theme snapshot parses");
        let report = audit_theme(&full);
        assert!(report.is_complete(), "embedded snapshot must be complete");
        assert!(report.missing_colors.is_empty());
        assert!(report.missing_numbers.is_empty());

        let partial = nsh_base::Theme::from_json(
            r#"{
                "cssVars": {
                    "theme": { "radius": "8px" },
                    "light": { "background": "oklch(1 0 0)" },
                    "dark": { "background": "oklch(0.192 0 0)" }
                }
            }"#,
        )
        .expect("partial theme parses");
        let partial_report = audit_theme(&partial);
        assert!(!partial_report.is_complete());
        assert!(!partial_report.missing_colors.contains(&"background"));
        // Note: `nsh_base::Theme::from_json` pre-populates standard shadcn
        // color tokens from its built-in defaults, while extended numeric
        // tokens (such as `radius-md`) remain absent until declared.
        assert!(!partial_report.missing_numbers.contains(&"radius"));
        assert!(partial_report.missing_numbers.contains(&"radius-md"));
    }

    #[test]
    fn format_summary_and_json_render_full_and_empty_snapshots() {
        let snap = DebugSnapshot {
            slots: vec!["card", "button-group"],
            inherited_ink: Some(InheritedInk {
                tone: IconTone::PrimaryForeground,
                tone_name: "primary-foreground",
                reactive: true,
                active_hex: "#FFFFFF".to_owned(),
                active_rgba: [255, 255, 255, 255],
            }),
            inherited_icon_size_pt: Some(16.0),
            idiom: IdiomSnapshot {
                effective: Idiom::Phone,
                shell: Idiom::Phone,
                host: Idiom::Desktop,
                overridden: true,
            },
            direction: Direction::Rtl,
            appearance: AppearanceSnapshot {
                dark: true,
                font_scale: 1.0,
                reduce_motion: false,
            },
            colors: vec![ResolvedColorToken {
                name: "primary",
                source: TokenSource::AppTheme,
                light_hex: "#171717".to_owned(),
                dark_hex: "#E5E5E5".to_owned(),
                active_hex: "#E5E5E5".to_owned(),
                active_rgba: [229, 229, 229, 255],
            }],
            numbers: vec![ResolvedNumberToken {
                name: "radius-lg",
                source: TokenSource::SnapshotFallback,
                value_pt: 10.0,
            }],
        };

        let summary = format_summary(&snap);
        assert!(summary.contains("appearance=dark"));
        assert!(summary.contains("dir=rtl"));
        assert!(summary.contains("idiom=phone (shell=phone, host=desktop, overridden=true)"));
        assert!(summary.contains("slots=card > button-group"));
        assert!(summary.contains("ink=primary-foreground (#FFFFFF, reactive=true)"));
        assert!(summary.contains("radius-lg"));

        let json = to_json_pretty(&snap);
        assert!(json.starts_with("{\n"));
        assert!(json.ends_with("}\n"));
        assert!(json.contains("\"direction\": \"rtl\""));
        assert!(json.contains("\"slots\": [\"card\", \"button-group\"]"));
        assert!(json.contains("\"inheritedIconSizePt\": 16.0"));
        assert!(json.contains("\"source\": \"app-theme\""));
        assert!(json.contains("\"source\": \"snapshot-fallback\""));
        assert!(json.contains("\"valuePt\": 10.0"));

        let empty = DebugSnapshot {
            slots: Vec::new(),
            inherited_ink: None,
            inherited_icon_size_pt: None,
            colors: Vec::new(),
            numbers: Vec::new(),
            ..snap
        };
        let empty_summary = format_summary(&empty);
        assert!(empty_summary.contains("slots=<none>"));
        assert!(empty_summary.contains("ink=<none>"));
        let empty_json = to_json_pretty(&empty);
        assert!(empty_json.contains("\"inheritedInk\": null"));
        assert!(empty_json.contains("\"inheritedIconSizePt\": null"));
    }

    #[component]
    fn InnerProbe() -> impl IntoElement {
        slot::provide("button-group");
        ink::provide_fixed(IconTone::PrimaryForeground);
        ink::provide_size(16.0);
        let snap = untracked(snapshot);
        let line = format!(
            "slots={} dir={} idiom={} overridden={} ink={} size={:?} colors={} numbers={}",
            snap.slots.join(">"),
            direction_name(snap.direction),
            idiom_name(snap.idiom.effective),
            snap.idiom.overridden,
            snap.inherited_ink.as_ref().map_or("none", |i| i.tone_name),
            snap.inherited_icon_size_pt,
            snap.colors.len(),
            snap.numbers.len(),
        );
        view().child(text(line))
    }

    #[component]
    fn ProbeRoot() -> impl IntoElement {
        slot::provide("card");
        platform::see_idiom("phone");
        ui::direction_provider()
            .direction(Direction::Rtl)
            .child(inner_probe())
    }

    #[test]
    fn snapshot_reads_subtree_slots_ink_direction_idiom_and_tokens() {
        let root =
            nsh_testing::windowed_root::<ProbeRoot>().tokens(crate::theme::snapshot_tokens());
        let mut config = EngineConfig::new(root);
        config.environment.idiom = Idiom::Desktop;
        config.environment.os = Os::MacOs;
        let mut app = Headless::start(config).expect("headless engine starts");

        let expected = format!(
            "slots=card>button-group dir=rtl idiom=phone overridden=true ink=primary-foreground size=Some(16.0) colors={} numbers={}",
            INSPECTED_COLOR_TOKENS.len(),
            INSPECTED_NUMBER_TOKENS.len(),
        );
        app.wait_for(&expected).unwrap();
    }
}
