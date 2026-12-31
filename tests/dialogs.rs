//! Dialog and alert dismissal, sheet and drawer callbacks.

use std::time::Duration;

use nsh_core::platform::{Idiom, Os};
use nsh_core::prelude::*;
use nsh_engine::EngineConfig;
use nsh_testing::Headless;
use shadcn_nsh::ui;

fn start<C: Component<Props = ()>>() -> Headless {
    let root = nsh_testing::windowed_root::<C>().tokens(shadcn_nsh::theme::snapshot_tokens());
    let mut config = EngineConfig::new(root);
    config.environment.idiom = Idiom::Desktop;
    config.environment.os = Os::MacOs;
    Headless::start(config).expect("the engine starts")
}

#[component]
fn Dialogs() -> impl IntoElement {
    let changes = signal(0_u32);
    view()
        .p_4()
        .gap_2()
        .child(
            ui::dialog()
                .test_id("rename-dialog")
                .on_open_change(move |_: &bool| changes.update(|count| *count += 1))
                .trigger(nsh_base::button().test_id("rename").child(text("Rename")))
                .child(
                    ui::dialog_header()
                        .child(ui::dialog_title().text("Rename item"))
                        .child(ui::dialog_description().text("Choose a new name.")),
                )
                .child(ui::dialog_body().child(text("Body text")))
                .child(
                    ui::dialog_footer().child(
                        ui::dialog_close()
                            .render(nsh_base::button().test_id("done").child(text("Done"))),
                    ),
                ),
        )
        .child(
            ui::alert_dialog()
                .test_id("confirm")
                .on_open_change(move |_: &bool| changes.update(|count| *count += 1))
                .trigger(nsh_base::button().test_id("delete").child(text("Delete")))
                .child(
                    ui::alert_dialog_header()
                        .child(ui::alert_dialog_title().text("Delete file?"))
                        .child(ui::alert_dialog_description().text("This cannot be undone.")),
                )
                .child(
                    ui::alert_dialog_footer()
                        .child(ui::alert_dialog_cancel().child(text("Cancel")))
                        .child(ui::alert_dialog_action().child(text("Delete file"))),
                ),
        )
        .child(text(move || format!("Changes: {}", changes.get())))
}

#[component]
fn SheetAndDrawer() -> impl IntoElement {
    let changes = signal(0_u32);
    view()
        .child(
            ui::sheet()
                .test_id("sheet")
                .on_open_change(move |_: &bool| changes.update(|count| *count += 1))
                .trigger(nsh_base::button().test_id("open-sheet").child("Open sheet"))
                .child(ui::sheet_title().text("Sheet title"))
                .child(ui::sheet_description().text("Sheet description"))
                .child(ui::sheet_close().child("Close sheet")),
        )
        .child(
            ui::drawer()
                .test_id("drawer")
                .on_open_change(move |_: &bool| changes.update(|count| *count += 1))
                .trigger(
                    nsh_base::button()
                        .test_id("open-drawer")
                        .child("Open drawer"),
                )
                .child(ui::drawer_title().text("Drawer title"))
                .child(ui::drawer_description().text("Drawer description"))
                .child(ui::drawer_close().child("Close drawer")),
        )
        .child(text(move || format!("Layer changes: {}", changes.get())))
}

#[test]
fn sheet_and_drawer_close_through_their_callbacks() {
    let mut app = start::<SheetAndDrawer>();
    app.wait_for("id:open-sheet").unwrap();
    app.press("id:open-sheet").unwrap();
    app.wait_for("Sheet title").unwrap();
    app.press("text:Close sheet").unwrap();
    app.wait_for_gone("text:Sheet title", Duration::from_secs(1))
        .unwrap();
    app.press("id:open-drawer").unwrap();
    app.wait_for("Drawer title").unwrap();
    app.press("text:Close drawer").unwrap();
    app.wait_for_gone("text:Drawer title", Duration::from_secs(1))
        .unwrap();
    app.wait_for("Layer changes: 4").unwrap();
}

#[test]
fn a_dialog_is_named_described_and_made_while_open() {
    let mut app = start::<Dialogs>();
    app.wait_for("id:rename").unwrap();
    assert_eq!(
        app.screen().count("text:Body text").unwrap(),
        0,
        "closed, its content is not made"
    );
    app.press("id:rename").unwrap();
    app.wait_for("role:dialog[Rename item]").unwrap();
    app.wait(Duration::from_millis(50)).unwrap();
    let dialog = app
        .screen()
        .accessibility(Some("role:dialog[Rename item]"))
        .unwrap()
        .unwrap();
    assert_eq!(dialog.description.as_deref(), Some("Choose a new name."));
    assert_eq!(app.screen().count("text:Body text").unwrap(), 1);
    assert_eq!(
        app.screen().count("role:button[Close]").unwrap(),
        1,
        "shadcn's close button"
    );
    app.press_key("escape").unwrap();
    app.wait_for_gone("role:dialog[Rename item]", Duration::from_secs(1))
        .unwrap();
    assert_eq!(app.screen().count("text:Body text").unwrap(), 0);
}

#[test]
fn explicit_and_builtin_close_buttons_each_dismiss_once() {
    let mut app = start::<Dialogs>();
    app.wait_for("id:rename").unwrap();
    app.press("id:rename").unwrap();
    app.wait_for("role:dialog[Rename item]").unwrap();
    app.press("id:done").unwrap();
    app.wait_for_gone("role:dialog[Rename item]", Duration::from_secs(1))
        .unwrap();
    app.press("id:rename").unwrap();
    app.wait_for("role:dialog[Rename item]").unwrap();
    app.press("role:button[Close]").unwrap();
    app.wait_for_gone("role:dialog[Rename item]", Duration::from_secs(1))
        .unwrap();
    app.wait_for("Changes: 4").unwrap();
}

#[test]
fn a_press_on_the_backdrop_closes_a_dialog() {
    let mut app = start::<Dialogs>();
    app.wait_for("id:rename").unwrap();
    app.press("id:rename").unwrap();
    app.wait_for("role:dialog[Rename item]").unwrap();
    app.press_at("id:rename-dialog:backdrop", point(px(4.0), px(4.0)))
        .unwrap();
    app.wait_for_gone("role:dialog[Rename item]", Duration::from_secs(1))
        .unwrap();
}

#[test]
fn an_alert_dialog_stays_on_a_press_outside() {
    let mut app = start::<Dialogs>();
    app.wait_for("id:delete").unwrap();
    app.press("id:delete").unwrap();
    app.wait_for("role:alertdialog[Delete file?]").unwrap();
    let alert = app
        .screen()
        .accessibility(Some("role:alertdialog"))
        .unwrap()
        .unwrap();
    assert_eq!(alert.description.as_deref(), Some("This cannot be undone."));
    app.press_at("id:confirm:backdrop", point(px(4.0), px(4.0)))
        .unwrap();
    app.wait(Duration::from_millis(50)).unwrap();
    assert_eq!(
        app.screen()
            .count("role:alertdialog[Delete file?]")
            .unwrap(),
        1
    );
    app.press("role:button[Cancel]").unwrap();
    app.wait_for_gone("role:alertdialog[Delete file?]", Duration::from_secs(1))
        .unwrap();
    app.wait_for("Changes: 2").unwrap();
}
