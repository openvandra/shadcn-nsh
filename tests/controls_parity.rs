//! Parity regressions for shared controls: mixed checkbox indicator, desktop
//! dialog focus and backdrop blur, shared select menus and themed styles.

use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use std::time::Duration;

use nsh_core::element::ComponentBuilder;
use nsh_core::platform::{Idiom, Os};
use nsh_core::{Color, MountBatch, MountItem, NodeId, ViewStyle, prelude::*};
use nsh_engine::{EngineConfig, Root};
use nsh_testing::Headless;
use shadcn_nsh::ui;

#[derive(Default)]
struct Observed {
    styles: HashMap<NodeId, ViewStyle>,
    images: HashMap<NodeId, String>,
    input_colors: HashMap<NodeId, Color>,
}

fn observe(app: &mut Headless) -> Arc<Mutex<Observed>> {
    let state = Arc::new(Mutex::new(Observed::default()));
    let log = Arc::clone(&state);
    app.observe(move |_: &str, batch: &MountBatch| {
        let mut s = log.lock().unwrap();
        for item in &batch.items {
            match item {
                MountItem::ViewStyle { id, style } => {
                    s.styles.insert(*id, (**style).clone());
                }
                MountItem::Image {
                    id,
                    source: Some(source),
                    ..
                } => {
                    let svg = source
                        .data
                        .as_ref()
                        .map(|d| String::from_utf8_lossy(d.bytes()).into_owned())
                        .unwrap_or_else(|| source.uri.to_string());
                    s.images.insert(*id, svg);
                }
                MountItem::Input { id, config } => {
                    s.input_colors.insert(*id, config.style.color);
                }
                _ => {}
            }
        }
    });
    state
}

fn start<C: Component<Props = ()>>() -> (Headless, Arc<Mutex<Observed>>) {
    let root = Root::of::<C>().tokens(shadcn_nsh::theme::snapshot_tokens());
    let mut app = Headless::start(EngineConfig::new(root)).expect("the engine starts");
    let state = observe(&mut app);
    app.first_render().unwrap();
    (app, state)
}

fn start_windowed<C: Component<Props = ()>>(
    os: Os,
    idiom: Idiom,
) -> (Headless, Arc<Mutex<Observed>>) {
    let root = nsh_testing::windowed_root::<C>().tokens(shadcn_nsh::theme::snapshot_tokens());
    let mut config = EngineConfig::new(root);
    config.environment.os = os;
    config.environment.idiom = idiom;
    let mut app = Headless::start(config).expect("the engine starts");
    let state = observe(&mut app);
    app.first_render().unwrap();
    (app, state)
}

fn light_token(name: &str) -> Color {
    nsh_base::Theme::from_json(shadcn_nsh::theme::THEME_JSON)
        .expect("valid theme")
        .color(name)
        .unwrap_or_else(|| panic!("missing light token {name}"))
        .light
        .into()
}

#[component]
fn MixedCheckboxDemo() -> impl IntoElement {
    let checked = signal(false);
    let indeterminate = signal(true);
    view()
        .p_4()
        .gap_2()
        .child(
            ui::checkbox()
                .test_id("box")
                .accessibility_label("Select all")
                .checked(move || Some(checked.get()))
                .indeterminate(move || indeterminate.get()),
        )
        .child(
            ui::button()
                .test_id("to-checked")
                .on_press(move || {
                    indeterminate.set(false);
                    checked.set(true);
                })
                .child("Check"),
        )
        .child(
            ui::button()
                .test_id("to-unchecked")
                .on_press(move || {
                    indeterminate.set(false);
                    checked.set(false);
                })
                .child("Clear"),
        )
        .child(
            ui::button()
                .test_id("to-mixed")
                .on_press(move || {
                    indeterminate.set(true);
                    checked.set(false);
                })
                .child("Mixed"),
        )
}

fn image_inside(app: &Headless, holder_selector: &str) -> Option<NodeId> {
    let screen = app.screen();
    let holder = screen.layout(holder_selector).unwrap()?.bounds;
    screen
        .layout_nodes()
        .into_iter()
        .find(|n| {
            let o = n.bounds.origin;
            n.kind == nsh_core::ViewKind::Image
                && o.x >= holder.origin.x
                && o.x < holder.origin.x + holder.size.width
                && o.y >= holder.origin.y
                && o.y < holder.origin.y + holder.size.height
        })
        .map(|n| n.id)
}

