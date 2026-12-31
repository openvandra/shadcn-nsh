//! The library's scroll containers: nsh's `scroll()` and `virtual_list()`,
//! which let a tap reach what is under it while the software keyboard is up,
//! except while a message is being typed.
//!
//! By default a tap in an nsh scroll view only puts the keyboard away
//! ([`KeyboardTaps::Never`]): with a field focused, a button in the page
//! needs a second tap. These start as [`KeyboardTaps::Handled`]: a button acts
//! on the first tap, and a tap on empty space still puts the keyboard away.
//! Of nested ones, iOS asks the innermost under the finger and Android the
//! outermost, so each one is made here, and an app that puts a component in a
//! scroll view of its own sets `Handled` on that one too. A later
//! `.keyboard_taps(..)` on the element replaces the default.
//!
//! While a composer's field has the software keyboard ([`typing`]) a tap
//! outside the composer only puts the keyboard away: the library's own page
//! views are [`page_scroll`] and [`page_list`], which turn `Never`, and chrome
//! that does not scroll is a [`shield`]. The lists the composer and popups
//! open ([`popup_scroll`]) stay `Handled`, as do an app's [`scroll`]s: their
//! `.keyboard_taps(..)` stays the app's to set, which a bound value would
//! override.

use std::{cell::Cell, rc::Rc};

use nsh_core::{
    TouchEvent, TouchPhase,
    element::{Idiom, Scroll, VirtualList},
    prelude::*,
};

/// A keyboard lower than this is a hardware keyboard's bar of shortcuts.
const SOFT_KEYBOARD: f32 = 100.0;

/// How many composer fields have the focus.
#[derive(Clone, Default)]
struct TypingFields(usize);

/// Whether a composer's field has the software keyboard.
#[doc(hidden)]
pub fn typing() -> bool {
    keyboard_height().0 > SOFT_KEYBOARD && global::<TypingFields>().with(|f| f.0 > 0)
}

/// Counts a composer's field while `focused` says it has the focus.
#[doc(hidden)]
pub fn typing_field(focused: impl Fn() -> bool + 'static) {
    let fields = global::<TypingFields>();
    // Not `stored`: the cleanup may run after the scope's values are gone.
    let held = Rc::new(Cell::new(false));
    let now = held.clone();
    effect(move || {
        let on = focused();
        if now.replace(on) != on {
            fields.update(|f| f.0 = if on { f.0 + 1 } else { f.0.saturating_sub(1) });
            crate::text_input::set_focused(on);
        }
    });
    cleanup(move || {
        if held.get() {
            fields.update(|f| f.0 = f.0.saturating_sub(1));
            crate::text_input::set_focused(false);
        }
    });
}

/// Chrome that does not scroll: while [`typing`], a tap on it, or on what is
/// in it, only puts the keyboard away. Nothing is laid over it, so assistive
/// technologies read it as before. Desktop is left as it was.
#[doc(hidden)]
pub fn shield<E: Styled + Interactive + Accessible>(element: E) -> E {
    if is_desktop() {
        return element;
    }
    shield_while(element.focusable(false), || true)
}

/// A [`shield`] that stands only while `on` says so, over a view whose focus
/// is its own business.
#[doc(hidden)]
pub fn shield_while<E: Styled + Interactive + Accessible>(
    element: E,
    on: impl Fn() -> bool + 'static,
) -> E {
    if is_desktop() {
        return element;
    }
    element
        .pointer_events(move || {
            if typing() && on() {
                PointerEvents::BoxOnly
            } else {
                PointerEvents::Auto
            }
        })
        .on_press(|| {
            if untracked(typing) {
                dismiss_keyboard();
            }
        })
        .accessible(false)
}

fn is_desktop() -> bool {
    matches!(crate::platform::idiom(), Idiom::Desktop)
}

/// How a page's scroll view treats a tap.
fn page_taps() -> KeyboardTaps {
    if typing() {
        KeyboardTaps::Never
    } else {
        KeyboardTaps::Handled
    }
}

/// nsh's `scroll()`, whose buttons act while the keyboard is up.
pub fn scroll() -> Scroll {
    nsh_core::prelude::scroll().keyboard_taps(KeyboardTaps::Handled)
}

/// nsh's `virtual_list()`, whose buttons act while the keyboard is up.
pub fn virtual_list<R: IntoElement>(
    count: impl IntoReactive<usize>,
    row: impl Fn(Position) -> R + 'static,
) -> VirtualList {
    nsh_core::prelude::virtual_list(count, row).keyboard_taps(KeyboardTaps::Handled)
}

/// The `scroll()` of a list the composer or a popup opens, whose rows act
/// while the keyboard is up.
pub fn popup_scroll() -> Scroll {
    scroll()
}

/// A keyboard-dismissing tap travels no further than this, less than what
/// starts a scroll.
const TAP_SLOP: f32 = 8.0;
/// And is down no longer than this, in milliseconds: a long press selects.
const TAP_MS: f64 = 400.0;

/// The [`scroll`] of the page around a composer: `Never` while [`typing`].
#[doc(hidden)]
pub fn page_scroll() -> Scroll {
    tap_dismisses(nsh_core::prelude::scroll().keyboard_taps(page_taps))
}

/// The [`virtual_list`] of the page around a composer: `Never` while
/// [`typing`].
#[doc(hidden)]
pub fn page_list<R: IntoElement>(
    count: impl IntoReactive<usize>,
    row: impl Fn(Position) -> R + 'static,
) -> VirtualList {
    tap_dismisses(nsh_core::prelude::virtual_list(count, row).keyboard_taps(page_taps))
}

/// Puts the keyboard away for a tap on a `Never` view. nsh 0.8.1 holds back
/// the press under such a tap but, on iPhone Duo's inner screen, leaves the
/// keyboard up. Listening to touches blocks no gesture.
fn tap_dismisses<E: Interactive>(element: E) -> E {
    let down = Rc::new(Cell::new(None));
    element.on_touch(move |e: &TouchEvent| match e.phase {
        TouchPhase::Start => down.set(
            (e.points.len() == 1 && untracked(typing)).then(|| (e.points[0].page, e.timestamp)),
        ),
        // nsh reports a tap it takes for dismissing as cancelled.
        TouchPhase::End | TouchPhase::Cancel => {
            let (Some((from, at)), Some(to)) = (down.take(), e.points.first()) else {
                return;
            };
            let still = (to.page.x.0 - from.x.0).hypot(to.page.y.0 - from.y.0) <= TAP_SLOP;
            if still && e.timestamp - at <= TAP_MS && untracked(typing) {
                dismiss_keyboard();
            }
        }
        TouchPhase::Move => {}
    })
}
