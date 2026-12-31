//! Theme overrides, scoped idioms and the optional inspector in a running root.

use nsh_core::platform::{Idiom, Os};
use nsh_core::prelude::*;
use nsh_engine::EngineConfig;
use nsh_testing::Headless;
use shadcn_nsh::platform::{self, IdiomChoice, idiom_provider};
use shadcn_nsh::theme::{
    self, AuditProfile, BasePalette, RadiusScale, ThemeBuilder, audit, audit_json,
};

#[test]
fn presets_build_distinct_audited_ramps_with_the_same_radius_scale() {
    let scale = RadiusScale::from_base(12.0);
    assert_eq!(
        [scale.xs, scale.sm, scale.md, scale.lg, scale.xl, scale.xl2],
        [4.8, 7.2, 9.6, 12.0, 16.8, 21.6]
    );
    let mut ramps = Vec::new();
    for palette in [
        BasePalette::Neutral,
        BasePalette::Zinc,
        BasePalette::Slate,
        BasePalette::Stone,
    ] {
        let builder = ThemeBuilder::new().palette(palette).radius(scale.base);
        let theme = builder.build().unwrap();
        let foreground = theme.color("foreground").unwrap();
        assert!(
            !ramps.contains(&foreground),
            "duplicate ramp for {palette:?}"
        );
        ramps.push(foreground);
        assert_eq!(theme.number("radius-md"), Some(scale.md));
        assert_eq!(theme.number("radius-2xl"), Some(scale.xl2));
        let report = audit(&theme, AuditProfile::ShadcnBase);
        assert!(!report.has_errors(), "{palette:?}: {report}");
        let raw = audit_json(&builder.to_json(), AuditProfile::ShadcnBase).unwrap();
        assert!(!raw.has_errors(), "{palette:?}: {raw}");
    }
}

#[test]
fn oklch_overrides_recompute_tints_unless_frozen() {
    let brand =
        ThemeBuilder::new().primary("oklch(0.546 0.245 262.881)", "oklch(0.623 0.214 259.815)");
    let derived = brand.build().unwrap();
    let frozen = brand.recompute_derived(false).build().unwrap();
    let expected = ThemeBuilder::new()
        .light_color("tint", "oklch(0.93 0.098 262.881)")
        .dark_color("tint-hover", "oklch(0.35 0.107 259.815)")
        .build()
        .unwrap();
    assert_eq!(
        derived.color("tint").unwrap().light,
        expected.color("tint").unwrap().light
    );
    assert_eq!(
        derived.color("tint-hover").unwrap().dark,
        expected.color("tint-hover").unwrap().dark
    );
    assert_ne!(derived.color("tint"), frozen.color("tint"));
    let misspelled = ThemeBuilder::new()
        .to_json()
        .replace("\"radius-md\"", "\"radius-med\"");
    assert!(
        audit_json(&misspelled, AuditProfile::ShadcnBase)
            .unwrap()
            .has_errors()
    );
}

fn desktop<Demo: Component<Props = ()>>() -> Headless {
    let tokens = ThemeBuilder::new()
        .radius(15.0)
        .primary("#123456", "#abcdef")
        .build_tokens()
        .unwrap();
    let root = nsh_testing::windowed_root::<Demo>().tokens(tokens);
    let mut config = EngineConfig::new(root);
    config.environment.idiom = Idiom::Desktop;
    config.environment.os = Os::MacOs;
    Headless::start(config).unwrap()
}

#[derive(Debug, Clone, PartialEq, Props)]
struct ReaderProps {
    name: Prop<SharedString>,
}

#[component]
fn Reader(props: ReaderProps) -> impl IntoElement {
    view().child(text(move || {
        format!(
            "{} {:?} radius {}",
            props.name.get(),
            platform::idiom(),
            theme::number::radius_md()
        )
    }))
}

#[component]
fn IdiomDemo() -> impl IntoElement {
    let mode = signal(IdiomChoice::Phone);
    view()
        .child(
            nsh_base::button()
                .test_id("pad")
                .on_press(move || mode.set(IdiomChoice::Pad))
                .child("Pad"),
        )
        .child(
            idiom_provider()
                .idiom(move || mode.get())
                .child(reader().name("Outer"))
                .child(
                    idiom_provider()
                        .idiom(IdiomChoice::Desktop)
                        .child(reader().name("Inner")),
                ),
        )
        .child(reader().name("Host"))
}

#[test]
fn nested_overrides_share_root_tokens_but_keep_their_own_idiom() {
    let mut app = desktop::<IdiomDemo>();
    app.wait_for("Outer Phone radius 12").unwrap();
    app.wait_for("Inner Desktop radius 12").unwrap();
    app.press("id:pad").unwrap();
    app.wait_for("Outer Pad radius 12").unwrap();
    app.wait_for("Inner Desktop radius 12").unwrap();
    app.wait_for("Host Desktop radius 12").unwrap();
}

#[cfg(feature = "debug-inspector")]
mod inspector {
    use super::*;
    use shadcn_nsh::{debug, ink, ui};

    #[component]
    fn Probe() -> impl IntoElement {
        ink::provide_fixed(ui::IconTone::PrimaryForeground);
        let snapshot = untracked(debug::snapshot);
        assert_eq!(snapshot.slots, ["card", "card-content"]);
        assert_eq!(snapshot.direction, ui::Direction::Rtl);
        assert_eq!(snapshot.idiom.host, Idiom::Desktop);
        assert_eq!(snapshot.idiom.effective, Idiom::Phone);
        assert!(snapshot.idiom.overridden);
        assert_eq!(
            snapshot.inherited_ink.as_ref().unwrap().tone,
            ui::IconTone::PrimaryForeground
        );
        let primary = snapshot
            .colors
            .iter()
            .find(|token| token.name == "primary")
            .unwrap();
        assert_eq!(primary.source, debug::TokenSource::AppTheme);
        assert_eq!(primary.light_hex, "#123456");
        assert!(primary.dark_hex.eq_ignore_ascii_case("#abcdef"));
        let json = debug::to_json_pretty(&snapshot);
        for fragment in [
            r#""slots": ["card", "card-content"]"#,
            r#""tone": "primary-foreground""#,
            r#""effective": "phone""#,
            r#""direction": "rtl""#,
            "#123456",
        ] {
            assert!(json.contains(fragment), "missing {fragment} in {json}");
        }
        view().child(text("Snapshot captured"))
    }

    #[component]
    fn InspectorDemo() -> impl IntoElement {
        idiom_provider().idiom(IdiomChoice::Phone).child(
            ui::direction_provider()
                .direction(ui::Direction::Rtl)
                .child(ui::card().child(ui::card_content().child(probe()))),
        )
    }

    #[test]
    fn inspector_reads_live_context_and_serializes_it() {
        desktop::<InspectorDemo>()
            .wait_for("Snapshot captured")
            .unwrap();
    }
}
