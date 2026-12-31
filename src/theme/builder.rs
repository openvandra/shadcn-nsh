//! Fluent theme builder (`ThemeBuilder`), built-in shadcn neutral presets, and
//! development-time auditing (`audit`, `audit_json`, `audit_snapshot`,
//! `debug_audit_once`).
//!
//! Zero external dependencies beyond `std`, `nsh-core`, and `nsh-base`: JSON
//! serialization and parsing are implemented directly so `shadcn-nsh` stays
//! free of `serde_json`. Built themes compile to a single [`nsh_base::Theme`]
//! / [`nsh_core::element::Tokens`] injected once at the application root so
//! every `shadcn-nsh` and `agentui-nsh` control shares one global
//! `nsh_base::theme()`.

use std::collections::{BTreeMap, BTreeSet};
use std::fmt;
#[cfg(any(debug_assertions, test))]
use std::sync::Once;

use nsh_base::Theme;
use nsh_core::prelude::*;

use super::{SNAPSHOT, THEME_JSON};

// ---------------------------------------------------------------------------
// 1. Token schema catalogs (`shadcn-nsh` base vs `agentui-nsh` superset)
// ---------------------------------------------------------------------------

/// Required length tokens for `shadcn-nsh` base controls (25 keys).
pub const SHADCN_BASE_NUMBERS: &[&str] = &[
    "radius",
    "radius-xs",
    "radius-sm",
    "radius-md",
    "radius-lg",
    "radius-xl",
    "radius-2xl",
    "text-2xs",
    "leading-2xs",
    "text-xs",
    "leading-xs",
    "text-2sm",
    "leading-2sm",
    "text-sm",
    "leading-sm",
    "text-md",
    "leading-md",
    "text-base",
    "leading-base",
    "text-lg",
    "leading-lg",
    "text-display",
    "leading-display",
    "text-readout",
    "leading-readout",
];

/// Additional length tokens required by `agentui-nsh` upper layers (2 keys).
pub const AGENTUI_EXTRA_NUMBERS: &[&str] = &["line-mark", "radius-composer"];

/// Required semantic color tokens for `shadcn-nsh` base controls (42 keys).
pub const SHADCN_BASE_COLORS: &[&str] = &[
    "background",
    "foreground",
    "primary",
    "primary-foreground",
    "secondary",
    "secondary-foreground",
    "secondary-hover",
    "muted",
    "muted-foreground",
    "muted-hover",
    "subtle-foreground",
    "accent",
    "accent-foreground",
    "card",
    "card-foreground",
    "popover",
    "popover-foreground",
    "border",
    "input",
    "field",
    "ring",
    "frame",
    "sidebar",
    "sidebar-foreground",
    "sidebar-primary",
    "sidebar-primary-foreground",
    "sidebar-accent",
    "sidebar-accent-foreground",
    "sidebar-border",
    "sidebar-ring",
    "sidebar-tree",
    "selection",
    "overlay",
    "destructive",
    "success",
    "warning",
    "info",
    "chart-1",
    "chart-2",
    "chart-3",
    "chart-4",
    "chart-5",
];

/// Additional semantic color tokens required by `agentui-nsh` upper layers (14 keys).
pub const AGENTUI_EXTRA_COLORS: &[&str] = &[
    "code-comment",
    "code-keyword",
    "code-string",
    "code-number",
    "code-function",
    "code-type",
    "code-tag",
    "code-property",
    "mark",
    "mark-current",
    "qr-background",
    "qr-foreground",
    "tint",
    "tint-hover",
];

/// Tokens intentionally allowed to share the same value in light and dark mode.
const EQUAL_APPEARANCE_ALLOWLIST: &[&str] = &["qr-background", "qr-foreground"];

/// Typography steps paired as `(text-*, leading-*)`.
const TYPE_STEPS: &[(&str, &str)] = &[
    ("text-2xs", "leading-2xs"),
    ("text-xs", "leading-xs"),
    ("text-2sm", "leading-2sm"),
    ("text-sm", "leading-sm"),
    ("text-md", "leading-md"),
    ("text-base", "leading-base"),
    ("text-lg", "leading-lg"),
    ("text-display", "leading-display"),
    ("text-readout", "leading-readout"),
];

// ---------------------------------------------------------------------------
// 2. Presets, radius scale, and fluent `ThemeBuilder`
// ---------------------------------------------------------------------------

/// Standard shadcn neutral gray ramps in OKLCH.
///
/// [`BasePalette::Neutral`] preserves the compiled-in [`THEME_JSON`] snapshot
/// byte-for-value so existing applications see zero visual drift.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum BasePalette {
    /// Achromatic neutral gray matching the built-in snapshot.
    #[default]
    Neutral,
    /// Cool-tinted zinc gray (`H ~ 286`).
    Zinc,
    /// Blue-tinted slate gray (`H ~ 257-265`).
    Slate,
    /// Warm-tinted stone gray (`H ~ 49-106`).
    Stone,
}

impl BasePalette {
    /// Parses a preset name (`"neutral"`, `"zinc"`, `"slate"`, `"stone"`),
    /// matching ASCII case-insensitively.
    pub fn parse(name: &str) -> Option<Self> {
        match name.trim().to_ascii_lowercase().as_str() {
            "neutral" => Some(Self::Neutral),
            "zinc" => Some(Self::Zinc),
            "slate" => Some(Self::Slate),
            "stone" => Some(Self::Stone),
            _ => None,
        }
    }

    /// Returns the canonical lowercase preset identifier.
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Neutral => "neutral",
            Self::Zinc => "zinc",
            Self::Slate => "slate",
            Self::Stone => "stone",
        }
    }
}

/// Radius ladder derived from a single base radius in points.
///
/// Multipliers match `scripts/theme.ts`:
/// `xs = 0.4r`, `sm = 0.6r`, `md = 0.8r`, `lg = 1.0r`, `xl = 1.4r`, `2xl = 1.8r`.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct RadiusScale {
    /// Base `radius` in points (default `10.0`).
    pub base: f32,
    /// `radius-xs` (`0.4 * base`).
    pub xs: f32,
    /// `radius-sm` (`0.6 * base`).
    pub sm: f32,
    /// `radius-md` (`0.8 * base`).
    pub md: f32,
    /// `radius-lg` (`1.0 * base`).
    pub lg: f32,
    /// `radius-xl` (`1.4 * base`).
    pub xl: f32,
    /// `radius-2xl` (`1.8 * base`).
    pub xl2: f32,
}

impl RadiusScale {
    /// Computes the full shadcn radius ladder from `base` points (clamped to `>= 0.0`).
    pub fn from_base(base: f32) -> Self {
        let r = if base.is_finite() { base.max(0.0) } else { 0.0 };
        Self {
            base: round2(r),
            xs: round2(r * 0.4),
            sm: round2(r * 0.6),
            md: round2(r * 0.8),
            lg: round2(r),
            xl: round2(r * 1.4),
            xl2: round2(r * 1.8),
        }
    }

    fn apply(&self, out: &mut BTreeMap<String, String>) {
        out.insert("radius".into(), format_px(self.base));
        out.insert("radius-xs".into(), format_px(self.xs));
        out.insert("radius-sm".into(), format_px(self.sm));
        out.insert("radius-md".into(), format_px(self.md));
        out.insert("radius-lg".into(), format_px(self.lg));
        out.insert("radius-xl".into(), format_px(self.xl));
        out.insert("radius-2xl".into(), format_px(self.xl2));
    }
}

impl Default for RadiusScale {
    fn default() -> Self {
        Self::from_base(10.0)
    }
}

/// Errors returned by [`ThemeBuilder::build`], [`ThemeBuilder::build_tokens`],
/// and [`ThemeBuilder::build_checked`].
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ThemeBuildError {
    /// A numeric override was negative or non-finite.
    InvalidNumber {
        /// Token name that failed validation.
        key: String,
        /// Human-readable reason explaining why the number was rejected.
        reason: String,
    },
    /// `nsh_base::Theme::from_json` rejected the serialized theme JSON.
    ParseFailed(String),
}

impl fmt::Display for ThemeBuildError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::InvalidNumber { key, reason } => {
                write!(f, "invalid theme number `{key}`: {reason}")
            }
            Self::ParseFailed(err) => write!(f, "nsh_base::Theme::from_json failed: {err}"),
        }
    }
}

impl std::error::Error for ThemeBuildError {}

/// Fluent builder that compiles a preset plus sparse overrides into one
/// [`nsh_base::Theme`] (and [`nsh_core::element::Tokens`]) so the application
/// owns a single global `nsh_base::theme()`.
#[derive(Debug, Clone)]
pub struct ThemeBuilder {
    palette: BasePalette,
    include_agentui_extensions: bool,
    recompute_derived: bool,
    radius: Option<f32>,
    theme_overrides: BTreeMap<String, String>,
    light_overrides: BTreeMap<String, String>,
    dark_overrides: BTreeMap<String, String>,
    invalid_number: Option<(String, String)>,
}

impl Default for ThemeBuilder {
    fn default() -> Self {
        Self::new()
    }
}

impl ThemeBuilder {
    /// Starts from [`BasePalette::Neutral`] and the compiled-in snapshot
    /// (`10px` base radius, full token set).
    pub fn new() -> Self {
        Self {
            palette: BasePalette::Neutral,
            include_agentui_extensions: true,
            recompute_derived: true,
            radius: None,
            theme_overrides: BTreeMap::new(),
            light_overrides: BTreeMap::new(),
            dark_overrides: BTreeMap::new(),
            invalid_number: None,
        }
    }

    /// Selects one of the four built-in shadcn neutral ramps.
    pub fn palette(mut self, palette: BasePalette) -> Self {
        self.palette = palette;
        self
    }