#[test]
fn mixed_checkbox_renders_minus_indicator_and_switches_to_check() {
    let (mut app, seen) = start::<MixedCheckboxDemo>();
    app.wait_for("id:box").unwrap();

    // Indeterminate state: shows MinusSign (horizontal dash) in foreground tone.
    let mixed_img = image_inside(&app, "id:box").expect("mixed indicator image");
    let mixed_uri = seen
        .lock()
        .unwrap()
        .images
        .get(&mixed_img)
        .cloned()
        .expect("mixed image uri");
    assert!(
        mixed_uri.contains("M20%2012L4%2012") || mixed_uri.contains("M20 12L4 12"),
        "expected MinusSign SVG path for mixed checkbox, got: {mixed_uri}"
    );
    let fg = light_token("foreground");
    let primary_fg = light_token("primary-foreground");
    assert_eq!(
        seen.lock()
            .unwrap()
            .styles
            .get(&mixed_img)
            .and_then(|s| s.tint_color),
        Some(fg)
    );

    // Switch directly from mixed -> checked: switches to Tick02 in primary-foreground.
    app.press("id:to-checked").unwrap();
    let checked_img = image_inside(&app, "id:box").expect("checked indicator image");
    let checked_uri = seen
        .lock()
        .unwrap()
        .images
        .get(&checked_img)
        .cloned()
        .expect("checked image uri");
    assert!(
        checked_uri.contains("M5%2014L8.5%2017.5L19%206.5")
            || checked_uri.contains("M5 14L8.5 17.5L19 6.5"),
        "expected Tick02 SVG path for checked checkbox, got: {checked_uri}"
    );
    assert_eq!(
        seen.lock()
            .unwrap()
            .styles
            .get(&checked_img)
            .and_then(|s| s.tint_color),
        Some(primary_fg)
    );

    // Unchecked hides the indicator completely.
    app.press("id:to-unchecked").unwrap();
    assert_eq!(image_inside(&app, "id:box"), None);

    // Back to mixed restores the dash indicator.
    app.press("id:to-mixed").unwrap();
    let mixed_again = image_inside(&app, "id:box").expect("restored mixed indicator");
    let again_uri = seen
        .lock()
        .unwrap()
        .images
        .get(&mixed_again)
        .cloned()
        .expect("restored mixed uri");
    assert!(
        again_uri.contains("M20%2012L4%2012") || again_uri.contains("M20 12L4 12"),
        "expected MinusSign SVG path when returning to mixed, got: {again_uri}"
    );
}

#[component]
fn DialogBackdropAndFocusDemo() -> impl IntoElement {
    let explicit_target = element_ref();
    let explicit = signal(false);
    let open = signal(false);
    view()
        .p_4()
        .gap_2()
        .child(
            ui::button()
                .test_id("open-default")
                .on_press(move || {
                    explicit.set(false);
                    open.set(true);
                })
                .child("Open default"),
        )
        .child(
            ui::button()
                .test_id("open-explicit")
                .on_press(move || {
                    explicit.set(true);
                    open.set(true);
                })
                .child("Open explicit"),
        )
        .child(
            ui::dialog()
                .test_id("dlg")
                .open(move || Some(open.get()))
                .on_open_change(move |v: &bool| open.set(*v))
                .on_open(move || {
                    if explicit.get_untracked() {
                        explicit_target.focus();
                    }
                })
                .child(ui::dialog_header().child(ui::dialog_title().text("Settings")))
                .child(
                    ui::dialog_body()
                        .child(
                            ui::button()
                                .test_id("disabled-btn")
                                .disabled(true)
                                .child("Disabled"),
                        )
                        .child(ui::input().test_id("first-enabled"))
                        .child(
                            ui::input()
                                .test_id("second-enabled")
                                .element_ref(&explicit_target),
                        ),
                ),
        )
}

