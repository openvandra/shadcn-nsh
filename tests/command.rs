//! shadcn's Command from Rust, headless: rows as data
//! filtered by the query, the highlight moved by the keys and kept as the
//! app's value, and the palette closed by Escape whatever the query.

use nsh_base::CommandItem;
use nsh_core::platform::{Idiom, Os};
use nsh_core::prelude::*;
use nsh_engine::EngineConfig;
use nsh_testing::Headless;
use shadcn_nsh::ui::{CommandDialogSize, command, command_dialog};

fn start<C: Component<Props = ()>>() -> Headless {
    let root = nsh_testing::windowed_root::<C>().tokens(shadcn_nsh::theme::snapshot_tokens());
    let mut config = EngineConfig::new(root);
    config.environment.idiom = Idiom::Desktop;
    config.environment.os = Os::MacOs;
    config.viewport = Size::new(px(800.0), px(600.0));
    Headless::start(config).expect("the engine starts")
}

fn items() -> Vec<CommandItem> {
    vec![
        CommandItem::new("calendar", "Calendar").group("Suggestions"),
        CommandItem::new("emoji", "Search emoji").group("Suggestions"),
        CommandItem::new("calculator", "Calculator")
            .group("Suggestions")
            .disabled(true),
        CommandItem::new("profile", "Profile")
            .group("Settings")
            .shortcut("mod+p"),
        CommandItem::new("settings", "Settings").group("Settings"),
    ]
}

#[component]
fn Palette() -> impl IntoElement {
    let value = signal(SharedString::from("emoji"));
    let chosen = signal(SharedString::default());
    view()
        .p_4()
        .gap_4()
        .child(
            command()
                .items(items())
                .empty_label("No commands found")
                .auto_focus(true)
                .search_accessibility_label(Some("Search commands".into()))
                .value(move || Some(value.get()))
                .on_value_change(move |v: &SharedString| value.set(v.clone()))
                .on_select(move |id: &SharedString| chosen.set(id.clone()))
                .on_cancel(move || chosen.set("cancelled".into()))
                .w(px(320.0)),
        )
        .child(text(move || format!("Value: {}", value.get())))
        .child(text(move || format!("Chosen: {}", chosen.get())))
}

#[test]
fn escape_delegates_without_resetting_the_standalone_filter() {
    let mut app = start::<Palette>();
    app.wait_for("role:option[Calendar]").unwrap();
    app.type_text("label:Search commands", "set").unwrap();
    app.wait_for("Value: settings").unwrap();
    app.press_key("escape").unwrap();
    app.wait_for("Chosen: cancelled").unwrap();
    assert_eq!(app.screen().count("role:option").unwrap(), 1);
}

#[test]
fn the_highlight_is_the_apps_value_and_return_chooses_it() {
    let mut app = start::<Palette>();
    app.wait_for("role:option[Calendar]").unwrap();
    app.wait_for("Value: emoji").unwrap();
    app.idle(std::time::Duration::from_millis(200)).unwrap();
    app.press_key("down").unwrap();
    app.wait_for("Value: profile").unwrap();
    app.press_key("enter").unwrap();
    app.wait_for("Chosen: profile").unwrap();
    app.type_text("label:Search commands", "set").unwrap();
    app.wait_for("Value: settings").unwrap();
    assert_eq!(app.screen().count("role:option").unwrap(), 1);
    assert_eq!(app.screen().count("text:Suggestions").unwrap(), 0);
}

#[component]
fn Dialog() -> impl IntoElement {
    let open = signal(true);
    view()
        .child(
            command_dialog()
                .open(move || Some(open.get()))
                .size(CommandDialogSize::Fixed)
                .test_id(Some("palette".into()))
                .on_open_change(move |o: &bool| open.set(*o))
                .child(
                    command()
                        .items(items())
                        .auto_focus(true)
                        .search_accessibility_label(Some("Search commands".into())),
                ),
        )
        .child(text(move || format!("Open: {}", open.get())))
}

#[test]
fn escape_closes_the_palette_whatever_the_query() {
    let mut app = start::<Dialog>();
    app.wait_for("role:dialog[Command Palette]").unwrap();
    let panel = app.screen().layout("id:palette").unwrap().unwrap();
    assert_eq!(panel.bounds.size.height.0, 512.0);
    assert_eq!(panel.bounds.size.width.0, 384.0);
    app.type_text("label:Search commands", "cal").unwrap();
    app.wait_for("role:option[Calendar]").unwrap();
    app.press_key("escape").unwrap();
    app.wait_for("Open: false").unwrap();
}

#[test]
fn shortcut_and_empty_state_follow_the_query() {
    let mut app = start::<Palette>();
    app.wait_for("⌘P").unwrap();
    app.type_text("label:Search commands", "zzzz").unwrap();
    app.wait_for("No commands found").unwrap();
    assert_eq!(app.screen().count("role:option").unwrap(), 0);
    app.clear("label:Search commands").unwrap();
    app.wait_for("⌘P").unwrap();
    assert_eq!(app.screen().count("text:No commands found").unwrap(), 0);
}