    /// Controls whether `agentui-nsh` superset tokens (`code-*`, `mark*`,
    /// `qr-*`, `tint*`, `line-mark`, `radius-composer`) are included.
    ///
    /// Defaults to `true` so applications mixing `shadcn-nsh` and `agentui-nsh`
    /// share a single complete theme.
    pub fn with_agentui_extensions(mut self, enabled: bool) -> Self {
        self.include_agentui_extensions = enabled;
        self
    }

    /// Controls whether derived state tokens (`secondary-hover`, `muted-hover`,
    /// `selection`, and `tint` / `tint-hover` when present) are automatically
    /// recomputed from the resolved `primary`, `secondary`, `muted`, and
    /// `foreground` tokens unless explicitly overridden.
    pub fn recompute_derived(mut self, enabled: bool) -> Self {
        self.recompute_derived = enabled;
        self
    }

    /// Sets the base radius in points and recomputes `radius-xs` .. `radius-2xl`.
    ///
    /// Explicit per-rung overrides added via [`Self::number`] take precedence.
    pub fn radius(mut self, points: f32) -> Self {
        if !points.is_finite() || points < 0.0 {
            if self.invalid_number.is_none() {
                self.invalid_number = Some((
                    "radius".into(),
                    format!("must be finite and >= 0.0, got {points}"),
                ));
            }
        } else {
            self.radius = Some(points);
        }
        self
    }

    /// Overrides both `primary` light and dark tokens.
    pub fn primary(self, light: impl Into<String>, dark: impl Into<String>) -> Self {
        self.color("primary", light, dark)
    }

    /// Overrides both `primary-foreground` light and dark tokens.
    pub fn primary_foreground(self, light: impl Into<String>, dark: impl Into<String>) -> Self {
        self.color("primary-foreground", light, dark)
    }

    /// Overrides both `accent` light and dark tokens.
    pub fn accent(self, light: impl Into<String>, dark: impl Into<String>) -> Self {
        self.color("accent", light, dark)
    }

    /// Overrides both `accent-foreground` light and dark tokens.
    pub fn accent_foreground(self, light: impl Into<String>, dark: impl Into<String>) -> Self {
        self.color("accent-foreground", light, dark)
    }

    /// Overrides both `destructive` light and dark tokens.
    pub fn destructive(self, light: impl Into<String>, dark: impl Into<String>) -> Self {
        self.color("destructive", light, dark)
    }

    /// Overrides both `ring` light and dark tokens.
    pub fn ring(self, light: impl Into<String>, dark: impl Into<String>) -> Self {
        self.color("ring", light, dark)
    }

    /// Overrides any semantic color token in both light and dark appearances.
    pub fn color(
        mut self,
        key: impl Into<String>,
        light: impl Into<String>,
        dark: impl Into<String>,
    ) -> Self {
        let key = key.into();
        self.light_overrides.insert(key.clone(), light.into());
        self.dark_overrides.insert(key, dark.into());
        self
    }

    /// Overrides a semantic color token in light appearance only.
    pub fn light_color(mut self, key: impl Into<String>, value: impl Into<String>) -> Self {
        self.light_overrides.insert(key.into(), value.into());
        self
    }

    /// Overrides a semantic color token in dark appearance only.
    pub fn dark_color(mut self, key: impl Into<String>, value: impl Into<String>) -> Self {
        self.dark_overrides.insert(key.into(), value.into());
        self
    }

    /// Overrides a length token (for example `"radius-xl"` or `"text-sm"`) in points.
    pub fn number(mut self, key: impl Into<String>, points: f32) -> Self {
        let key = key.into();
        if !points.is_finite() || points < 0.0 {
            if self.invalid_number.is_none() {
                self.invalid_number =
                    Some((key, format!("must be finite and >= 0.0, got {points}")));
            }
        } else {
            self.theme_overrides.insert(key, format_px(points));
        }
        self
    }

    /// Overrides `font-sans`.
    pub fn font_sans(mut self, family: impl Into<String>) -> Self {
        self.theme_overrides
            .insert("font-sans".into(), family.into());
        self
    }

    /// Overrides `font-mono`.
    pub fn font_mono(mut self, family: impl Into<String>) -> Self {
        self.theme_overrides
            .insert("font-mono".into(), family.into());
        self
    }

    fn resolve_maps(&self) -> ParsedSections {
        let mut sections =
            parse_css_vars_sections(THEME_JSON).expect("built-in THEME_JSON is valid");

        if self.include_agentui_extensions {
            ensure_agentui_defaults(&mut sections);
        } else {
            for &key in AGENTUI_EXTRA_NUMBERS {
                sections.theme.remove(key);
            }
            for &key in AGENTUI_EXTRA_COLORS {
                sections.light.remove(key);
                sections.dark.remove(key);
            }
        }

        if let Some(radius) = self.radius {
            RadiusScale::from_base(radius).apply(&mut sections.theme);
        }
        for (k, v) in &self.theme_overrides {
            sections.theme.insert(k.clone(), v.clone());
        }

        for &(k, lv, dv) in palette_deltas(self.palette) {
            sections.light.insert(k.into(), lv.into());
            sections.dark.insert(k.into(), dv.into());
        }
        for (k, v) in &self.light_overrides {
            sections.light.insert(k.clone(), v.clone());
        }
        for (k, v) in &self.dark_overrides {
            sections.dark.insert(k.clone(), v.clone());
        }

        if self.recompute_derived {
            let palette_changed = self.palette != BasePalette::Neutral;
            recompute_derived_appearance(
                false,
                palette_changed,
                &mut sections.light,
                &self.light_overrides,
            );
            recompute_derived_appearance(
                true,
                palette_changed,
                &mut sections.dark,
                &self.dark_overrides,
            );
        }

        sections
    }

    /// Serializes the resolved theme to canonical `theme.json` without `serde_json`.
    pub fn to_json(&self) -> String {
        let sections = self.resolve_maps();
        let mut out = String::with_capacity(4096);
        out.push_str("{\n");
        out.push_str("  \"cssVars\": {\n");
        write_json_object(&mut out, "theme", &sections.theme, true);
        write_json_object(&mut out, "light", &sections.light, true);
        write_json_object(&mut out, "dark", &sections.dark, false);
        out.push_str("  }\n");
        out.push_str("}\n");
        out
    }

    /// Builds a single [`nsh_base::Theme`] via [`Theme::from_json`].
    pub fn build(&self) -> Result<Theme, ThemeBuildError> {
        self.build_with_json().map(|(theme, _)| theme)
    }

    /// Builds [`nsh_core::element::Tokens`] ready for `Root::of::<App>().tokens(...)`.
    pub fn build_tokens(&self) -> Result<nsh_core::element::Tokens, ThemeBuildError> {
        Ok(self.build()?.into_tokens())
    }

    /// Builds the theme and audits both the parsed [`Theme`] and its serialized JSON.
    pub fn build_checked(
        &self,
        profile: AuditProfile,
    ) -> Result<(Theme, ThemeAuditReport), ThemeBuildError> {
        let (theme, json) = self.build_with_json()?;
        let mut report = audit(&theme, profile);
        if let Ok(json_report) = audit_json(&json, profile) {
            report.merge_dedup(json_report);
        }
        Ok((theme, report))
    }

    fn build_with_json(&self) -> Result<(Theme, String), ThemeBuildError> {
        if let Some((key, reason)) = &self.invalid_number {
            return Err(ThemeBuildError::InvalidNumber {
                key: key.clone(),
                reason: reason.clone(),
            });
        }
        let json = self.to_json();
        let theme =
            Theme::from_json(&json).map_err(|e| ThemeBuildError::ParseFailed(format!("{e:?}")))?;
        Ok((theme, json))
    }
}

// ---------------------------------------------------------------------------
// 3. Development-time theme audit
// ---------------------------------------------------------------------------

/// Selects which token contract to validate against.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AuditProfile {
    /// Core 42 colors + 25 numbers + 2 font stacks required by `shadcn-nsh`.
    ShadcnBase,
    /// Full 56 colors + 27 numbers + 2 font stacks required by `agentui-nsh`.
    AgentUiFull,
}

/// Severity of a [`ThemeAuditIssue`].
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub enum AuditSeverity {
    /// Development-time warning (unknown key, identical light/dark color).
    Warning,
    /// Contract violation (missing token, light/dark asymmetry, invalid value).
    Error,
}

/// Structured finding reported by [`audit`], [`audit_json`], or [`audit_snapshot`].
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ThemeAuditIssue {
    /// A required color token is missing (controls would fall back to the snapshot).
    MissingColor {
        /// Missing color token name.
        key: String,
    },
    /// A required numeric length token is missing.
    MissingNumber {
        /// Missing numeric token name.
        key: String,
    },
    /// A required font stack (`font-sans` or `font-mono`) is missing or blank.
    MissingFont {
        /// Missing font token name.
        key: String,
    },
    /// An unrecognized token key appeared in `theme.json`.
    UnknownKey {
        /// Section name (`"theme"`, `"light"`, or `"dark"`).
        section: &'static str,
        /// Unrecognized token key.
        key: String,
        /// Closest known token within Levenshtein edit distance 2, if any.
        suggestion: Option<String>,
    },
    /// A color token exists in only one appearance (`light` or `dark`).
    AppearanceMismatch {
        /// Color token name.
        key: String,
        /// Appearance where the token is present (`"light"` or `"dark"`).
        present_in: &'static str,
        /// Appearance where the token is missing (`"dark"` or `"light"`).
        missing_in: &'static str,
    },
    /// A numeric token violates length or typography invariants.
    InvalidNumber {
        /// Numeric token name.
        key: String,
        /// Human-readable description of the violation.
        reason: String,
    },
    /// A color string in `theme.json` is not a recognized CSS color syntax.
    InvalidColor {
        /// Appearance section (`"light"` or `"dark"`).
        section: &'static str,
        /// Color token name.
        key: String,
        /// Raw value found in the theme file.
        value: String,
    },
    /// Light and dark values are identical for a non-allowlisted color token.
    IdenticalAppearances {
        /// Color token name.
        key: String,
    },
}

