//! Textarea from Rust, headless: label association, typing, controlled & uncontrolled
//! values, ref focus/clear methods, disabled rejection, and invalid border tone.

use std::collections::HashMap;
use std::sync::{Arc, Mutex};

use nsh_core::element::ComponentBuilder;
use nsh_core::prelude::*;
use nsh_core::{MountItem, NodeId};
use nsh_engine::{EngineConfig, Root};
use nsh_testing::Headless;
use shadcn_nsh::ui;

fn start<C: Component<Props = ()>>() -> Headless {
    let root = Root::of::<C>().tokens(shadcn_nsh::theme::snapshot_tokens());
    Headless::start(EngineConfig::new(root)).expect("the engine starts")
}

#[test]
fn marking_notes_invalid_changes_the_unfocused_border() {
    let mut app = start::<Notes>();
    let styles: Arc<Mutex<HashMap<NodeId, nsh_core::ViewStyle>>> = Arc::default();
    let observed = Arc::clone(&styles);
    app.observe(move |_, batch| {
        for item in &batch.items {
            if let MountItem::ViewStyle { id, style } = item {
                observed.lock().unwrap().insert(*id, (**style).clone());
            }
        }
    });
    app.wait_for("id:notes").unwrap();
    let notes = app
        .screen()
        .layout_nodes()
        .into_iter()
        .find(|node| node.test_id.as_deref() == Some("notes"))
        .unwrap()
        .id;
    let border = || styles.lock().unwrap()[&notes].borders.colors;
    let normal = border();
    app.press("id:flag").unwrap();
    app.settle();
    assert_ne!(border(), normal);
}

#[component]
fn Notes() -> impl IntoElement {
    let notes = signal(SharedString::from(""));
    let invalid = signal(false);
    let area = component_ref::<ui::Textarea>();
    view()
        .w(px(360.0))
        .p_4()
        .gap_3()
        .child(
            ui::label()
                .html_for(Some("notes-field".into()))
                .text(Some("Release notes".into())),
        )
        .child(
            ui::textarea()
                .component_ref(&area)
                .test_id("notes")
                .id(Some("notes-field".into()))
                .placeholder(Some("Summarize changes".into()))
                .invalid(move || invalid.get())
                .on_change(move |v: &SharedString| notes.set(v.clone())),
        )
        .child(
            ui::textarea()
                .test_id("locked")
                .default_value("Immutable")
                .disabled(true),
        )
        .child(
            ui::textarea()
                .test_id("readonly")
                .default_value("Read only")
                .read_only(true),
        )
        .child(
            ui::button()
                .test_id("clear")
                .on_press(move || {
                    if let Some(m) = area.api::<shadcn_nsh::text_input::TextInputMethods>() {
                        m.clear();
                    }
                    notes.set("".into());
                })
                .child("Clear"),
        )
        .child(
            ui::button()
                .test_id("flag")
                .on_press(move || invalid.set(true))
                .child("Flag invalid"),
        )
        .child(text(move || {
            SharedString::from(format!("Saved: {}", notes.get()))
        }))
}

#[test]
fn textarea_accepts_typing_associates_label_clears_via_ref_and_blocks_disabled() {
    let mut app = start::<Notes>();
    app.wait_for("Summarize changes").unwrap();

    let a11y = app
        .screen()
        .accessibility(Some("id:notes"))
        .unwrap()
        .expect("notes textarea");
    assert_eq!(a11y.name, "Release notes");

    app.type_text("id:notes", "Ship acme v2").unwrap();
    app.wait_for("Saved: Ship acme v2").unwrap();
    assert_eq!(app.screen().count("text:Summarize changes").unwrap(), 0);
    assert_eq!(
        app.screen().input_text("id:notes").unwrap(),
        Some("Ship acme v2")
    );

    app.press("id:clear").unwrap();
    app.wait_for("Summarize changes").unwrap();
    assert_eq!(app.screen().input_text("id:notes").unwrap(), Some(""));

    assert!(!app.screen().enabled("id:locked").unwrap());
    assert_eq!(
        app.screen().input_text("id:locked").unwrap(),
        Some("Immutable")
    );
    let _ = app.type_text("id:readonly", "nope");
    assert_eq!(
        app.screen().input_text("id:readonly").unwrap(),
        Some("Read only")
    );

    app.press("id:flag").unwrap();
    app.type_text("id:notes", "Fixed").unwrap();
    app.wait_for("Saved: Fixed").unwrap();
}
