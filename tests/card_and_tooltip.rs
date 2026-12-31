//! Compound card layout, pointer hints and reduced motion.

use std::time::{Duration, SystemTime};

use nsh_core::element::ComponentBuilder;
use nsh_core::platform::{Idiom, Os};
use nsh_core::prelude::*;
use nsh_engine::EngineConfig;
use nsh_testing::Headless;
use shadcn_nsh::ui;

fn start<Demo: Component<Props = ()>>(reduced: bool) -> Headless {
    let root = nsh_testing::windowed_root::<Demo>().tokens(shadcn_nsh::theme::snapshot_tokens());
    let mut config = EngineConfig::new(root);
    config.environment.idiom = Idiom::Desktop;
    config.environment.os = Os::MacOs;
    config.environment.reduce_motion = reduced;
    config.clock = nsh_core::time::Clock::manual(SystemTime::UNIX_EPOCH);
    config.viewport = Size::new(px(720.0), px(480.0));
    Headless::start(config).unwrap()
}

#[component]
fn CardDemo() -> impl IntoElement {
    let small = signal(false);
    let reviews = signal(0_u32);
    view().p_4().child(
        ui::card()
            .size(move || {
                if small.get() {
                    ui::CardSize::Sm
                } else {
                    ui::CardSize::Default
                }
            })
            .child(
                ui::card_header()
                    .child(ui::card_title().child("Acme release"))
                    .child(ui::card_description().child("Checks from linux-box"))
                    .child(
                        ui::card_action().child(
                            ui::button()
                                .test_id("resize")
                                .on_press(move || small.update(|value| *value = !*value))
                                .child("Resize"),
                        ),
                    ),
            )
            .child(
                ui::card_content().test_id("content").child(
                    view()
                        .test_id("status")
                        .child(text(move || format!("Reviews: {}", reviews.get()))),
                ),
            )
            .child(
                ui::card_footer().child(
                    ui::button()
                        .test_id("review")
                        .on_press(move || reviews.update(|count| *count += 1))
                        .child("Review"),
                ),
            ),
    )
}

#[test]
fn card_parts_follow_size_and_preserve_footer_actions() {
    let mut app = start::<CardDemo>(false);
    app.wait_for("Acme release").unwrap();
    app.wait_for("Checks from linux-box").unwrap();
    for (reviews, inset) in [(1, 16.0), (2, 12.0), (3, 16.0)] {
        {
            let screen = app.screen();
            let content = screen.layout("id:content").unwrap().unwrap().bounds;
            let status = screen.layout("id:status").unwrap().unwrap().bounds;
            let review = screen.layout("id:review").unwrap().unwrap().bounds;
            assert_eq!(status.origin.x - content.origin.x, px(inset));
            assert_eq!(review.size.height, px(32.0));
        }
        app.press("id:review").unwrap();
        app.wait_for(&format!("Reviews: {reviews}")).unwrap();
        app.press("id:resize").unwrap();
    }
}

#[component]
fn HoverHints() -> impl IntoElement {
    view()
        .p_4()
        .gap_4()
        .child(
            ui::button()
                .test_id("help")
                .tooltip(ui::tooltip().child("Shortcut"))
                .child("Help"),
        )
        .child(
            ui::button()
                .test_id("other")
                .tooltip(ui::tooltip().disabled(true).child("Hidden hint"))
                .child("Other"),
        )
}

#[test]
fn moving_the_pointer_dismisses_the_hint_and_allows_reopening() {
    let mut app = start::<HoverHints>(false);
    app.wait_for("id:help").unwrap();
    assert_eq!(app.screen().count("text:Shortcut").unwrap(), 0);
    app.hover("id:help").unwrap();
    app.wait_for("Shortcut").unwrap();
    app.hover("id:other").unwrap();
    app.wait_for_gone("text:Shortcut", Duration::from_secs(1))
        .unwrap();
    assert_eq!(app.screen().count("text:Hidden hint").unwrap(), 0);
    app.hover("id:help").unwrap();
    app.wait_for("Shortcut").unwrap();
}

#[component]
fn TimedHint() -> impl IntoElement {
    let open = signal(true);
    set_timeout(Duration::from_millis(400), move || open.set(false));
    view()
        .p_4()
        .child(text(move || if open.get() { "Open" } else { "Closing" }))
        .child(
            view().child(text("Anchor")).tooltip(
                ui::tooltip()
                    .open(move || Some(open.get()))
                    .child(text("Hint words")),
            ),
        )
}

#[test]
fn only_animated_hints_remain_mounted_during_exit() {
    for reduced in [false, true] {
        let mut app = start::<TimedHint>(reduced);
        app.wait_for("Hint words").unwrap();
        app.wait_for("Closing").unwrap();
        app.wait(Duration::from_millis(40)).unwrap();
        assert_eq!(
            app.screen().count("text:Hint words").unwrap(),
            if reduced { 0 } else { 1 }
        );
        app.wait_for_gone("text:Hint words", Duration::from_secs(1))
            .unwrap();
    }
}