impl ThemeAuditIssue {
    /// Returns whether this finding is an [`AuditSeverity::Error`] or
    /// [`AuditSeverity::Warning`].
    pub const fn severity(&self) -> AuditSeverity {
        match self {
            Self::MissingColor { .. }
            | Self::MissingNumber { .. }
            | Self::MissingFont { .. }
            | Self::AppearanceMismatch { .. }
            | Self::InvalidNumber { .. }
            | Self::InvalidColor { .. } => AuditSeverity::Error,
            Self::UnknownKey { .. } | Self::IdenticalAppearances { .. } => AuditSeverity::Warning,
        }
    }
}

impl fmt::Display for ThemeAuditIssue {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::MissingColor { key } => write!(f, "missing required color token `{key}`"),
            Self::MissingNumber { key } => write!(f, "missing required number token `{key}`"),
            Self::MissingFont { key } => write!(f, "missing required font stack `{key}`"),
            Self::UnknownKey {
                section,
                key,
                suggestion: Some(suggestion),
            } => write!(
                f,
                "unknown key `{section}.{key}` (did you mean `{suggestion}`?)"
            ),
            Self::UnknownKey {
                section,
                key,
                suggestion: None,
            } => write!(
                f,
                "unknown key `{section}.{key}` (prefix custom tokens with `app-` or `brand-`)"
            ),
            Self::AppearanceMismatch {
                key,
                present_in,
                missing_in,
            } => write!(
                f,
                "color `{key}` is defined in `{present_in}` but missing in `{missing_in}`"
            ),
            Self::InvalidNumber { key, reason } => write!(f, "invalid number `{key}`: {reason}"),
            Self::InvalidColor {
                section,
                key,
                value,
            } => write!(f, "invalid color `{section}.{key}`: `{value}`"),
            Self::IdenticalAppearances { key } => write!(
                f,
                "color `{key}` has identical light and dark values; verify dark appearance"
            ),
        }
    }
}

/// Aggregated result of [`audit`], [`audit_json`], or [`audit_snapshot`].
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct ThemeAuditReport {
    /// All detected findings in deterministic order.
    pub issues: Vec<ThemeAuditIssue>,
}

impl ThemeAuditReport {
    /// Returns `true` when neither errors nor warnings were reported.
    pub fn is_clean(&self) -> bool {
        self.issues.is_empty()
    }

    /// Returns `true` when at least one [`AuditSeverity::Error`] was reported.
    pub fn has_errors(&self) -> bool {
        self.issues
            .iter()
            .any(|i| i.severity() == AuditSeverity::Error)
    }

    /// Counts findings with [`AuditSeverity::Error`].
    pub fn error_count(&self) -> usize {
        self.issues
            .iter()
            .filter(|i| i.severity() == AuditSeverity::Error)
            .count()
    }

    /// Counts findings with [`AuditSeverity::Warning`].
    pub fn warning_count(&self) -> usize {
        self.issues
            .iter()
            .filter(|i| i.severity() == AuditSeverity::Warning)
            .count()
    }

    fn merge_dedup(&mut self, other: Self) {
        for issue in other.issues {
            if !self.issues.contains(&issue) {
                self.issues.push(issue);
            }
        }
    }
}

impl fmt::Display for ThemeAuditReport {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        if self.issues.is_empty() {
            return write!(f, "theme audit passed with 0 issues");
        }
        writeln!(f, "theme audit found {} issue(s):", self.issues.len())?;
        for issue in &self.issues {
            let tag = match issue.severity() {
                AuditSeverity::Error => "ERROR",
                AuditSeverity::Warning => "WARN ",
            };
            writeln!(f, "  [{tag}] {issue}")?;
        }
        Ok(())
    }
}

/// Audits a loaded [`nsh_base::Theme`] against `profile` (Track A).
///
/// Checks required colors, required lengths, font stacks, numeric invariants,
/// and identical light/dark appearances (comparing `AdaptiveColor::{light,dark}`
/// via `Hsla::to_rgb()`). Run [`audit_json`] as well to catch unknown/misspelled
/// keys and exact light/dark key asymmetry in raw `theme.json`.
pub fn audit(theme: &Theme, profile: AuditProfile) -> ThemeAuditReport {
    let mut issues = Vec::new();

    for key in required_colors(profile) {
        match theme.color(key) {
            None => issues.push(ThemeAuditIssue::MissingColor { key: key.into() }),
            Some(adaptive) => {
                if adaptive_appearances_equal(adaptive)
                    && !EQUAL_APPEARANCE_ALLOWLIST.contains(&key)
                {
                    issues.push(ThemeAuditIssue::IdenticalAppearances { key: key.into() });
                }
            }
        }
    }

    for key in required_numbers(profile) {
        match theme.number(key) {
            None => issues.push(ThemeAuditIssue::MissingNumber { key: key.into() }),
            Some(v) => validate_number_value(key, v, &mut issues),
        }
    }

    for &(text_key, leading_key) in TYPE_STEPS {
        if let (Some(t), Some(l)) = (theme.number(text_key), theme.number(leading_key)) {
            validate_leading_pair(text_key, leading_key, t, l, &mut issues);
        }
    }

    if let Some(sans) = theme.font_sans.as_deref()
        && sans.trim().is_empty()
    {
        issues.push(ThemeAuditIssue::MissingFont {
            key: "font-sans".into(),
        });
    }
    if let Some(mono) = theme.font_mono.as_deref()
        && mono.trim().is_empty()
    {
        issues.push(ThemeAuditIssue::MissingFont {
            key: "font-mono".into(),
        });
    }

    ThemeAuditReport { issues }
}

/// Audits the compiled-in fallback snapshot theme against `profile`.
pub fn audit_snapshot(profile: AuditProfile) -> ThemeAuditReport {
    audit(&SNAPSHOT, profile)
}

/// Audits raw `theme.json` source text against `profile` without `serde_json` (Track B).
///
/// Detects missing required keys, invalid lengths or line heights, unrecognized
/// color syntax, light/dark key asymmetry, identical light/dark values, and
/// unknown keys (with Levenshtein edit-distance `<= 2` suggestions; custom
/// `app-*` and `brand-*` keys are exempted).
pub fn audit_json(raw_json: &str, profile: AuditProfile) -> Result<ThemeAuditReport, String> {
    let sections = parse_css_vars_sections(raw_json)?;
    let mut issues = Vec::new();

    let known_theme: Vec<&str> = SHADCN_BASE_NUMBERS
        .iter()
        .chain(AGENTUI_EXTRA_NUMBERS.iter())
        .chain(["font-sans", "font-mono"].iter())
        .copied()
        .collect();
    let known_colors: Vec<&str> = SHADCN_BASE_COLORS
        .iter()
        .chain(AGENTUI_EXTRA_COLORS.iter())
        .copied()
        .collect();

    for key in required_numbers(profile) {
        match sections.theme.get(key) {
            None => issues.push(ThemeAuditIssue::MissingNumber { key: key.into() }),
            Some(raw) => match parse_length_px(raw) {
                None => issues.push(ThemeAuditIssue::InvalidNumber {
                    key: key.into(),
                    reason: format!("expected length in px or rem (got `{raw}`)"),
                }),
                Some(v) => validate_number_value(key, v, &mut issues),
            },
        }
    }

    for &(text_key, leading_key) in TYPE_STEPS {
        if let (Some(tr), Some(lr)) = (
            sections.theme.get(text_key),
            sections.theme.get(leading_key),
        ) && let (Some(t), Some(l)) = (parse_length_px(tr), parse_length_px(lr))
        {
            validate_leading_pair(text_key, leading_key, t, l, &mut issues);
        }
    }

    for &key in &["font-sans", "font-mono"] {
        if sections.theme.get(key).is_none_or(|v| v.trim().is_empty()) {
            issues.push(ThemeAuditIssue::MissingFont { key: key.into() });
        }
    }

    for key in required_colors(profile) {
        if !sections.light.contains_key(key) && !sections.dark.contains_key(key) {
            issues.push(ThemeAuditIssue::MissingColor { key: key.into() });
        }
    }

    let all_color_keys: BTreeSet<&str> = sections
        .light
        .keys()
        .chain(sections.dark.keys())
        .map(String::as_str)
        .collect();
    for key in all_color_keys {
        match (sections.light.get(key), sections.dark.get(key)) {
            (Some(_), None) => issues.push(ThemeAuditIssue::AppearanceMismatch {
                key: key.into(),
                present_in: "light",
                missing_in: "dark",
            }),
            (None, Some(_)) => issues.push(ThemeAuditIssue::AppearanceMismatch {
                key: key.into(),
                present_in: "dark",
                missing_in: "light",
            }),
            (Some(lv), Some(dv))
                if lv.trim() == dv.trim() && !EQUAL_APPEARANCE_ALLOWLIST.contains(&key) =>
            {
                issues.push(ThemeAuditIssue::IdenticalAppearances { key: key.into() });
            }
            _ => {}
        }
    }

    for key in sections.theme.keys() {
        if !known_theme.contains(&key.as_str()) && !is_custom_extension(key) {
            issues.push(ThemeAuditIssue::UnknownKey {
                section: "theme",
                key: key.clone(),
                suggestion: closest_known(key, &known_theme),
            });
        }
    }

    for (section_name, table) in [("light", &sections.light), ("dark", &sections.dark)] {
        for (key, value) in table {
            if !is_plausible_color(value) {
                issues.push(ThemeAuditIssue::InvalidColor {
                    section: section_name,
                    key: key.clone(),
                    value: value.clone(),
                });
            }
            if !known_colors.contains(&key.as_str()) && !is_custom_extension(key) {
                issues.push(ThemeAuditIssue::UnknownKey {
                    section: section_name,
                    key: key.clone(),
                    suggestion: closest_known(key, &known_colors),
                });
            }
        }
    }

    Ok(ThemeAuditReport { issues })
}

