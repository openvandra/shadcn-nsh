//! Breadcrumb from Rust, headless: navigation landmark, pressable and href links,
//! disabled link rejection, current page state, separator, and ellipsis.

use nsh_core::element::ComponentBuilder;
use nsh_core::prelude::*;
use nsh_engine::{EngineConfig, Root};
use nsh_testing::Headless;
use shadcn_nsh::ui;

fn start<C: Component<Props = ()>>() -> Headless {
    let root = Root::of::<C>().tokens(shadcn_nsh::theme::snapshot_tokens());
    Headless::start(EngineConfig::new(root)).expect("the engine starts")
}

#[component]
fn Breadcrumbs() -> impl IntoElement {
    let picked = signal(SharedString::from("none"));
    view()
        .p_4()
        .gap_3()
        .child(
            ui::breadcrumb()
                .accessibility_label(Some("Workspace trail".into()))
                .child(
                    ui::breadcrumb_list()
                        .child(
                            ui::breadcrumb_item().child(
                                ui::breadcrumb_link()
                                    .test_id("home")
                                    .pressable(true)
                                    .on_press(move || picked.set("acme".into()))
                                    .child("acme"),
                            ),
                        )
                        .child(ui::breadcrumb_separator().test_id("separator"))
                        .child(
                            ui::breadcrumb_item()
                                .child(ui::breadcrumb_ellipsis().test_id("ellipsis")),
                        )
                        .child(ui::breadcrumb_separator())
                        .child(
                            ui::breadcrumb_item().child(
                                ui::breadcrumb_link()
                                    .test_id("docs")
                                    .href(Some("https://example.com/docs".into()))
                                    .on_press(move || picked.set("docs".into()))
                                    .child("docs"),
                            ),
                        )
                        .child(ui::breadcrumb_separator())
                        .child(
                            ui::breadcrumb_item().child(
                                ui::breadcrumb_link()
                                    .test_id("locked")
                                    .pressable(true)
                                    .disabled(true)
                                    .on_press(move || picked.set("locked".into()))
                                    .child("locked"),
                            ),
                        )
                        .child(ui::breadcrumb_separator())
                        .child(
                            ui::breadcrumb_item()
                                .child(ui::breadcrumb_page().test_id("current").child("README.md")),
                        ),
                ),
        )
        .child(text(move || {
            SharedString::from(format!("Picked: {}", picked.get()))
        }))
}

#[test]
fn breadcrumb_exposes_landmark_activates_links_and_blocks_disabled() {
    let mut app = start::<Breadcrumbs>();
    app.wait_for("Picked: none").unwrap();
    let nav = app
        .screen()
        .accessibility(Some("role:navigation[Workspace trail]"))
        .unwrap()
        .expect("named navigation landmark");
    assert_eq!(nav.role, Some(AccessibilityRole::Navigation));

    let separator = app.screen().layout("id:separator").unwrap().unwrap();
    let ellipsis = app.screen().layout("id:ellipsis").unwrap().unwrap();
    assert!(separator.bounds.size.width > px(0.0));
    assert_eq!(ellipsis.bounds.size, Size::new(px(20.0), px(20.0)));
    assert!(separator.bounds.origin.x < ellipsis.bounds.origin.x);
    app.press("id:home").unwrap();
    app.wait_for("Picked: acme").unwrap();

    let link = app
        .screen()
        .accessibility(Some("id:docs"))
        .unwrap()
        .expect("href link");
    assert_eq!(link.role, Some(AccessibilityRole::Link));
    app.press("id:docs").unwrap();
    app.wait_for("Picked: docs").unwrap();

    assert!(app.press("id:locked").is_err());
    app.wait_for("Picked: docs").unwrap();

    app.wait_for("README.md").unwrap();
    assert!(
        app.screen()
            .accessibility_state("id:current")
            .unwrap()
            .disabled
    );
}
