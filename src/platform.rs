//! The platform's idiom as the app's JS sees it (tools/tsx2rs rules.md
//! 11.1, "The idiom JS sees"): nsh's `idiom()` and `is_desktop()`, unless
//! a part was told otherwise from JS or wrapped in [`IdiomProvider`]. A test's
//! module stand-in (`modules: { nsh: { platform } }`) reaches the app's JS
//! alone, so a headless iOS engine 820 points wide stays a phone to Rust while
//! the test's JS sees a tablet; a TSX face passes the idiom it sees on, the
//! part gives it to what it holds ([`see_idiom`]), and they read it here.
//! Generated modules import these in place of the prelude's; the ones that lay
//! out the app's shell import [`shell`]'s `idiom()`, which follows the window.

use nsh_core::{element::Idiom, prelude::*};

/// Whether the modal a part is in stands on the on-screen keyboard, the home
/// indicator under the keys. Provided by [`crate::popup::modal`]; read by
/// [`crate::style::pb_safe_or`].
#[derive(Clone, Copy)]
#[doc(hidden)]
pub struct OnKeyboard(
    /// Tracks whether the modal sits above the keyboard.
    pub Memo<bool>,
);

/// Device idiom override accepted by [`IdiomProvider`] (`"phone"`, `"pad"`, or `"desktop"`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, PropEnum)]
pub enum IdiomChoice {
    /// Phone idiom (`"phone"`).
    Phone,
    /// Tablet idiom (`"pad"`).
    Pad,
    /// Desktop idiom (`"desktop"`).
    #[default]
    Desktop,
}

impl IdiomChoice {
    /// Converts into `nsh_core::element::Idiom`.
    pub const fn to_idiom(self) -> Idiom {
        match self {
            Self::Phone => Idiom::Phone,
            Self::Pad => Idiom::Pad,
            Self::Desktop => Idiom::Desktop,
        }
    }

    /// Parses `"phone"`, `"pad"`, or `"desktop"`; unknown values return `None`.
    pub fn parse(name: &str) -> Option<Self> {
        match name {
            "phone" => Some(Self::Phone),
            "pad" => Some(Self::Pad),
            "desktop" => Some(Self::Desktop),
            _ => None,
        }
    }
}

/// The idiom given to a subtree by [`see_idiom`] or [`IdiomProvider`].
#[derive(Clone, Copy)]
enum SeenIdiom {
    /// Static override installed by [`see_idiom`].
    Fixed(Idiom),
    /// Reactive override installed by [`IdiomProvider`].
    Bound(Prop<IdiomChoice>),
}

impl SeenIdiom {
    fn get(self) -> Idiom {
        match self {
            Self::Fixed(idiom) => idiom,
            Self::Bound(prop) => prop.get().to_idiom(),
        }
    }
}

/// Returns the nearest ancestor [`see_idiom`] or [`IdiomProvider`] override,
/// or `None` when the subtree inherits the native host idiom directly.
pub(crate) fn seen_idiom() -> Option<Idiom> {
    use_context::<SeenIdiom>().map(SeenIdiom::get)
}

/// The kind of device: the override provided by [`see_idiom`] or
/// [`IdiomProvider`], else `nsh`'s native host idiom.
pub fn idiom() -> Idiom {
    seen_idiom().unwrap_or_else(nsh_core::prelude::idiom)
}

/// Whether it is a desktop: by the active override ([`see_idiom`] /
/// [`IdiomProvider`]), else `nsh`'s.
pub fn is_desktop() -> bool {
    match seen_idiom() {
        Some(current) => current == Idiom::Desktop,
        None => nsh_core::prelude::is_desktop(),
    }
}

/// The idiom the app's shell lays out for: the sidebar, the header, the main
/// area. What a finger or a popup needs stays [`idiom`]'s.
pub mod shell {
    use nsh_core::{
        element::Idiom,
        platform::{Os, SizeClass},
        prelude::*,
    };

    /// Where agentui's layout is no longer a phone's (`useIsMobile`), in points.
    const WIDE: f32 = 640.0;

    /// [`super::idiom`], but a tablet's while an iPhone's window is as roomy
    /// as one: a foldable's inner screen, regular both ways. An iPhone on
    /// its side is compact in height and stays a phone. Reactive: the screen
    /// changes as the phone opens, closes and turns.
    pub fn idiom() -> Idiom {
        let device = super::idiom();
        if device == Idiom::Phone
            && os() == Os::Ios
            && window().width.0 >= WIDE
            && horizontal_size_class() == SizeClass::Regular
            && vertical_size_class() == SizeClass::Regular
        {
            Idiom::Pad
        } else {
            device
        }
    }
}