/// Runs a one-shot debug-only startup audit against the active `nsh_base::theme()`.
///
/// Compiles to a no-op in release builds. In debug builds it executes at most
/// once per process and prints any findings to `stderr`.
pub fn debug_audit_once(profile: AuditProfile) {
    #[cfg(debug_assertions)]
    {
        static ONCE: Once = Once::new();
        debug_audit_with(&ONCE, profile, nsh_base::theme, |report| {
            eprintln!("[shadcn-nsh] {report}")
        });
    }
    #[cfg(not(debug_assertions))]
    let _ = profile;
}

#[cfg(any(debug_assertions, test))]
fn debug_audit_with<T, G, L>(once: &Once, profile: AuditProfile, get_theme: G, log: L)
where
    T: std::ops::Deref<Target = Theme>,
    G: FnOnce() -> T,
    L: FnOnce(&ThemeAuditReport),
{
    once.call_once(|| {
        let active = get_theme();
        let report = audit(&active, profile);
        if !report.is_clean() {
            log(&report);
        }
    });
}

// ---------------------------------------------------------------------------
// 4. Internal validation, OKLCH math, presets, and minimal JSON I/O
// ---------------------------------------------------------------------------

fn adaptive_appearances_equal(color: AdaptiveColor) -> bool {
    let l = color.light.to_rgb();
    let d = color.dark.to_rgb();
    const EPS: f32 = 1e-4;
    (l.r - d.r).abs() <= EPS
        && (l.g - d.g).abs() <= EPS
        && (l.b - d.b).abs() <= EPS
        && (l.a - d.a).abs() <= EPS
}

fn validate_number_value(key: &str, v: f32, issues: &mut Vec<ThemeAuditIssue>) {
    if !v.is_finite() {
        issues.push(ThemeAuditIssue::InvalidNumber {
            key: key.into(),
            reason: "value is not finite".into(),
        });
    } else if key.starts_with("radius") && v < 0.0 {
        issues.push(ThemeAuditIssue::InvalidNumber {
            key: key.into(),
            reason: format!("radius must be >= 0 (got {v})"),
        });
    } else if key.starts_with("text-") && v <= 0.0 {
        issues.push(ThemeAuditIssue::InvalidNumber {
            key: key.into(),
            reason: format!("text size must be > 0 (got {v})"),
        });
    }
}

fn validate_leading_pair(
    text_key: &str,
    leading_key: &str,
    text_px: f32,
    leading_px: f32,
    issues: &mut Vec<ThemeAuditIssue>,
) {
    if leading_px < text_px {
        issues.push(ThemeAuditIssue::InvalidNumber {
            key: leading_key.into(),
            reason: format!("line height ({leading_px}) is smaller than `{text_key}` ({text_px})"),
        });
    }
}

fn required_numbers(profile: AuditProfile) -> Vec<&'static str> {
    let mut keys = SHADCN_BASE_NUMBERS.to_vec();
    if profile == AuditProfile::AgentUiFull {
        keys.extend_from_slice(AGENTUI_EXTRA_NUMBERS);
    }
    keys
}

fn required_colors(profile: AuditProfile) -> Vec<&'static str> {
    let mut keys = SHADCN_BASE_COLORS.to_vec();
    if profile == AuditProfile::AgentUiFull {
        keys.extend_from_slice(AGENTUI_EXTRA_COLORS);
    }
    keys
}

fn is_custom_extension(key: &str) -> bool {
    key.starts_with("app-") || key.starts_with("brand-")
}

fn round2(v: f32) -> f32 {
    (v * 100.0).round() / 100.0
}

fn format_px(v: f32) -> String {
    let r = round2(v);
    if (r - r.round()).abs() < 1e-4 {
        format!("{}px", r.round() as i32)
    } else {
        let s = format!("{r:.2}");
        format!("{}px", s.trim_end_matches('0').trim_end_matches('.'))
    }
}

fn parse_length_px(raw: &str) -> Option<f32> {
    let s = raw.trim();
    if let Some(rem) = s.strip_suffix("rem") {
        let v = rem.trim().parse::<f32>().ok()?;
        v.is_finite().then_some(v * 16.0)
    } else if let Some(px_str) = s.strip_suffix("px") {
        let v = px_str.trim().parse::<f32>().ok()?;
        v.is_finite().then_some(v)
    } else {
        None
    }
}

fn is_plausible_color(raw: &str) -> bool {
    let s = raw.trim();
    if s == "transparent" {
        return true;
    }
    if s.starts_with("oklch(") {
        return parse_oklch(s).is_some();
    }
    if let Some(hex) = s.strip_prefix('#') {
        return matches!(hex.len(), 3 | 4 | 6 | 8) && hex.bytes().all(|b| b.is_ascii_hexdigit());
    }
    for prefix in ["rgb(", "rgba(", "hsl(", "hsla("] {
        if let Some(inner) = s
            .strip_prefix(prefix)
            .and_then(|rest| rest.strip_suffix(')'))
        {
            return !inner.trim().is_empty();
        }
    }
    false
}

fn write_json_object(
    out: &mut String,
    name: &str,
    map: &BTreeMap<String, String>,
    trailing_comma: bool,
) {
    out.push_str("    \"");
    out.push_str(name);
    out.push_str("\": {\n");
    let len = map.len();
    for (i, (k, v)) in map.iter().enumerate() {
        out.push_str("      \"");
        push_json_escaped(out, k);
        out.push_str("\": \"");
        push_json_escaped(out, v);
        out.push('"');
        if i + 1 < len {
            out.push(',');
        }
        out.push('\n');
    }
    out.push_str("    }");
    if trailing_comma {
        out.push(',');
    }
    out.push('\n');
}

fn push_json_escaped(out: &mut String, s: &str) {
    for ch in s.chars() {
        match ch {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            c if (c as u32) < 0x20 => {
                use fmt::Write as _;
                let _ = write!(out, "\\u{:04x}", c as u32);
            }
            c => out.push(c),
        }
    }
}

fn levenshtein(a: &str, b: &str) -> usize {
    let a: Vec<char> = a.chars().collect();
    let b: Vec<char> = b.chars().collect();
    let mut prev: Vec<usize> = (0..=b.len()).collect();
    let mut curr = vec![0; b.len() + 1];
    for (i, &ca) in a.iter().enumerate() {
        curr[0] = i + 1;
        for (j, &cb) in b.iter().enumerate() {
            let cost = usize::from(ca != cb);
            curr[j + 1] = (prev[j + 1] + 1).min(curr[j] + 1).min(prev[j] + cost);
        }
        std::mem::swap(&mut prev, &mut curr);
    }
    prev[b.len()]
}

fn closest_known(key: &str, candidates: &[&str]) -> Option<String> {
    let mut best: Option<(&str, usize)> = None;
    for &c in candidates {
        let d = levenshtein(key, c);
        if d <= 2 && best.is_none_or(|(_, bd)| d < bd) {
            best = Some((c, d));
        }
    }
    best.map(|(c, _)| c.to_owned())
}

#[derive(Debug, Clone, Copy)]
struct Oklch {
    l: f64,
    c: f64,
    h: Option<f64>,
    a: f64,
}

fn parse_oklch(raw: &str) -> Option<Oklch> {
    let s = raw.trim();
    if s == "transparent" {
        return Some(Oklch {
            l: 0.0,
            c: 0.0,
            h: None,
            a: 0.0,
        });
    }
    let body = s.strip_prefix("oklch(")?.strip_suffix(')')?.trim();
    let (chans, alpha) = match body.split_once('/') {
        Some((c, a)) => (c.trim(), Some(a.trim())),
        None => (body, None),
    };
    let parts: Vec<&str> = chans.split_whitespace().collect();
    if parts.len() != 3 {
        return None;
    }
    let parse_val = |tok: &str, pct_scale: f64| -> Option<f64> {
        let v = if let Some(p) = tok.strip_suffix('%') {
            (p.parse::<f64>().ok()? / 100.0) * pct_scale
        } else {
            tok.parse::<f64>().ok()?
        };
        v.is_finite().then_some(v)
    };
    let l = parse_val(parts[0], 1.0)?;
    let c = parse_val(parts[1], 0.4)?;
    let h = if parts[2] == "none" {
        None
    } else {
        let h_tok = parts[2].strip_suffix("deg").unwrap_or(parts[2]);
        let h_val = h_tok.parse::<f64>().ok()?;
        if !h_val.is_finite() {
            return None;
        }
        if c == 0.0 { None } else { Some(h_val) }
    };
    let a = match alpha {
        Some(a_tok) => parse_val(a_tok, 1.0)?,
        None => 1.0,
    };
    Some(Oklch { l, c, h, a })
}

fn mix_oklch(x: Oklch, wx: f64, y: Oklch, wy: f64) -> Oklch {
    let sum = wx + wy;
    let p = wx / sum;
    let q = wy / sum;
    let a = x.a * p + y.a * q;
    if a == 0.0 {
        return Oklch {
            l: 0.0,
            c: 0.0,
            h: None,
            a: 0.0,
        };
    }
    let (xl, xc) = if x.a == 0.0 { (y.l, y.c) } else { (x.l, x.c) };
    let (yl, yc) = if y.a == 0.0 { (x.l, x.c) } else { (y.l, y.c) };
    let l = (xl * x.a * p + yl * y.a * q) / a;
    let c = (xc * x.a * p + yc * y.a * q) / a;
    let h = match (x.h, y.h) {
        (Some(hx), Some(hy)) => {
            let mut d = hy - hx;
            if d > 180.0 {
                d -= 360.0;
            }
            if d < -180.0 {
                d += 360.0;
            }
            Some((hx + d * q + 360.0).rem_euclid(360.0))
        }
        (hx, hy) => hx.or(hy),
    };
    Oklch {
        l,
        c,
        h: if c == 0.0 { None } else { h },
        a: sum.min(1.0) * a,
    }
}

