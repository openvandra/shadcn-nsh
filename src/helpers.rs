//! Design tokens exposed by `shadcn/native` alongside the Rust theme API.

use nsh_core::{
    element::{JsHost, JsIn, JsOwned, PropError, TsTypes},
    prelude::*,
};

use crate::theme::{ease, motion};

/// Motion durations in milliseconds, exported as `shadcnMotion`.
#[module]
pub struct ShadcnMotionTokens;

#[allow(non_upper_case_globals)]
#[module(name = "shadcnMotion")]
impl ShadcnMotionTokens {
    /// Hover feedback.
    pub const hover: f32 = motion::HOVER;
    /// Opacity transitions.
    pub const fade: f32 = motion::FADE;
    /// Layout changes.
    pub const size: f32 = motion::SIZE;
    /// Sliding panels.
    pub const slide: f32 = motion::SLIDE;
    /// Animated marks.
    pub const mark: f32 = motion::MARK;
    /// Delayed feedback.
    pub const wait: f32 = motion::WAIT;
    /// Pulsing indicators.
    pub const pulse: f32 = motion::PULSE;
}

/// A fixed-length TypeScript tuple for a cubic Bézier curve.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct CubicBezier(
    /// Control points in `[x1, y1, x2, y2]` order.
    pub [f32; 4],
);

impl JsValue for CubicBezier {
    fn from_js(value: JsIn<'_>) -> Result<Self, PropError> {
        Vec::<f32>::from_js(value)?
            .try_into()
            .map(Self)
            .map_err(|_| PropError("expected four cubic Bézier coordinates".into()))
    }

    fn to_js<'a>(&self, host: &'a dyn JsHost) -> Result<JsOwned<'a>, PropError> {
        self.0.to_vec().to_js(host)
    }

    fn ts_type(_types: &mut TsTypes) -> String {
        "readonly [number, number, number, number]".into()
    }
}

/// Theme easing curves, exported as `shadcnEase`.
#[module]
pub struct ShadcnEaseTokens;

#[module(name = "shadcnEase")]
impl ShadcnEaseTokens {
    /// Standard control transitions.
    #[getter]
    pub fn ui() -> CubicBezier {
        CubicBezier(ease::UI)
    }

    /// Entering content.
    #[getter]
    pub fn enter() -> CubicBezier {
        CubicBezier(ease::ENTER)
    }

    /// Exiting content.
    #[getter]
    pub fn exit() -> CubicBezier {
        CubicBezier(ease::EXIT)
    }

    /// Sliding content.
    #[getter]
    pub fn slide() -> CubicBezier {
        CubicBezier(ease::SLIDE)
    }

    /// Repeating animations.
    #[getter]
    pub fn r#loop() -> CubicBezier {
        CubicBezier(ease::LOOP)
    }
}

/// Utility classes for [`crate::ui::TextTone`], exported as `shadcnTextTone`.
#[module]
pub struct ShadcnTextToneTokens;

#[allow(non_upper_case_globals)]
#[module(name = "shadcnTextTone")]
impl ShadcnTextToneTokens {
    /// Default foreground.
    pub const default: &str = "text-foreground";
    /// Muted foreground.
    pub const muted: &str = "text-muted-foreground";
    /// Subtle foreground.
    pub const subtle: &str = "text-subtle-foreground";
    /// Destructive actions and errors.
    pub const destructive: &str = "text-destructive";
    /// Success feedback.
    pub const success: &str = "text-success";
    /// Warnings.
    pub const warning: &str = "text-warning";
    /// Informational messages.
    pub const info: &str = "text-info";
    /// Keep the surrounding text color.
    pub const inherit: &str = "";
}

/// Font size and leading classes for [`crate::ui::TextSize`], exported as `shadcnTextSize`.
#[module]
pub struct ShadcnTextSizeTokens;

#[allow(non_upper_case_globals)]
#[module(name = "shadcnTextSize")]
impl ShadcnTextSizeTokens {
    /// The `2xs` scale step.
    pub const xs2: &str = "text-(length:--text-2xs) leading-(--leading-2xs)";
    /// The `xs` scale step.
    pub const xs: &str = "text-(length:--text-xs) leading-(--leading-xs)";
    /// The `2sm` scale step.
    pub const sm2: &str = "text-(length:--text-2sm) leading-(--leading-2sm)";
    /// The `sm` scale step.
    pub const sm: &str = "text-(length:--text-sm) leading-(--leading-sm)";
    /// The `md` scale step.
    pub const md: &str = "text-(length:--text-md) leading-(--leading-md)";
    /// Body copy.
    pub const base: &str = "text-(length:--text-base) leading-(--leading-base)";
    /// The `lg` scale step.
    pub const lg: &str = "text-(length:--text-lg) leading-(--leading-lg)";
    /// Large display text.
    pub const display: &str = "text-(length:--text-display) leading-(--leading-display)";
    /// Numeric readouts.
    pub const readout: &str = "text-(length:--text-readout) leading-(--leading-readout)";
}

#[cfg(test)]
mod tests {
    use super::*;
    use nsh_core::{LayoutCurve, element::Module};

    #[test]
    fn token_names_are_scoped_to_shadcn() {
        assert_eq!(ShadcnMotionTokens::NAME, "shadcnMotion");
        assert_eq!(ShadcnEaseTokens::NAME, "shadcnEase");
        assert_eq!(ShadcnTextToneTokens::NAME, "shadcnTextTone");
        assert_eq!(ShadcnTextSizeTokens::NAME, "shadcnTextSize");
    }

    #[test]
    fn motion_and_easing_follow_the_runtime() {
        let transition = crate::runtime::motion::size_transition();
        assert_eq!(ShadcnMotionTokens::size, transition.duration_ms);
        assert_eq!(
            LayoutCurve::Bezier(ShadcnEaseTokens::ui().0),
            transition.curve
        );
        assert_eq!(ShadcnMotionTokens::fade, motion::FADE);
        assert_eq!(ShadcnEaseTokens::enter().0, ease::ENTER);
        assert_eq!(ShadcnEaseTokens::exit().0, ease::EXIT);
        assert_eq!(ShadcnEaseTokens::slide().0, ease::SLIDE);
        assert_eq!(ShadcnEaseTokens::r#loop().0, ease::LOOP);
    }

    #[test]
    fn text_classes_reference_the_theme_scale() {
        use ShadcnTextSizeTokens as Size;
        use ShadcnTextToneTokens as Tone;

        let theme = nsh_base::Theme::from_json(crate::theme::THEME_JSON).unwrap();
        for class in [
            Tone::default,
            Tone::muted,
            Tone::subtle,
            Tone::destructive,
            Tone::success,
            Tone::warning,
            Tone::info,
        ] {
            assert!(theme.color(class.strip_prefix("text-").unwrap()).is_some());
        }
        assert_eq!(Tone::inherit, "");
        for (class, step) in [
            (Size::xs2, "2xs"),
            (Size::xs, "xs"),
            (Size::sm2, "2sm"),
            (Size::sm, "sm"),
            (Size::md, "md"),
            (Size::base, "base"),
            (Size::lg, "lg"),
            (Size::display, "display"),
            (Size::readout, "readout"),
        ] {
            assert_eq!(
                class,
                format!("text-(length:--text-{step}) leading-(--leading-{step})")
            );
            assert!(theme.number(&format!("text-{step}")).is_some());
            assert!(theme.number(&format!("leading-{step}")).is_some());
        }
    }
}