/// Gives the idiom the app's JS sees (`platform.idiom`: `"phone"`, `"pad"`,
/// `"desktop"`) to what is made below the caller.
///
/// Installs a subtree override whenever `name` differs from the host idiom or
/// shadows an existing ancestor override (allowing an inner subtree to switch
/// back to the host's idiom). An unknown name changes nothing.
pub fn see_idiom(name: &str) {
    let Some(target) = IdiomChoice::parse(name).map(IdiomChoice::to_idiom) else {
        return;
    };
    if use_context::<SeenIdiom>().is_some() || nsh_core::prelude::idiom() != target {
        provide_context(SeenIdiom::Fixed(target));
    }
}

/// Props of [`IdiomProvider`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct IdiomProviderProps {
    /// Device idiom for the subtree (`"phone"`, `"pad"`, or `"desktop"`, default `"desktop"`).
    #[prop(default)]
    pub idiom: Prop<IdiomChoice>,
    /// Subtree content.
    pub children: Prop<Children>,
}

/// Provides a reactive device idiom (`"phone"`, `"pad"`, or `"desktop"`) to its
/// subtree so controls reading [`idiom()`] and [`shell::idiom()`] adapt live.
#[component]
pub fn IdiomProvider(props: IdiomProviderProps) -> impl IntoElement {
    provide_context(SeenIdiom::Bound(props.idiom));
    view().child(props.children)
}

#[cfg(test)]
mod tests {
    use super::*;
    use nsh_core::platform::Os;
    use nsh_engine::EngineConfig;
    use nsh_testing::Headless;

    fn label_of(idiom: Idiom) -> &'static str {
        match idiom {
            Idiom::Phone => "phone",
            Idiom::Pad => "pad",
            Idiom::Desktop => "desktop",
            Idiom::Mac => "mac",
            Idiom::Tv => "tv",
            Idiom::Terminal => "terminal",
        }
    }

    #[component]
    fn NestedSeeIdiomInner() -> impl IntoElement {
        see_idiom("desktop");
        view().child(text(move || {
            format!("inner={} desktop={}", label_of(idiom()), is_desktop())
        }))
    }

    #[component]
    fn NestedSeeIdiomOuter() -> impl IntoElement {
        see_idiom("phone");
        see_idiom("unknown-device");
        view()
            .child(text(move || {
                format!("outer={} desktop={}", label_of(idiom()), is_desktop())
            }))
            .child(nested_see_idiom_inner())
    }

    #[test]
    fn see_idiom_restores_host_idiom_inside_nested_override() {
        let root = nsh_testing::windowed_root::<NestedSeeIdiomOuter>()
            .tokens(crate::theme::snapshot_tokens());
        let mut config = EngineConfig::new(root);
        config.environment.idiom = Idiom::Desktop;
        config.environment.os = Os::MacOs;
        let mut app = Headless::start(config).expect("headless engine starts");

        app.wait_for("outer=phone desktop=false").unwrap();
        app.wait_for("inner=desktop desktop=true").unwrap();
    }

    #[derive(Debug, Clone, PartialEq, Props)]
    struct ReactiveReaderProps {
        prefix: Prop<SharedString>,
    }

    #[component]
    fn ReactiveReader(props: ReactiveReaderProps) -> impl IntoElement {
        view().child(text(move || {
            format!(
                "{}={} desktop={}",
                props.prefix.get(),
                label_of(idiom()),
                is_desktop(),
            )
        }))
    }

    #[component]
    fn ReactiveIdiomDemo() -> impl IntoElement {
        let mode = signal(IdiomChoice::Desktop);
        view()
            .child(
                nsh_base::button()
                    .test_id("to-phone")
                    .on_press(move || mode.set(IdiomChoice::Phone))
                    .child("Phone"),
            )
            .child(
                nsh_base::button()
                    .test_id("to-pad")
                    .on_press(move || mode.set(IdiomChoice::Pad))
                    .child("Pad"),
            )
            .child(
                idiom_provider()
                    .idiom(move || mode.get())
                    .child(reactive_reader().prefix("outer"))
                    .child(
                        idiom_provider()
                            .idiom(IdiomChoice::Desktop)
                            .child(reactive_reader().prefix("pinned")),
                    ),
            )
    }

    #[test]
    fn idiom_provider_updates_reactively_and_supports_nested_desktop_restore() {
        let root = nsh_testing::windowed_root::<ReactiveIdiomDemo>()
            .tokens(crate::theme::snapshot_tokens());
        let mut config = EngineConfig::new(root);
        config.environment.idiom = Idiom::Desktop;
        config.environment.os = Os::MacOs;
        let mut app = Headless::start(config).expect("headless engine starts");

        app.wait_for("outer=desktop desktop=true").unwrap();
        app.wait_for("pinned=desktop desktop=true").unwrap();

        app.press("id:to-phone").unwrap();
        app.wait_for("outer=phone desktop=false").unwrap();
        app.wait_for("pinned=desktop desktop=true").unwrap();

        app.press("id:to-pad").unwrap();
        app.wait_for("outer=pad desktop=false").unwrap();
        app.wait_for("pinned=desktop desktop=true").unwrap();
    }
}