fn format_oklch(c: Oklch) -> String {
    let fmt_f = |v: f64, digits: usize| -> String {
        let s = format!("{v:.digits$}");
        let trimmed = s.trim_end_matches('0').trim_end_matches('.');
        if trimmed == "-0" {
            "0".into()
        } else {
            trimmed.into()
        }
    };
    let h = c.h.map_or_else(|| "0".into(), |v| fmt_f(v, 3));
    let body = format!("{} {} {}", fmt_f(c.l, 4), fmt_f(c.c, 4), h);
    if c.a >= 1.0 {
        format!("oklch({body})")
    } else {
        format!("oklch({body} / {}%)", fmt_f(c.a * 100.0, 2))
    }
}

fn recompute_derived_appearance(
    is_dark: bool,
    palette_changed: bool,
    colors: &mut BTreeMap<String, String>,
    explicit: &BTreeMap<String, String>,
) {
    let fg = colors.get("foreground").and_then(|s| parse_oklch(s));
    let sec = colors.get("secondary").and_then(|s| parse_oklch(s));
    let mut_c = colors.get("muted").and_then(|s| parse_oklch(s));
    let pri = colors.get("primary").and_then(|s| parse_oklch(s));

    let fg_changed = palette_changed || explicit.contains_key("foreground");
    let sec_changed = fg_changed || explicit.contains_key("secondary");
    let mut_changed = fg_changed || explicit.contains_key("muted");
    let pri_changed = palette_changed || explicit.contains_key("primary");

    if sec_changed
        && !explicit.contains_key("secondary-hover")
        && let (Some(s), Some(f)) = (sec, fg)
    {
        colors.insert(
            "secondary-hover".into(),
            format_oklch(mix_oklch(s, 0.95, f, 0.05)),
        );
    }
    if mut_changed
        && !explicit.contains_key("muted-hover")
        && let (Some(m), Some(f)) = (mut_c, fg)
    {
        colors.insert(
            "muted-hover".into(),
            format_oklch(mix_oklch(m, 0.95, f, 0.05)),
        );
    }
    if fg_changed
        && !explicit.contains_key("selection")
        && let Some(f) = fg
    {
        let transparent = Oklch {
            l: 0.0,
            c: 0.0,
            h: None,
            a: 0.0,
        };
        colors.insert(
            "selection".into(),
            format_oklch(mix_oklch(f, 0.18, transparent, 0.82)),
        );
    }
    if pri_changed
        && colors.contains_key("tint")
        && !explicit.contains_key("tint")
        && let Some(p) = pri
    {
        let (l, k) = if is_dark { (0.3, 0.4) } else { (0.93, 0.4) };
        colors.insert(
            "tint".into(),
            format_oklch(Oklch {
                l,
                c: p.c * k,
                h: p.h,
                a: 1.0,
            }),
        );
    }
    if pri_changed
        && colors.contains_key("tint-hover")
        && !explicit.contains_key("tint-hover")
        && let Some(p) = pri
    {
        let (l, k) = if is_dark { (0.35, 0.5) } else { (0.88, 0.5) };
        colors.insert(
            "tint-hover".into(),
            format_oklch(Oklch {
                l,
                c: p.c * k,
                h: p.h,
                a: 1.0,
            }),
        );
    }
}

struct ParsedSections {
    theme: BTreeMap<String, String>,
    light: BTreeMap<String, String>,
    dark: BTreeMap<String, String>,
}

enum JsonValue {
    Object(BTreeMap<String, JsonValue>),
    Str(String),
    Other,
}

struct JsonParser<'a> {
    src: &'a str,
    bytes: &'a [u8],
    pos: usize,
}

impl<'a> JsonParser<'a> {
    fn new(src: &'a str) -> Self {
        Self {
            src,
            bytes: src.as_bytes(),
            pos: 0,
        }
    }

    fn skip_ws(&mut self) {
        while self.pos < self.bytes.len() && self.bytes[self.pos].is_ascii_whitespace() {
            self.pos += 1;
        }
    }

    fn peek(&self) -> Option<u8> {
        self.bytes.get(self.pos).copied()
    }

    fn parse_root(&mut self) -> Result<JsonValue, String> {
        let value = self.parse_value()?;
        self.skip_ws();
        if self.pos != self.bytes.len() {
            return Err(format!("trailing characters at byte {}", self.pos));
        }
        Ok(value)
    }

    fn parse_value(&mut self) -> Result<JsonValue, String> {
        self.skip_ws();
        match self.peek() {
            Some(b'{') => self.parse_object().map(JsonValue::Object),
            Some(b'[') => self.parse_array().map(|()| JsonValue::Other),
            Some(b'"') => self.parse_string().map(JsonValue::Str),
            Some(b't') => self.expect_literal(b"true").map(|()| JsonValue::Other),
            Some(b'f') => self.expect_literal(b"false").map(|()| JsonValue::Other),
            Some(b'n') => self.expect_literal(b"null").map(|()| JsonValue::Other),
            Some(b'-' | b'0'..=b'9') => self.parse_number().map(|()| JsonValue::Other),
            Some(b) => Err(format!(
                "unexpected byte `{}` at offset {}",
                b as char, self.pos
            )),
            None => Err("unexpected end of JSON input".into()),
        }
    }

    fn expect_literal(&mut self, lit: &[u8]) -> Result<(), String> {
        if self.bytes[self.pos..].starts_with(lit) {
            self.pos += lit.len();
            Ok(())
        } else {
            Err(format!("invalid literal at byte {}", self.pos))
        }
    }

    fn parse_number(&mut self) -> Result<(), String> {
        let start = self.pos;
        if self.peek() == Some(b'-') {
            self.pos += 1;
        }
        if !matches!(self.peek(), Some(b'0'..=b'9')) {
            return Err(format!("invalid number at byte {start}"));
        }
        while matches!(self.peek(), Some(b'0'..=b'9')) {
            self.pos += 1;
        }
        if self.peek() == Some(b'.') {
            self.pos += 1;
            if !matches!(self.peek(), Some(b'0'..=b'9')) {
                return Err(format!("invalid fractional number at byte {start}"));
            }
            while matches!(self.peek(), Some(b'0'..=b'9')) {
                self.pos += 1;
            }
        }
        if matches!(self.peek(), Some(b'e' | b'E')) {
            self.pos += 1;
            if matches!(self.peek(), Some(b'+' | b'-')) {
                self.pos += 1;
            }
            if !matches!(self.peek(), Some(b'0'..=b'9')) {
                return Err(format!("invalid exponent at byte {start}"));
            }
            while matches!(self.peek(), Some(b'0'..=b'9')) {
                self.pos += 1;
            }
        }
        Ok(())
    }

    fn parse_array(&mut self) -> Result<(), String> {
        self.pos += 1; // '['
        self.skip_ws();
        if self.peek() == Some(b']') {
            self.pos += 1;
            return Ok(());
        }
        loop {
            let _ = self.parse_value()?;
            self.skip_ws();
            match self.peek() {
                Some(b',') => self.pos += 1,
                Some(b']') => {
                    self.pos += 1;
                    return Ok(());
                }
                _ => return Err(format!("expected `,` or `]` at byte {}", self.pos)),
            }
        }
    }

    fn parse_object(&mut self) -> Result<BTreeMap<String, JsonValue>, String> {
        self.pos += 1; // '{'
        let mut map = BTreeMap::new();
        self.skip_ws();
        if self.peek() == Some(b'}') {
            self.pos += 1;
            return Ok(map);
        }
        loop {
            self.skip_ws();
            let key = self.parse_string()?;
            self.skip_ws();
            if self.peek() != Some(b':') {
                return Err(format!(
                    "expected `:` after key `{key}` at byte {}",
                    self.pos
                ));
            }
            self.pos += 1;
            let value = self.parse_value()?;
            map.insert(key, value);
            self.skip_ws();
            match self.peek() {
                Some(b',') => self.pos += 1,
                Some(b'}') => {
                    self.pos += 1;
                    return Ok(map);
                }
                _ => return Err(format!("expected `,` or `}}` at byte {}", self.pos)),
            }
        }
    }

    fn parse_string(&mut self) -> Result<String, String> {
        if self.peek() != Some(b'"') {
            return Err(format!("expected `\"` at byte {}", self.pos));
        }
        let start = self.pos;
        self.pos += 1;
        let mut out = String::new();
        while self.pos < self.bytes.len() {
            let ch = self.src[self.pos..]
                .chars()
                .next()
                .ok_or_else(|| format!("unterminated string starting at byte {start}"))?;
            self.pos += ch.len_utf8();
            match ch {
                '"' => return Ok(out),
                '\\' => {
                    let esc = self.src[self.pos..]
                        .chars()
                        .next()
                        .ok_or_else(|| format!("unterminated escape at byte {}", self.pos))?;
                    self.pos += esc.len_utf8();
                    match esc {
                        '"' => out.push('"'),
                        '\\' => out.push('\\'),
                        '/' => out.push('/'),
                        'b' => out.push('\u{0008}'),
                        'f' => out.push('\u{000C}'),
                        'n' => out.push('\n'),
                        'r' => out.push('\r'),
                        't' => out.push('\t'),
                        'u' => {
                            let code = self.parse_hex4()?;
                            let ch = char::from_u32(u32::from(code)).ok_or_else(|| {
                                format!("unsupported unicode escape \\u{code:04x}")
                            })?;
                            out.push(ch);
                        }
                        other => {
                            return Err(format!("invalid escape `\\{other}` at byte {}", self.pos));
                        }
                    }
                }
                c if (c as u32) < 0x20 => {
                    return Err(format!("unescaped control character at byte {}", self.pos));
                }
                c => out.push(c),
            }
        }
        Err(format!("unterminated string starting at byte {start}"))
    }

