//! Headless Rust integration tests for the pure-Rust `shadcn-rs` example
//! (depends only on `shadcn-nsh`, `nsh-core`, and `nsh-base`).

use std::time::Duration;

use nsh_core::prelude::*;
use nsh_engine::EngineConfig;
use nsh_testing::Headless;

fn start() -> Headless {
    let root = nsh_engine::Root::of::<shadcn_rs::App>().tokens(shadcn::theme::snapshot_tokens());
    let mut config = EngineConfig::new(root);
    config.environment.idiom = nsh_core::platform::Idiom::Desktop;
    config.environment.os = nsh_core::platform::Os::MacOs;
    config.viewport = Size::new(px(920.0), px(660.0));
    Headless::start(config).expect("shadcn-rs starts")
}

#[test]
fn buttons_card_and_separator_count_and_reset_runs() {
    let mut app = start();
    app.wait_for("Acme Control Panel").unwrap();
    app.wait_for("Completed runs: 0").unwrap();

    app.press("id:run-acme").unwrap();
    app.press("id:run-acme").unwrap();
    app.wait_for("Completed runs: 2").unwrap();

    app.press("id:reset-runs").unwrap();
    app.wait_for("Completed runs: 0").unwrap();
}

#[test]
fn dialog_opens_confirms_and_closes() {
    let mut app = start();
    app.wait_for("id:open-deploy").unwrap();

    app.press("id:open-deploy").unwrap();
    app.wait_for("role:dialog[Deploy acme]").unwrap();

    app.press("id:deploy-confirm").unwrap();
    app.wait_for_gone("role:dialog[Deploy acme]", Duration::from_secs(1))
        .unwrap();
    app.wait_for("Deployed to linux-box").unwrap();
}

#[test]
fn tabs_switch_and_field_validates_email() {
    let mut app = start();
    app.wait_for("id:tab-form").unwrap();

    app.press("id:tab-form").unwrap();
    app.wait_for("id:email-input").unwrap();

    app.type_text("id:email-input", "sam").unwrap();
    app.wait_for("Enter a valid example.com email.").unwrap();

    app.type_text("id:email-input", "@example.com").unwrap();
    app.wait_for_gone("Enter a valid example.com email.", Duration::from_secs(1))
        .unwrap();
    app.wait_for("Recipient: sam@example.com").unwrap();

    app.press("id:tab-controls").unwrap();
    app.wait_for("id:run-acme").unwrap();
}

#[test]
fn direction_toggle_switches_between_ltr_and_rtl() {
    let mut app = start();
    app.wait_for("Direction: LTR").unwrap();

    app.press("id:toggle-direction").unwrap();
    app.wait_for("Direction: RTL").unwrap();

    app.press("id:toggle-direction").unwrap();
    app.wait_for("Direction: LTR").unwrap();
}
