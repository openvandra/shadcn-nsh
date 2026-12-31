//! Named Hugeicons and custom inline SVGs with shared size and tone defaults.

use std::{cell::RefCell, collections::HashMap};

use nsh_core::{element::ImageSrc, prelude::*};

pub use crate::icons::IconName;
use crate::theme::color;

/// An icon's size.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, PropEnum)]
pub enum IconSize {
    /// 8pt.
    Xxs,
    /// 12pt.
    Xs,
    /// 14pt.
    Sm,
    /// 16pt, the default.
    #[default]
    Md,
    /// 20pt.
    Lg,
    /// 24pt.
    Xl,
    /// 32pt.
    #[prop(rename = "2xl")]
    Xl2,
}

impl IconSize {
    /// Its side in points (TSX `size-2` … `size-8`).
    pub fn points(self) -> f32 {
        match self {
            IconSize::Xxs => 8.0,
            IconSize::Xs => 12.0,
            IconSize::Sm => 14.0,
            IconSize::Md => 16.0,
            IconSize::Lg => 20.0,
            IconSize::Xl => 24.0,
            IconSize::Xl2 => 32.0,
        }
    }
}

/// The colors an icon takes: the text tones, and the foregrounds of filled
/// surfaces.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, PropEnum)]
pub enum IconTone {
    /// `foreground`.
    #[default]
    Default,
    /// `muted-foreground`.
    Muted,
    /// `subtle-foreground`.
    Subtle,
    /// `destructive`.
    Destructive,
    /// `success`.
    Success,
    /// `warning`.
    Warning,
    /// `info`.
    Info,
    /// `primary`.
    Primary,
    /// `primary-foreground`.
    #[prop(rename = "primary-foreground")]
    PrimaryForeground,
    /// `secondary-foreground`.
    #[prop(rename = "secondary-foreground")]
    SecondaryForeground,
    /// `accent-foreground`.
    #[prop(rename = "accent-foreground")]
    AccentForeground,
    /// `sidebar-foreground`.
    #[prop(rename = "sidebar-foreground")]
    SidebarForeground,
}

impl IconTone {
    /// Its color (TSX `iconTone`).
    pub fn color(self) -> AdaptiveColor {
        match self {
            IconTone::Default => color::foreground(),
            IconTone::Muted => color::muted_foreground(),
            IconTone::Subtle => color::subtle_foreground(),
            IconTone::Destructive => color::destructive(),
            IconTone::Success => color::success(),
            IconTone::Warning => color::warning(),
            IconTone::Info => color::info(),
            IconTone::Primary => color::primary(),
            IconTone::PrimaryForeground => color::primary_foreground(),
            IconTone::SecondaryForeground => color::secondary_foreground(),
            IconTone::AccentForeground => color::accent_foreground(),
            IconTone::SidebarForeground => color::sidebar_foreground(),
        }
    }
}

/// The props of [`Icon`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct IconProps {
    /// Which icon.
    pub name: Prop<IconName>,
    /// Position beside a label (`data-icon="inline-start"` or `"inline-end"`).
    pub data_icon: Prop<Option<SharedString>>,
    /// xxs 8, xs 12, sm 14, md 16, lg 20, xl 24, 2xl 32. Default: the size
    /// the element around it gives its icons (CSS's
    /// `[&_svg:not([class*='size-'])]:size-*`, crate::ink), else md.
    pub size: Prop<Option<IconSize>>,
    /// Fill the icon silhouette, for selected reactions.
    #[prop(default)]
    pub filled: Prop<bool>,
    /// Default: the text color of the element around it that gives one
    /// (CSS's `currentColor`, crate::ink), else `foreground`.
    pub tone: Prop<Option<IconTone>>,
    /// What screen readers say; without it the icon is decoration.
    pub label: Prop<Option<SharedString>>,
}

fn count_position(data_icon: Prop<Option<SharedString>>) {
    for (test, position) in [
        ("icon=inline-start", "inline-start"),
        ("icon=inline-end", "inline-end"),
    ] {
        crate::has::count(test, move || data_icon.get().as_deref() == Some(position));
    }
}

fn icon_appearance(
    size: Prop<Option<IconSize>>,
    tone: Prop<Option<IconTone>>,
) -> impl Fn() -> Option<(f32, IconTone)> {
    let ink = crate::ink::current();
    let held = crate::ink::current_size();
    move || {
        let inherited = held.map(crate::ink::IconBox::points);
        if inherited == Some(0.0) {
            return None;
        }
        let side = size
            .get()
            .map(IconSize::points)
            .or(inherited)
            .unwrap_or_else(|| IconSize::default().points());
        let tone = tone
            .get()
            .or_else(|| ink.map(crate::ink::Ink::get))
            .unwrap_or_default();
        Some((side, tone))
    }
}