    fn parse_hex4(&mut self) -> Result<u16, String> {
        if self.pos + 4 > self.bytes.len() {
            return Err(format!("truncated \\u escape at byte {}", self.pos));
        }
        let hex = &self.src[self.pos..self.pos + 4];
        let val = u16::from_str_radix(hex, 16)
            .map_err(|_| format!("invalid \\u escape `{hex}` at byte {}", self.pos))?;
        self.pos += 4;
        Ok(val)
    }
}

fn parse_css_vars_sections(raw: &str) -> Result<ParsedSections, String> {
    let root = JsonParser::new(raw).parse_root()?;
    let JsonValue::Object(mut root_obj) = root else {
        return Err("theme.json root must be a JSON object".into());
    };
    let css_vars = match root_obj.remove("cssVars") {
        Some(JsonValue::Object(obj)) => obj,
        Some(_) => return Err("`cssVars` must be a JSON object".into()),
        None => return Err("missing `cssVars` object in theme.json".into()),
    };

    let extract_strings = |name: &str| -> Result<BTreeMap<String, String>, String> {
        let Some(section) = css_vars.get(name) else {
            return Err(format!("missing `cssVars.{name}` section in theme.json"));
        };
        let JsonValue::Object(entries) = section else {
            return Err(format!("`cssVars.{name}` must be a JSON object"));
        };
        let mut out = BTreeMap::new();
        for (k, v) in entries {
            let JsonValue::Str(s) = v else {
                return Err(format!("`cssVars.{name}.{k}` must be a string"));
            };
            out.insert(k.clone(), s.clone());
        }
        Ok(out)
    };

    Ok(ParsedSections {
        theme: extract_strings("theme")?,
        light: extract_strings("light")?,
        dark: extract_strings("dark")?,
    })
}

fn ensure_agentui_defaults(sections: &mut ParsedSections) {
    for &(k, v) in &[("line-mark", "1.5px"), ("radius-composer", "16px")] {
        sections.theme.entry(k.into()).or_insert_with(|| v.into());
    }
    for &(k, lv, dv) in &[
        ("code-comment", "oklch(0.4991 0 0)", "oklch(0.7092 0 0)"),
        (
            "code-keyword",
            "oklch(0.526 0.17 350)",
            "oklch(0.732 0.14 350)",
        ),
        (
            "code-string",
            "oklch(0.488 0.136 150)",
            "oklch(0.698 0.14 150)",
        ),
        (
            "code-number",
            "oklch(0.504 0.144 250)",
            "oklch(0.714 0.14 250)",
        ),
        (
            "code-function",
            "oklch(0.522 0.17 300)",
            "oklch(0.728 0.14 300)",
        ),
        ("code-type", "oklch(0.512 0.122 60)", "oklch(0.724 0.14 60)"),
        ("code-tag", "oklch(0.524 0.17 25)", "oklch(0.73 0.14 25)"),
        (
            "code-property",
            "oklch(0.496 0.092 220)",
            "oklch(0.704 0.126 220)",
        ),
        ("mark", "oklch(0.205 0 0 / 14%)", "oklch(0.947 0 0 / 14%)"),
        (
            "mark-current",
            "oklch(0.205 0 0 / 30%)",
            "oklch(0.947 0 0 / 30%)",
        ),
        ("qr-background", "oklch(1 0 0)", "oklch(1 0 0)"),
        ("qr-foreground", "oklch(0 0 0)", "oklch(0 0 0)"),
        ("tint", "oklch(0.93 0 0)", "oklch(0.3 0 0)"),
        ("tint-hover", "oklch(0.88 0 0)", "oklch(0.35 0 0)"),
    ] {
        sections.light.entry(k.into()).or_insert_with(|| lv.into());
        sections.dark.entry(k.into()).or_insert_with(|| dv.into());
    }
}