#[test]
fn dialog_focuses_first_enabled_control_and_honors_explicit_focus() {
    let (mut app, _seen) = start_windowed::<DialogBackdropAndFocusDemo>(Os::MacOs, Idiom::Desktop);
    app.wait_for("id:open-default").unwrap();
    app.press("id:open-default").unwrap();
    app.wait_for("id:first-enabled").unwrap();
    app.wait(Duration::from_millis(50)).unwrap();

    // Typing goes to the first enabled input (disabled button was skipped).
    app.press_key("a").unwrap();
    assert_eq!(
        app.screen().input_text("id:first-enabled").unwrap(),
        Some("a")
    );
    app.press("role:button[Close]").unwrap();
    app.wait_for_gone("id:first-enabled", Duration::from_secs(1))
        .unwrap();

    // Explicit focus in on_open is preserved.
    app.press("id:open-explicit").unwrap();
    app.wait_for("id:second-enabled").unwrap();
    app.wait(Duration::from_millis(50)).unwrap();
    app.press_key("z").unwrap();
    assert_eq!(
        app.screen().input_text("id:second-enabled").unwrap(),
        Some("z")
    );
}

#[test]
fn modal_backdrop_uses_blur_and_masks_only_on_macos() {
    for (os, idiom) in [(Os::MacOs, Idiom::Desktop), (Os::Ios, Idiom::Phone)] {
        let (mut app, seen) = start_windowed::<DialogBackdropAndFocusDemo>(os, idiom);
        app.wait_for("id:open-default").unwrap();
        app.press("id:open-default").unwrap();
        app.wait_for("id:dlg:backdrop").unwrap();
        let backdrop_id = app
            .screen()
            .press_target("id:dlg:backdrop")
            .unwrap()
            .expect("backdrop node");
        let style = seen
            .lock()
            .unwrap()
            .styles
            .get(&backdrop_id)
            .expect("backdrop style")
            .clone();
        assert_ne!(style.background_color, Color::TRANSPARENT);
        let effects = style.effects.as_ref().expect("backdrop effects");
        assert_eq!(nsh_core::blur_radius(&effects.backdrop_filters), px(4.0));
        assert_eq!(
            !effects.mask_images.is_empty(),
            os == Os::MacOs,
            "{os:?}: only macOS uses the opaque linear mask"
        );
    }
}

#[component]
fn CardButtonAndThemedControlsDemo() -> impl IntoElement {
    view()
        .w(px(360.0))
        .p_4()
        .gap_3()
        .child(
            ui::card().child(
                ui::card_content()
                    .child(ui::text().test_id("block-text").child("Card body text"))
                    .child(ui::button().test_id("card-btn").child("Save")),
            ),
        )
        .child(
            ui::alert()
                .test_id("alert")
                .child(ui::alert_title().child("Notice")),
        )
        .child(ui::input().test_id("text-input"))
        .child(ui::textarea().test_id("text-area"))
        .child(
            ui::tabs().default_value("long").child(
                ui::tabs_list()
                    .child(
                        ui::tabs_trigger()
                            .test_id("tab-short")
                            .value("short")
                            .child("A"),
                    )
                    .child(
                        ui::tabs_trigger()
                            .test_id("tab-long")
                            .value("long")
                            .child("Very long configuration label"),
                    ),
            ),
        )
}

#[test]
fn card_buttons_stay_compact_and_controls_use_theme_tokens() {
    let (mut app, seen) = start::<CardButtonAndThemedControlsDemo>();
    app.wait_for("id:card-btn").unwrap();
    let screen = app.screen();

    let card_btn = screen.layout("id:card-btn").unwrap().unwrap().bounds;
    assert!(
        card_btn.size.width.0 < 140.0,
        "card button should take intrinsic width, got {card_btn:?}"
    );

    let alert_id = screen.id("id:alert").unwrap();
    let border = light_token("border");
    assert_eq!(
        seen.lock()
            .unwrap()
            .styles
            .get(&alert_id)
            .map(|s| s.borders.colors),
        Some([border; 4])
    );

    let fg = light_token("foreground");
    for selector in ["id:text-input", "id:text-area"] {
        let id = screen.id(selector).unwrap();
        assert_eq!(
            seen.lock().unwrap().input_colors.get(&id).copied(),
            Some(fg),
            "{selector} should use foreground text color"
        );
    }

    let short_tab = screen.layout("id:tab-short").unwrap().unwrap().bounds;
    let long_tab = screen.layout("id:tab-long").unwrap().unwrap().bounds;
    assert!(
        long_tab.size.width.0 > short_tab.size.width.0 * 1.5,
        "tabs trigger should size from its label: short={short_tab:?}, long={long_tab:?}"
    );
}
