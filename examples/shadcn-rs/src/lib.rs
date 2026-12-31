//! Pure-Rust base-layer example built directly on `shadcn-nsh`, `nsh-core`,
//! and `nsh-base` — zero `agentui-nsh`, zero TSX, and zero JavaScript runtime.

use nsh_core::{element::ComponentBuilder, prelude::*};
use shadcn::ui::{
    self, BadgeVariant, ButtonSize, ButtonVariant, CardSize, Direction, FieldErrorItem, IconName,
    SeparatorOrientation, TabsListVariant, TextSize, TextTone, TextWeight,
};

/// Exports [`App`] as the Rust root for `nsh run`, `nsh test`, and `nsh package`.
#[native_module("shadcn-rs")]
fn native(registry: &mut Registry) {
    registry.register::<App>();
}

/// Pure-Rust base control showcase exercising `Separator`, `Button`, `Card`,
/// `Dialog`, `Field`, `Tabs`, `Badge`, `Icon`, `Input`, and `DirectionProvider`.
#[component]
pub fn App() -> impl IntoElement {
    let runs = signal(0_u32);
    let dialog_open = signal(false);
    let status = signal(SharedString::from("Idle on linux-box"));
    let direction = signal(Direction::Ltr);
    let host = signal(SharedString::from("linux-box"));
    let email = signal(SharedString::default());

    let email_invalid = computed(move || {
        let current = email.get();
        !current.is_empty() && !current.contains('@')
    });

    nsh_core::element::desktop::window()
        .id("main")
        .title("Acme Base Controls")
        .default_size(Size::new(px(920.0), px(660.0)))
        .content(move || {
            view().size_full().p_6().gap_4().child(
                ui::direction_provider()
                    .direction(move || direction.get())
                    .child(
                        view()
                            .w_full()
                            .max_w(px(720.0))
                            .mx(Length::Auto)
                            .gap_4()
                            .child(
                                view()
                                    .flex_row()
                                    .items_center()
                                    .justify_between()
                                    .gap_2()
                                    .child(
                                        view()
                                            .flex_row()
                                            .items_center()
                                            .gap_2()
                                            .child(
                                                ui::text()
                                                    .size(TextSize::Md)
                                                    .weight(TextWeight::Semibold)
                                                    .child("Acme Control Panel"),
                                            )
                                            .child(
                                                ui::badge()
                                                    .variant(BadgeVariant::Secondary)
                                                    .child("shadcn-nsh"),
                                            ),
                                    )
                                    .child(
                                        ui::button()
                                            .test_id("toggle-direction")
                                            .variant(ButtonVariant::Outline)
                                            .size(ButtonSize::Sm)
                                            .on_press(move || {
                                                direction.update(|d| {
                                                    *d = match *d {
                                                        Direction::Ltr => Direction::Rtl,
                                                        Direction::Rtl => Direction::Ltr,
                                                    };
                                                });
                                            })
                                            .child(text(move || match direction.get() {
                                                Direction::Ltr => "Direction: LTR",
                                                Direction::Rtl => "Direction: RTL",
                                            })),
                                    ),
                            )
                            .child(ui::separator())
                            .child(
                                view()
                                    .flex_row()
                                    .items_center()
                                    .gap_2()
                                    .child(ui::text().size(TextSize::Xs).tone(TextTone::Muted).child("sam"))
                                    .child(
                                        ui::separator()
                                            .orientation(SeparatorOrientation::Vertical),
                                    )
                                    .child(
                                        ui::text()
                                            .size(TextSize::Xs)
                                            .tone(TextTone::Muted)
                                            .child("~/code/app"),
                                    )
                                    .child(
                                        ui::separator()
                                            .orientation(SeparatorOrientation::Vertical),
                                    )
                                    .child(
                                        ui::text()
                                            .size(TextSize::Xs)
                                            .tone(TextTone::Muted)
                                            .child(text(move || status.get())),
                                    ),
                            )
                            .child(
                                ui::card()
                                    .size(CardSize::Default)
                                    .child(
                                        ui::card_header()
                                            .child(ui::card_title().child("Workspace Controls"))
                                            .child(
                                                ui::card_description()
                                                    .child("Pure Rust UI built without agentui-nsh."),
                                            ),
                                    )
                                    .child(
                                        ui::card_content().child(
                                            ui::tabs()
                                                .default_value("controls")
                                                .child(
                                                    ui::tabs_list()
                                                        .variant(TabsListVariant::Line)
                                                        .rule(true)
                                                        .accessibility_label("Workspace sections")
                                                        .child(
                                                            ui::tabs_trigger()
                                                                .test_id("tab-controls")
                                                                .value("controls")
                                                                .child("Controls"),
                                                        )
                                                        .child(
                                                            ui::tabs_trigger()
                                                                .test_id("tab-form")
                                                                .value("form")
                                                                .child("Form"),
                                                        ),
                                                )
                                                .child(
                                                    ui::tabs_content().value("controls").child(
                                                        view()
                                                            .pt_3()
                                                            .gap_3()
                                                            .child(
                                                                view()
                                                                    .flex_row()
                                                                    .items_center()
                                                                    .gap_2()
                                                                    .child(
                                                                        ui::button()
                                                                            .test_id("run-acme")
                                                                            .child(
                                                                                ui::icon().name(
                                                                                    IconName::Add01,
                                                                                ),
                                                                            )
                                                                            .child("Run acme")
                                                                            .on_press(move || {
                                                                                runs.update(|n| {
                                                                                    *n += 1;
                                                                                });
                                                                            }),
                                                                    )
                                                                    .child(
                                                                        ui::button()
                                                                            .test_id("open-deploy")
                                                                            .variant(
                                                                                ButtonVariant::Outline,
                                                                            )
                                                                            .child("Deploy")
                                                                            .on_press(move || {
                                                                                dialog_open
                                                                                    .set(true);
                                                                            }),
                                                                    )
                                                                    .child(
                                                                        ui::button()
                                                                            .test_id("reset-runs")
                                                                            .variant(
                                                                                ButtonVariant::Secondary,
                                                                            )
                                                                            .size(ButtonSize::Sm)
                                                                            .child("Reset")
                                                                            .on_press(move || {
                                                                                runs.set(0);
                                                                            }),
                                                                    ),
                                                            )
                                                            .child(ui::text().child(text(
                                                                move || {
                                                                    format!(
                                                                        "Completed runs: {}",
                                                                        runs.get()
                                                                    )
                                                                },
                                                            ))),
                                                    ),
                                                )
                                                .child(
                                                    ui::tabs_content().value("form").child(
                                                        view().pt_3().child(
                                                            ui::field_group()
                                                                .child(
                                                                    ui::field()
                                                                        .child(
                                                                            ui::field_label()
                                                                                .html_for("acme-host")
                                                                                .text("Target host"),
                                                                        )
                                                                        .child(
                                                                            ui::input()
                                                                                .test_id("host-input")
                                                                                .id("acme-host")
                                                                                .value(move || {
                                                                                    Some(host.get())
                                                                                })
                                                                                .on_value_change(
                                                                                    move |v: &SharedString| {
                                                                                        host.set(
                                                                                            v.clone(),
                                                                                        );
                                                                                    },
                                                                                ),
                                                                        )
                                                                        .child(
                                                                            ui::field_description()
                                                                                .child(
                                                                                    "Host running acme jobs.",
                                                                                ),
                                                                        ),
                                                                )
                                                                .child(
                                                                    ui::field()
                                                                        .invalid(move || {
                                                                            email_invalid.get()
                                                                        })
                                                                        .child(
                                                                            ui::field_label()
                                                                                .html_for(
                                                                                    "acme-email",
                                                                                )
                                                                                .text(
                                                                                    "Contact email",
                                                                                ),
                                                                        )
                                                                        .child(
                                                                            ui::input()
                                                                                .test_id(
                                                                                    "email-input",
                                                                                )
                                                                                .id("acme-email")
                                                                                .placeholder(
                                                                                    "sam@example.com",
                                                                                )
                                                                                .invalid(move || {
                                                                                    email_invalid
                                                                                        .get()
                                                                                })
                                                                                .value(move || {
                                                                                    Some(
                                                                                        email.get(),
                                                                                    )
                                                                                })
                                                                                .on_value_change(
                                                                                    move |v: &SharedString| {
                                                                                        email.set(
                                                                                            v.clone(),
                                                                                        );
                                                                                    },
                                                                                ),
                                                                        )
                                                                        .child(
                                                                            ui::field_error()
                                                                                .errors(move || {
                                                                                    if email_invalid
                                                                                        .get()
                                                                                    {
                                                                                        vec![FieldErrorItem {
                                                                                            message: Some(
                                                                                                "Enter a valid example.com email."
                                                                                                    .into(),
                                                                                            ),
                                                                                        }]
                                                                                    } else {
                                                                                        Vec::new()
                                                                                    }
                                                                                }),
                                                                        )
                                                                        .child(
                                                                            ui::text()
                                                                                .size(TextSize::Xs)
                                                                                .tone(
                                                                                    TextTone::Muted,
                                                                                )
                                                                                .child(text(
                                                                                    move || {
                                                                                        format!(
                                                                                            "Recipient: {}",
                                                                                            email.get()
                                                                                        )
                                                                                    },
                                                                                )),
                                                                        ),
                                                                ),
                                                        ),
                                                    ),
                                                ),
                                        ),
                                    )
                                    .child(
                                        ui::card_footer().child(
                                            ui::text()
                                                .size(TextSize::Xs)
                                                .tone(TextTone::Muted)
                                                .child("https://example.com/acme"),
                                        ),
                                    ),
                            )
                            .child(
                                ui::dialog()
                                    .test_id("deploy-dialog")
                                    .open(move || Some(dialog_open.get()))
                                    .on_open_change(move |v: &bool| dialog_open.set(*v))
                                    .child(
                                        ui::dialog_header()
                                            .child(ui::dialog_title().text("Deploy acme"))
                                            .child(
                                                ui::dialog_description().text(
                                                    "Push ~/code/app to linux-box for sam.",
                                                ),
                                            ),
                                    )
                                    .child(
                                        ui::dialog_body().child(
                                            ui::text()
                                                .child("All tokens come from the single app theme."),
                                        ),
                                    )
                                    .child(
                                        ui::dialog_footer()
                                            .child(
                                                ui::button()
                                                    .test_id("deploy-cancel")
                                                    .variant(ButtonVariant::Outline)
                                                    .child("Cancel")
                                                    .on_press(move || dialog_open.set(false)),
                                            )
                                            .child(
                                                ui::button()
                                                    .test_id("deploy-confirm")
                                                    .child("Confirm")
                                                    .on_press(move || {
                                                        status.set("Deployed to linux-box".into());
                                                        dialog_open.set(false);
                                                    }),
                                            ),
                                    ),
                            ),
                    ),
            )
        })
}
