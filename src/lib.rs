//! Shared shadcn controls for Native Shell.

pub mod chart;
pub mod container;
#[cfg(feature = "calendar")]
pub mod dates;
#[cfg(feature = "debug-inspector")]
pub mod debug;
pub mod form;
pub mod func;
pub mod has;
pub mod helpers;
pub mod icons;
pub mod ink;
pub mod joined;
pub mod label;
pub mod node;
pub mod pager;
pub mod places;
pub mod platform;
pub mod popup;
pub mod press;
mod register;
pub mod runtime;
pub mod scroll;
pub mod siblings;
pub mod style;
pub mod text_input;
pub mod theme;
pub mod ui;

pub use register::register_ui;
pub use runtime::slot;

#[cfg(feature = "native-module")]
use nsh_core::prelude::Registry;
#[cfg(feature = "native-module")]
use nsh_macros::native_module;

/// Registers the controls exported by `shadcn/native`.
#[cfg(feature = "native-module")]
#[native_module("shadcn/native")]
pub fn register(registry: &mut Registry) {
    register_ui(registry);
    registry.register::<platform::IdiomProvider>();
    registry.register::<ui::icon::SvgIcon>();
    registry
        .module::<helpers::ShadcnMotionTokens>()
        .module::<helpers::ShadcnEaseTokens>()
        .module::<helpers::ShadcnTextToneTokens>()
        .module::<helpers::ShadcnTextSizeTokens>();
}
