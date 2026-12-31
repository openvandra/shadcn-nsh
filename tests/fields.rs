//! Field primitives and their form-control relationships.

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
fn ProjectFields() -> impl IntoElement {
    ui::field_group()
        .child(
            ui::field()
                .child(
                    ui::field_label()
                        .html_for(Some("project".into()))
                        .text("Project"),
                )
                .child(
                    ui::input()
                        .id(Some("project".into()))
                        .test_id("project-input"),
                ),
        )
        .child(
            ui::field()
                .child(
                    ui::field_label()
                        .html_for(Some("notes".into()))
                        .text("Notes"),
                )
                .child(
                    ui::textarea()
                        .id(Some("notes".into()))
                        .test_id("notes-input"),
                ),
        )
}

#[test]
fn sibling_fields_keep_their_own_labels_and_edits() {
    let mut app = start::<ProjectFields>();
    app.wait_for("id:notes-input").unwrap();
    for (selector, label, value) in [
        ("id:project-input", "Project", "acme"),
        ("id:notes-input", "Notes", "Ready"),
    ] {
        let control = app.screen().accessibility(Some(selector)).unwrap().unwrap();
        assert_eq!(control.name, label);
        app.type_text(selector, value).unwrap();
    }
    assert_eq!(
        app.screen().input_text("id:project-input").unwrap(),
        Some("acme")
    );
    assert_eq!(
        app.screen().input_text("id:notes-input").unwrap(),
        Some("Ready")
    );
}

#[component]
fn Addons() -> impl IntoElement {
    view().p_4().w(px(320.0)).child(
        ui::input_group()
            .child(ui::input_group_input().test_id("query"))
            .child(
                ui::input_group_addon()
                    .align(ui::InputGroupAddonAlign::InlineStart)
                    .child(ui::text().test_id("start").child("Find")),
            )
            .child(
                ui::input_group_addon()
                    .align(ui::InputGroupAddonAlign::InlineEnd)
                    .child(ui::text().test_id("end").child("12")),
            ),
    )
}

#[test]
fn an_input_group_places_its_add_ons_by_their_side() {
    let mut app = start::<Addons>();
    app.wait_for("Find").unwrap();
    let screen = app.screen();
    let start = screen.layout("id:start").unwrap().unwrap().bounds;
    let query = screen.layout("id:query").unwrap().unwrap().bounds;
    let end = screen.layout("id:end").unwrap().unwrap().bounds;
    assert!(start.origin.x < query.origin.x, "{start:?} {query:?}");
    assert!(
        query.origin.x.0 + query.size.width.0 <= end.origin.x.0 + 0.5,
        "{query:?} {end:?}"
    );
}

fn description(app: &Headless, name: &str) -> Option<String> {
    app.screen()
        .accessibility(Some(&format!("role:spinbutton[{name}]")))
        .unwrap()
        .unwrap()
        .description
}

#[component]
fn EmptyErrorNumber() -> impl IntoElement {
    let step = signal(0u8);
    view()
        .p_4()
        .gap_2()
        .child(
            ui::field_group().child(
                ui::field()
                    .child(ui::field_label().text("Shards"))
                    .child(ui::number_input().min(1.0))
                    .child(ui::field_description().child(text("One per disk.")))
                    .child(ui::field_error().errors(move || match step.get() {
                        0 => vec![ui::FieldErrorItem {
                            message: Some("".into()),
                        }],
                        1 => vec![ui::FieldErrorItem {
                            message: Some("Too many shards.".into()),
                        }],
                        _ => Vec::new(),
                    })),
            ),
        )
        .child(
            nsh_base::button()
                .test_id("next")
                .on_press(move || step.update(|s| *s += 1))
                .child("Next"),
        )
}

#[test]
fn an_empty_field_error_leaves_the_number_input_described_by_the_description() {
    let mut app = start::<EmptyErrorNumber>();
    app.wait_for("role:spinbutton[Shards]").unwrap();
    app.wait(std::time::Duration::from_millis(50)).unwrap();
    assert_eq!(
        description(&app, "Shards").as_deref(),
        Some("One per disk.")
    );
    app.press("id:next").unwrap();
    app.wait_for("Too many shards.").unwrap();
    app.wait(std::time::Duration::from_millis(50)).unwrap();
    assert_eq!(
        description(&app, "Shards").as_deref(),
        Some("Too many shards.")
    );
    app.press("id:next").unwrap();
    app.wait(std::time::Duration::from_millis(50)).unwrap();
    assert_eq!(
        description(&app, "Shards").as_deref(),
        Some("One per disk.")
    );
}