/// An icon of the set, in a size and a tone.
#[component]
pub fn Icon(props: IconProps) -> impl IntoElement {
    count_position(props.data_icon);
    let appearance = icon_appearance(props.size, props.tone);
    // Its size and tint in one binding: a binding per style costs every icon of a list.
    image(move || uri(props.name.get(), props.filled.get()))
        .flex_shrink_0()
        .style_with(move |style| match appearance() {
            Some((side, tone)) => style.size(px(side)).tint_color(tone.color()),
            None => style.hidden(),
        })
        .optional_label(props.label)
        .accessible(move || props.label.with(Option::is_some))
}

/// The props of [`SvgIcon`].
#[derive(Debug, Clone, PartialEq, Props)]
pub struct SvgIconProps {
    /// Inline SVG markup. Use `currentColor` for fills or strokes that follow the tone.
    pub svg: Prop<SharedString>,
    /// Position beside a label (`inline-start` or `inline-end`).
    pub data_icon: Prop<Option<SharedString>>,
    /// Side length, inherited from the surrounding control or `md`.
    pub size: Prop<Option<IconSize>>,
    /// Color for `currentColor`, inherited from the surrounding control or `foreground`.
    pub tone: Prop<Option<IconTone>>,
    /// Additional utility classes for the SVG element.
    pub class: Prop<Option<SharedString>>,
    /// Accessible name. An unlabeled icon is decorative.
    pub label: Prop<Option<SharedString>>,
}