/// Neutral ramp overrides aligned 1:1 with `scripts/merge-theme.mjs`.
fn palette_deltas(palette: BasePalette) -> &'static [(&'static str, &'static str, &'static str)] {
    match palette {
        BasePalette::Neutral => &[],
        BasePalette::Zinc => &[
            ("background", "oklch(1 0 0)", "oklch(0.141 0.005 285.823)"),
            (
                "foreground",
                "oklch(0.141 0.005 285.823)",
                "oklch(0.985 0 0)",
            ),
            ("card", "oklch(1 0 0)", "oklch(0.21 0.006 285.885)"),
            (
                "card-foreground",
                "oklch(0.141 0.005 285.823)",
                "oklch(0.985 0 0)",
            ),
            ("popover", "oklch(1 0 0)", "oklch(0.225 0.006 285.885)"),
            (
                "popover-foreground",
                "oklch(0.141 0.005 285.823)",
                "oklch(0.985 0 0)",
            ),
            (
                "primary",
                "oklch(0.21 0.006 285.885)",
                "oklch(0.92 0.004 286.32)",
            ),
            (
                "primary-foreground",
                "oklch(0.985 0 0)",
                "oklch(0.21 0.006 285.885)",
            ),
            (
                "secondary",
                "oklch(0.967 0.001 286.375)",
                "oklch(0.274 0.006 286.033)",
            ),
            (
                "secondary-foreground",
                "oklch(0.21 0.006 285.885)",
                "oklch(0.985 0 0)",
            ),
            (
                "muted",
                "oklch(0.967 0.001 286.375)",
                "oklch(0.274 0.006 286.033)",
            ),
            (
                "muted-foreground",
                "oklch(0.552 0.016 285.938)",
                "oklch(0.705 0.015 286.067)",
            ),
            (
                "subtle-foreground",
                "oklch(0.59 0.014 285.938)",
                "oklch(0.64 0.014 286.067)",
            ),
            (
                "accent",
                "oklch(0.967 0.001 286.375)",
                "oklch(0.274 0.006 286.033)",
            ),
            (
                "accent-foreground",
                "oklch(0.21 0.006 285.885)",
                "oklch(0.985 0 0)",
            ),
            ("border", "oklch(0.92 0.004 286.32)", "oklch(1 0 0 / 10%)"),
            (
                "input",
                "oklch(0.642 0.008 286.32)",
                "oklch(0.985 0 0 / 38%)",
            ),
            (
                "field",
                "oklch(0.881 0.005 286.32)",
                "oklch(0.985 0 0 / 15%)",
            ),
            (
                "ring",
                "oklch(0.705 0.015 286.067)",
                "oklch(0.552 0.016 285.938)",
            ),
            (
                "frame",
                "oklch(0.955 0.002 286.375)",
                "oklch(0.12 0.005 285.823)",
            ),
            ("sidebar", "oklch(0.985 0 0)", "oklch(0.17 0.005 285.85)"),
            (
                "sidebar-foreground",
                "oklch(0.141 0.005 285.823)",
                "oklch(0.985 0 0)",
            ),
            (
                "sidebar-primary",
                "oklch(0.21 0.006 285.885)",
                "oklch(0.92 0.004 286.32)",
            ),
            (
                "sidebar-primary-foreground",
                "oklch(0.985 0 0)",
                "oklch(0.21 0.006 285.885)",
            ),
            (
                "sidebar-accent",
                "oklch(0.967 0.001 286.375)",
                "oklch(0.25 0.006 286.033)",
            ),
            (
                "sidebar-accent-foreground",
                "oklch(0.21 0.006 285.885)",
                "oklch(0.985 0 0)",
            ),
            (
                "sidebar-border",
                "oklch(0.92 0.004 286.32)",
                "oklch(1 0 0 / 10%)",
            ),
            (
                "sidebar-ring",
                "oklch(0.705 0.015 286.067)",
                "oklch(0.552 0.016 285.938)",
            ),
            (
                "sidebar-tree",
                "oklch(0.801 0.006 286.32)",
                "oklch(0.985 0 0 / 30%)",
            ),
        ],
        BasePalette::Slate => &[
            ("background", "oklch(1 0 0)", "oklch(0.129 0.042 264.695)"),
            (
                "foreground",
                "oklch(0.129 0.042 264.695)",
                "oklch(0.984 0.003 247.858)",
            ),
            ("card", "oklch(1 0 0)", "oklch(0.208 0.042 265.755)"),
            (
                "card-foreground",
                "oklch(0.129 0.042 264.695)",
                "oklch(0.984 0.003 247.858)",
            ),
            ("popover", "oklch(1 0 0)", "oklch(0.225 0.042 265.755)"),
            (
                "popover-foreground",
                "oklch(0.129 0.042 264.695)",
                "oklch(0.984 0.003 247.858)",
            ),
            (
                "primary",
                "oklch(0.208 0.042 265.755)",
                "oklch(0.929 0.013 255.508)",
            ),
            (
                "primary-foreground",
                "oklch(0.984 0.003 247.858)",
                "oklch(0.208 0.042 265.755)",
            ),
            (
                "secondary",
                "oklch(0.968 0.007 247.896)",
                "oklch(0.279 0.041 260.031)",
            ),
            (
                "secondary-foreground",
                "oklch(0.208 0.042 265.755)",
                "oklch(0.984 0.003 247.858)",
            ),
            (
                "muted",
                "oklch(0.968 0.007 247.896)",
                "oklch(0.279 0.041 260.031)",
            ),
            (
                "muted-foreground",
                "oklch(0.554 0.046 257.417)",
                "oklch(0.704 0.04 256.788)",
            ),
            (
                "subtle-foreground",
                "oklch(0.6 0.04 257.417)",
                "oklch(0.64 0.035 256.788)",
            ),
            (
                "accent",
                "oklch(0.968 0.007 247.896)",
                "oklch(0.279 0.041 260.031)",
            ),
            (
                "accent-foreground",
                "oklch(0.208 0.042 265.755)",
                "oklch(0.984 0.003 247.858)",
            ),
            ("border", "oklch(0.929 0.013 255.508)", "oklch(1 0 0 / 10%)"),
            (
                "input",
                "oklch(0.642 0.025 256.788)",
                "oklch(0.984 0.003 247.858 / 38%)",
            ),
            (
                "field",
                "oklch(0.881 0.016 255.508)",
                "oklch(0.984 0.003 247.858 / 15%)",
            ),
            (
                "ring",
                "oklch(0.704 0.04 256.788)",
                "oklch(0.551 0.027 264.364)",
            ),
            (
                "frame",
                "oklch(0.955 0.008 247.896)",
                "oklch(0.115 0.038 264.695)",
            ),
            (
                "sidebar",
                "oklch(0.984 0.003 247.858)",
                "oklch(0.165 0.04 265.0)",
            ),
            (
                "sidebar-foreground",
                "oklch(0.129 0.042 264.695)",
                "oklch(0.984 0.003 247.858)",
            ),
            (
                "sidebar-primary",
                "oklch(0.208 0.042 265.755)",
                "oklch(0.929 0.013 255.508)",
            ),
            (
                "sidebar-primary-foreground",
                "oklch(0.984 0.003 247.858)",
                "oklch(0.208 0.042 265.755)",
            ),
            (
                "sidebar-accent",
                "oklch(0.968 0.007 247.896)",
                "oklch(0.25 0.041 260.031)",
            ),
            (
                "sidebar-accent-foreground",
                "oklch(0.208 0.042 265.755)",
                "oklch(0.984 0.003 247.858)",
            ),
            (
                "sidebar-border",
                "oklch(0.929 0.013 255.508)",
                "oklch(1 0 0 / 10%)",
            ),
            (
                "sidebar-ring",
                "oklch(0.704 0.04 256.788)",
                "oklch(0.551 0.027 264.364)",
            ),
            (
                "sidebar-tree",
                "oklch(0.801 0.022 256.788)",
                "oklch(0.984 0.003 247.858 / 30%)",
            ),
        ],
        BasePalette::Stone => &[
            ("background", "oklch(1 0 0)", "oklch(0.147 0.004 49.25)"),
            (
                "foreground",
                "oklch(0.147 0.004 49.25)",
                "oklch(0.985 0.001 106.423)",
            ),
            ("card", "oklch(1 0 0)", "oklch(0.216 0.006 56.043)"),
            (
                "card-foreground",
                "oklch(0.147 0.004 49.25)",
                "oklch(0.985 0.001 106.423)",
            ),
            ("popover", "oklch(1 0 0)", "oklch(0.23 0.006 56.043)"),
            (
                "popover-foreground",
                "oklch(0.147 0.004 49.25)",
                "oklch(0.985 0.001 106.423)",
            ),
            (
                "primary",
                "oklch(0.216 0.006 56.043)",
                "oklch(0.923 0.003 48.717)",
            ),
            (
                "primary-foreground",
                "oklch(0.985 0.001 106.423)",
                "oklch(0.216 0.006 56.043)",
            ),
            (
                "secondary",
                "oklch(0.97 0.001 106.424)",
                "oklch(0.268 0.007 34.298)",
            ),
            (
                "secondary-foreground",
                "oklch(0.216 0.006 56.043)",
                "oklch(0.985 0.001 106.423)",
            ),
            (
                "muted",
                "oklch(0.97 0.001 106.424)",
                "oklch(0.268 0.007 34.298)",
            ),
            (
                "muted-foreground",
                "oklch(0.553 0.013 58.071)",
                "oklch(0.709 0.01 56.259)",
            ),
            (
                "subtle-foreground",
                "oklch(0.59 0.011 58.071)",
                "oklch(0.64 0.01 56.259)",
            ),
            (
                "accent",
                "oklch(0.97 0.001 106.424)",
                "oklch(0.268 0.007 34.298)",
            ),
            (
                "accent-foreground",
                "oklch(0.216 0.006 56.043)",
                "oklch(0.985 0.001 106.423)",
            ),
            ("border", "oklch(0.923 0.003 48.717)", "oklch(1 0 0 / 10%)"),
            (
                "input",
                "oklch(0.642 0.008 56.043)",
                "oklch(0.985 0.001 106.423 / 38%)",
            ),
            (
                "field",
                "oklch(0.881 0.005 48.717)",
                "oklch(0.985 0.001 106.423 / 15%)",
            ),
            (
                "ring",
                "oklch(0.709 0.01 56.259)",
                "oklch(0.553 0.013 58.071)",
            ),
            (
                "frame",
                "oklch(0.955 0.002 106.424)",
                "oklch(0.125 0.004 49.25)",
            ),
            (
                "sidebar",
                "oklch(0.985 0.001 106.423)",
                "oklch(0.175 0.005 52.0)",
            ),
            (
                "sidebar-foreground",
                "oklch(0.147 0.004 49.25)",
                "oklch(0.985 0.001 106.423)",
            ),
            (
                "sidebar-primary",
                "oklch(0.216 0.006 56.043)",
                "oklch(0.923 0.003 48.717)",
            ),
            (
                "sidebar-primary-foreground",
                "oklch(0.985 0.001 106.423)",
                "oklch(0.216 0.006 56.043)",
            ),
            (
                "sidebar-accent",
                "oklch(0.97 0.001 106.424)",
                "oklch(0.25 0.007 34.298)",
            ),
            (
                "sidebar-accent-foreground",
                "oklch(0.216 0.006 56.043)",
                "oklch(0.985 0.001 106.423)",
            ),
            (
                "sidebar-border",
                "oklch(0.923 0.003 48.717)",
                "oklch(1 0 0 / 10%)",
            ),
            (
                "sidebar-ring",
                "oklch(0.709 0.01 56.259)",
                "oklch(0.553 0.013 58.071)",
            ),
            (
                "sidebar-tree",
                "oklch(0.801 0.007 56.043)",
                "oklch(0.985 0.001 106.423 / 30%)",
            ),
        ],
    }
}

#[cfg(test)]
mod tests {
    use std::sync::atomic::{AtomicUsize, Ordering};

    use super::*;

    #[test]
    fn snapshot_passes_shadcn_base_and_agentui_full_audits() {
        let base_report = audit_snapshot(AuditProfile::ShadcnBase);
        assert!(base_report.is_clean(), "{base_report}");

        let full_report = audit_snapshot(AuditProfile::AgentUiFull);
        assert!(full_report.is_clean(), "{full_report}");

        let json_report = audit_json(THEME_JSON, AuditProfile::AgentUiFull).unwrap();
        assert!(json_report.is_clean(), "{json_report}");
    }

    #[test]
    fn neutral_builder_preserves_snapshot_without_drift() {
        let built = ThemeBuilder::new().to_json();
        let snapshot_sections = parse_css_vars_sections(THEME_JSON).unwrap();
        let built_sections = parse_css_vars_sections(&built).unwrap();

        assert_eq!(built_sections.theme, snapshot_sections.theme);
        assert_eq!(built_sections.light, snapshot_sections.light);
        assert_eq!(built_sections.dark, snapshot_sections.dark);
    }

    #[test]
    fn all_palettes_build_and_pass_audit() {
        for (name, palette) in [
            ("neutral", BasePalette::Neutral),
            ("zinc", BasePalette::Zinc),
            ("slate", BasePalette::Slate),
            ("stone", BasePalette::Stone),
        ] {
            assert_eq!(BasePalette::parse(name), Some(palette));
            assert_eq!(palette.as_str(), name);

            let (theme, report) = ThemeBuilder::new()
                .palette(palette)
                .build_checked(AuditProfile::AgentUiFull)
                .expect("preset builds");
            assert!(
                report.is_clean(),
                "palette `{name}` audit failed:\n{report}"
            );
            assert!(theme.color("background").is_some());
            assert!(theme.color("secondary-hover").is_some());
        }
        assert_eq!(BasePalette::parse("unknown"), None);
    }

    #[test]
    fn shadcn_base_profile_allows_omitting_agentui_extensions() {
        let builder = ThemeBuilder::new().with_agentui_extensions(false);
        let (_, base_report) = builder
            .build_checked(AuditProfile::ShadcnBase)
            .expect("base-only theme builds");
        assert!(base_report.is_clean(), "{base_report}");

        let (_, full_report) = builder
            .build_checked(AuditProfile::AgentUiFull)
            .expect("base-only theme parses");
        assert!(full_report.has_errors());
        assert!(full_report.issues.contains(&ThemeAuditIssue::MissingColor {
            key: "code-keyword".into(),
        }));
        assert!(
            full_report
                .issues
                .contains(&ThemeAuditIssue::MissingNumber {
                    key: "radius-composer".into(),
                })
        );
    }

