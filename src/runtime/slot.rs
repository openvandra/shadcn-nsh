//! agentui's `in-data-[slot=x]:` classes: a style a component takes inside
//! an element of another's slot (a Kbd in a tooltip's content, a Button in a
//! button group). CSS tests the ancestors' `data-slot`; nsh has no selectors,
//! so an element whose slot some component tests marks its subtree, and the
//! component reads the marks where it is made (its ancestors do not change).
//!
//! The generated components call this module; apps do not need to.

use std::rc::Rc;

use nsh_core::prelude::*;

/// The slots of the elements around a part, innermost last.
#[derive(Clone)]
struct Marks(Rc<Vec<&'static str>>);

/// Marks what is made below as inside an element of `slot`.
pub fn provide(slot: &'static str) {
    let mut marks = use_context::<Marks>().map_or_else(Vec::new, |m| (*m.0).clone());
    marks.push(slot);
    provide_context(Marks(Rc::new(marks)));
}

/// Whether it is made inside an element of `slot`.
pub fn inside(slot: &str) -> bool {
    use_context::<Marks>().is_some_and(|m| m.0.contains(&slot))
}

/// Returns the active ancestor slot chain from outermost to innermost.
#[cfg(feature = "debug-inspector")]
pub(crate) fn active_marks() -> Vec<&'static str> {
    use_context::<Marks>().map_or_else(Vec::new, |m| (*m.0).clone())
}

/// A style inherited by controls inside the current subtree.
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u8)]
pub enum StyleVariant {
    /// Use the theme foreground for buttons.
    ButtonForeground = 1,
    /// Use compact menu labels, items and shortcuts.
    CompactMenu = 1 << 1,
    /// Hide menu separators.
    HideMenuSeparators = 1 << 2,
    /// Render compact key caps.
    CompactKbd = 1 << 3,
    /// Align the tab list and its first trigger to the logical start edge.
    FlushTabsStart = 1 << 4,
}

#[derive(Clone, Copy, Default)]
struct Variants(u8);

/// Adds a style to those inherited from the current owner.
pub fn provide_variant(variant: StyleVariant) {
    let inherited = use_context::<Variants>().unwrap_or_default();
    provide_context(Variants(inherited.0 | variant as u8));
}

/// Whether a surrounding component supplied this style.
pub fn has_variant(variant: StyleVariant) -> bool {
    use_context::<Variants>().is_some_and(|styles| styles.0 & variant as u8 != 0)
}