fn svg_source(markup: &str) -> ImageSrc {
    match markup.trim() {
        "" => {
            ImageSrc::svg_markup(r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"/>"#)
        }
        source => ImageSrc::svg_markup(source),
    }
}

/// A custom icon from inline markup, built with `svg_icon().svg(markup)`.
/// Native Shell caches the drawing and preserves explicit colors in the artwork.
#[component]
pub fn SvgIcon(props: SvgIconProps) -> impl IntoElement {
    count_position(props.data_icon);
    let appearance = icon_appearance(props.size, props.tone);
    svg(move || props.svg.with(|markup| svg_source(markup)))
        .flex_shrink_0()
        .style_with(move |style| match appearance() {
            Some((side, tone)) if props.svg.with(|markup| !markup.trim().is_empty()) => {
                style.size(px(side)).text_color(tone.color())
            }
            _ => style.hidden(),
        })
        .app_class(props.class)
        .optional_label(props.label)
        .accessible(move || props.label.with(Option::is_some))
}

/// An icon agentui's own components place, its name and tone known where
/// it is made: the Icon's look as an image, without a component (as
/// `plain_text` is Text's), so a generated part's chevron costs an image.
/// It is styled as the element agentui's classes give the icon (its size,
/// its margins); without a `tone` it takes the ink of the element around it
/// (crate::ink), else `foreground`. Not a stop for screen readers.
pub fn glyph(
    name: impl Fn() -> IconName + 'static,
    tone: Option<IconTone>,
) -> nsh_core::element::Image {
    let ink = crate::ink::current();
    image(move || uri(name(), false))
        .flex_shrink_0()
        .style_with(move |s| {
            let tone = tone.or_else(|| ink.map(|i| i.get())).unwrap_or_default();
            s.tint_color(tone.color())
        })
        .accessible(false)
}

/// [`glyph`] drawn with strokes `width` wide (agentui's `strokeWidth={2}` on
/// the icons its own components place; the icons' own are 1.5).
pub fn glyph_stroked(
    name: impl Fn() -> IconName + 'static,
    tone: Option<IconTone>,
    width: &'static str,
) -> nsh_core::element::Image {
    let ink = crate::ink::current();
    image(move || stroked_uri(name(), width))
        .flex_shrink_0()
        .style_with(move |s| {
            let tone = tone.or_else(|| ink.map(|i| i.get())).unwrap_or_default();
            s.tint_color(tone.color())
        })
        .accessible(false)
}

thread_local! {
    /// The data URIs made so far, by icon and fill: each is made once.
    static URIS: RefCell<HashMap<(IconName, bool), ImageSrc>> = RefCell::new(HashMap::new());
}

/// The icon's SVG as a `data:` URI, its outline filled when `filled`
/// (TSX: `fill="none"` becomes `fill="currentColor"`).
pub fn uri(name: IconName, filled: bool) -> ImageSrc {
    URIS.with_borrow_mut(|uris| {
        uris.entry((name, filled))
            .or_insert_with(|| {
                let svg = if filled {
                    name.svg()
                        .replacen(r#"fill="none""#, r#"fill="currentColor""#, 1)
                } else {
                    name.svg().to_owned()
                };
                icon_src(&svg)
            })
            .clone()
    })
}

/// An icon's SVG as a source, its natural size given: nsh then reads no
/// SVG for it each time an icon is made (nsh-core parses a `data:` SVG
/// for its natural size where none is given; FilesViewer's mount spent a
/// tenth of its time there).
fn icon_src(svg: &str) -> ImageSrc {
    let src = ImageSrc::from(format!(
        "data:image/svg+xml;utf8,{}",
        encode_uri_component(svg)
    ));
    match natural(svg) {
        Some((w, h)) => src.size(nsh_core::geometry::Size::new(px(w), px(h))),
        None => src,
    }
}

/// The `width` and `height` of an SVG's root, in points (the icons' 24).
fn natural(svg: &str) -> Option<(f32, f32)> {
    let root = &svg[..svg.find('>')?];
    let attr = |name: &str| -> Option<f32> {
        let at = root.find(&format!(" {name}=\""))? + name.len() + 3;
        root[at..].split('"').next()?.parse().ok()
    };
    Some((attr("width")?, attr("height")?))
}

/// The icon's SVG as a `data:` URI drawn with strokes `width` wide (agentui's
/// `strokeWidth`; the icons' own are 1.5), each made once.
pub fn stroked_uri(name: IconName, width: &'static str) -> ImageSrc {
    thread_local! {
        static STROKED: RefCell<HashMap<(IconName, &'static str), ImageSrc>> =
            RefCell::new(HashMap::new());
    }
    STROKED.with_borrow_mut(|uris| {
        uris.entry((name, width))
            .or_insert_with(|| {
                let svg = name.svg().replace(
                    r#"stroke-width="1.5""#,
                    &format!(r#"stroke-width="{width}""#),
                );
                icon_src(&svg)
            })
            .clone()
    })
}

/// JS's `encodeURIComponent`, so the URIs equal the TSX library's.
#[doc(hidden)]
pub fn encode_uri_component(s: &str) -> String {
    let mut out = String::with_capacity(s.len() * 2);
    for b in s.bytes() {
        if b.is_ascii_alphanumeric() || b"-_.!~*'()".contains(&b) {
            out.push(b as char);
        } else {
            out.push_str(&format!("%{b:02X}"));
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use nsh_engine::EngineConfig;
    use nsh_testing::Headless;

    const MARK: &str = r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><circle cx="4" cy="4" r="4" fill="currentColor"/></svg>"#;

    #[component]
    fn AcmeIcons() -> impl IntoElement {
        crate::ink::provide_fixed(IconTone::Success);
        crate::ink::provide_size(24.0);
        let inherited = icon_appearance(Prop::default(), Prop::default());
        let explicit = icon_appearance(Some(IconSize::Xs).into(), Some(IconTone::Muted).into());
        assert_eq!(untracked(inherited), Some((24.0, IconTone::Success)));
        assert_eq!(untracked(explicit), Some((12.0, IconTone::Muted)));
        view()
            .child(svg_icon().svg(MARK).label("acme").test_id("acme"))
            .child(svg_icon().svg(MARK).size(IconSize::Xs).test_id("sam"))
    }

    #[test]
    fn custom_icons_inherit_ink_and_allow_overrides() {
        let root =
            nsh_testing::windowed_root::<AcmeIcons>().tokens(crate::theme::snapshot_tokens());
        let mut app = Headless::start(EngineConfig::new(root)).unwrap();
        app.wait_for("id:acme").unwrap();
        for (selector, side) in [("id:acme", 24.0), ("id:sam", 12.0)] {
            let bounds = app.screen().layout(selector).unwrap().unwrap().bounds;
            assert_eq!(bounds.size.width.0, side);
            assert_eq!(bounds.size.height.0, side);
        }
    }

    #[test]
    fn svg_sources_are_inline_and_blank_markup_is_safe() {
        assert_eq!(
            svg_source(&format!(" {MARK}\n")),
            ImageSrc::svg_markup(MARK)
        );
        assert_eq!(svg_source(""), svg_source(" \t\n"));
        assert_ne!(svg_source(""), ImageSrc::svg_markup(""));
    }

    #[test]
    fn an_icons_natural_size_is_its_roots() {
        assert_eq!(natural(IconName::Add01.svg()), Some((24.0, 24.0)));
        assert_eq!(natural(r#"<svg viewBox="0 0 1 1">"#), None);
    }

    #[test]
    fn uris_encode_as_js_does() {
        assert_eq!(
            encode_uri_component("a b<\"é\">"),
            "a%20b%3C%22%C3%A9%22%3E"
        );
    }
}