    #[test]
    fn radius_ladder_computes_steps_and_respects_explicit_overrides() {
        let scale = RadiusScale::from_base(8.0);
        assert_eq!(scale.xs, 3.2);
        assert_eq!(scale.sm, 4.8);
        assert_eq!(scale.md, 6.4);
        assert_eq!(scale.lg, 8.0);
        assert_eq!(scale.xl, 11.2);
        assert_eq!(scale.xl2, 14.4);

        let json = ThemeBuilder::new()
            .radius(8.0)
            .number("radius-xl", 12.0)
            .to_json();
        let sections = parse_css_vars_sections(&json).unwrap();
        assert_eq!(
            sections.theme.get("radius").map(String::as_str),
            Some("8px")
        );
        assert_eq!(
            sections.theme.get("radius-xs").map(String::as_str),
            Some("3.2px")
        );
        assert_eq!(
            sections.theme.get("radius-md").map(String::as_str),
            Some("6.4px")
        );
        assert_eq!(
            sections.theme.get("radius-xl").map(String::as_str),
            Some("12px")
        );
        assert_eq!(
            sections.theme.get("radius-2xl").map(String::as_str),
            Some("14.4px")
        );
    }

    #[test]
    fn derived_colors_recompute_and_respect_explicit_overrides() {
        let json = ThemeBuilder::new()
            .primary("oklch(0.546 0.245 262.881)", "oklch(0.623 0.214 259.815)")
            .light_color("secondary-hover", "oklch(0.9 0.02 260)")
            .to_json();
        let sections = parse_css_vars_sections(&json).unwrap();

        // Explicit secondary-hover wins.
        assert_eq!(
            sections.light.get("secondary-hover").map(String::as_str),
            Some("oklch(0.9 0.02 260)")
        );
        // Tint & tint-hover derive from the new blue primary (non-zero chroma + hue).
        assert_eq!(
            sections.light.get("tint").map(String::as_str),
            Some("oklch(0.93 0.098 262.881)")
        );
        assert_eq!(
            sections.dark.get("tint-hover").map(String::as_str),
            Some("oklch(0.35 0.107 259.815)")
        );

        // Disabling recompute_derived keeps the snapshot tint untouched.
        let frozen = ThemeBuilder::new()
            .recompute_derived(false)
            .primary("oklch(0.546 0.245 262.881)", "oklch(0.623 0.214 259.815)")
            .to_json();
        let frozen_sections = parse_css_vars_sections(&frozen).unwrap();
        assert_eq!(
            frozen_sections.light.get("tint").map(String::as_str),
            Some("oklch(0.93 0 0)")
        );
    }

    #[test]
    fn builder_rejects_negative_and_non_finite_numbers() {
        assert!(matches!(
            ThemeBuilder::new().radius(-1.0).build(),
            Err(ThemeBuildError::InvalidNumber { key, .. }) if key == "radius"
        ));
        assert!(matches!(
            ThemeBuilder::new().radius(f32::NAN).build(),
            Err(ThemeBuildError::InvalidNumber { key, .. }) if key == "radius"
        ));
        assert!(matches!(
            ThemeBuilder::new().number("text-sm", f32::INFINITY).build(),
            Err(ThemeBuildError::InvalidNumber { key, .. }) if key == "text-sm"
        ));
    }

    #[test]
    fn acme_brand_theme_builds_tokens_and_passes_audit() {
        let builder = ThemeBuilder::new()
            .palette(BasePalette::Zinc)
            .radius(8.0)
            .primary("oklch(0.546 0.245 262.881)", "oklch(0.623 0.214 259.815)")
            .primary_foreground("oklch(0.985 0 0)", "oklch(0.145 0 0)")
            .ring("oklch(0.546 0.245 262.881)", "oklch(0.623 0.214 259.815)")
            .font_sans("\"Inter\", system-ui, sans-serif")
            .color("app-accent", "oklch(0.65 0.16 250)", "oklch(0.75 0.14 250)");

        let (theme, report) = builder
            .build_checked(AuditProfile::ShadcnBase)
            .expect("acme theme builds");
        assert!(report.is_clean(), "{report}");
        assert_eq!(theme.number("radius"), Some(8.0));
        // `nsh_base::Theme::from_json` resolves a CSS font-family stack to its
        // primary concrete family name (or `None` when the stack starts with a
        // system generic such as `-apple-system`).
        assert_eq!(theme.font_sans.as_deref(), Some("Inter"));

        let _tokens = builder.build_tokens().expect("tokens build");
    }

    #[test]
    fn runtime_audit_detects_missing_identical_and_invalid_tokens() {
        // Identical light/dark color triggers warning via to_rgb() comparison.
        let same_primary = ThemeBuilder::new()
            .primary("oklch(0.5 0.1 250)", "oklch(0.5 0.1 250)")
            .build()
            .unwrap();
        let report = audit(&same_primary, AuditProfile::ShadcnBase);
        assert!(!report.has_errors());
        assert_eq!(report.warning_count(), 1);
        assert!(
            report
                .issues
                .contains(&ThemeAuditIssue::IdenticalAppearances {
                    key: "primary".into(),
                })
        );

        // Leading smaller than text triggers error.
        let tight_leading = ThemeBuilder::new()
            .number("text-sm", 16.0)
            .number("leading-sm", 12.0)
            .build()
            .unwrap();
        let report = audit(&tight_leading, AuditProfile::ShadcnBase);
        assert!(report.has_errors());
        assert!(report.issues.iter().any(|i| matches!(
            i,
            ThemeAuditIssue::InvalidNumber { key, .. } if key == "leading-sm"
        )));

        // Blank font stack triggers MissingFont in JSON audit (at runtime,
        // `nsh_base::Theme::from_json` normalizes blank stacks to `None`).
        let blank_font_json = ThemeBuilder::new().font_mono("   ").to_json();
        let report = audit_json(&blank_font_json, AuditProfile::ShadcnBase).unwrap();
        assert!(report.issues.contains(&ThemeAuditIssue::MissingFont {
            key: "font-mono".into(),
        }));
    }

    #[test]
    fn audit_json_detects_typos_asymmetry_custom_keys_and_syntax() {
        let mut sections = parse_css_vars_sections(THEME_JSON).unwrap();
        // Typo in theme and light/dark.
        sections.theme.insert("radius-med".into(), "8px".into());
        sections
            .light
            .insert("primary-forground".into(), "oklch(1 0 0)".into());
        sections
            .dark
            .insert("primary-forground".into(), "oklch(0.2 0 0)".into());
        // Valid custom extensions (`app-*` / `brand-*`) must not trigger UnknownKey.
        sections.theme.insert("brand-gutter".into(), "12px".into());
        sections
            .light
            .insert("app-banner".into(), "oklch(0.95 0.02 250)".into());
        sections
            .dark
            .insert("app-banner".into(), "oklch(0.25 0.02 250)".into());
        // Asymmetry: present only in light.
        sections
            .light
            .insert("app-only-light".into(), "oklch(0.9 0 0)".into());
        // Invalid color syntax.
        sections.dark.insert("accent".into(), "not-a-color".into());
        // Invalid length unit.
        sections.theme.insert("radius-xs".into(), "4em".into());

        // Also put `"light"` and `"theme"` inside `$comment` to verify real JSON parsing.
        let mut raw = String::from(
            "{\n  \"$comment\": \"custom \\\"light\\\" \\\"theme\\\" for acme\",\n  \"cssVars\": {\n",
        );
        write_json_object(&mut raw, "theme", &sections.theme, true);
        write_json_object(&mut raw, "light", &sections.light, true);
        write_json_object(&mut raw, "dark", &sections.dark, false);
        raw.push_str("  }\n}\n");

        let report = audit_json(&raw, AuditProfile::AgentUiFull).unwrap();
        assert!(report.has_errors());
        assert!(report.issues.contains(&ThemeAuditIssue::UnknownKey {
            section: "theme",
            key: "radius-med".into(),
            suggestion: Some("radius-md".into()),
        }));
        assert!(report.issues.contains(&ThemeAuditIssue::UnknownKey {
            section: "light",
            key: "primary-forground".into(),
            suggestion: Some("primary-foreground".into()),
        }));
        assert!(
            report
                .issues
                .contains(&ThemeAuditIssue::AppearanceMismatch {
                    key: "app-only-light".into(),
                    present_in: "light",
                    missing_in: "dark",
                })
        );
        assert!(report.issues.contains(&ThemeAuditIssue::InvalidColor {
            section: "dark",
            key: "accent".into(),
            value: "not-a-color".into(),
        }));
        assert!(report.issues.iter().any(|i| matches!(
            i,
            ThemeAuditIssue::InvalidNumber { key, .. } if key == "radius-xs"
        )));
        // Custom `app-*` and `brand-*` tokens must not be flagged as unknown.
        assert!(!report.issues.iter().any(|i| matches!(
            i,
            ThemeAuditIssue::UnknownKey { key, .. }
                if key == "app-banner" || key == "brand-gutter" || key == "app-only-light"
        )));
    }

    #[test]
    fn debug_audit_once_runs_at_most_once_and_skips_clean_themes() {
        // Verify public signature compiles.
        let _: fn(AuditProfile) = debug_audit_once;

        let clean_once = Once::new();
        let clean_logs = AtomicUsize::new(0);
        for _ in 0..3 {
            debug_audit_with(
                &clean_once,
                AuditProfile::ShadcnBase,
                || &*SNAPSHOT,
                |_| {
                    clean_logs.fetch_add(1, Ordering::SeqCst);
                },
            );
        }
        assert_eq!(clean_logs.load(Ordering::SeqCst), 0);

        let broken = ThemeBuilder::new()
            .number("text-sm", 16.0)
            .number("leading-sm", 12.0)
            .build()
            .unwrap();
        let broken_once = Once::new();
        let broken_logs = AtomicUsize::new(0);
        for _ in 0..3 {
            debug_audit_with(
                &broken_once,
                AuditProfile::ShadcnBase,
                || &broken,
                |report| {
                    assert!(report.has_errors());
                    broken_logs.fetch_add(1, Ordering::SeqCst);
                },
            );
        }
        assert_eq!(broken_logs.load(Ordering::SeqCst), 1);
    }
}
