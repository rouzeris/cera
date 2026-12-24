---
name: Cera
description: A warm, quiet skincare companion for daily rituals and private observations.
colors:
  primary: "oklch(55% .21 17)"
  on-primary: "#FFFFFF"
  light-bg: "#F3E8E2"
  light-text: "#160F0D"
  light-subtext: "#654A43"
  light-accent: "#704238"
  light-card: "#EDE0DA"
  light-glass: "#F1E5DF"
  light-bloom: "#F7EFEB"
  light-border: "#B99B90"
  dark-bg: "#100A08"
  dark-text: "#F3E8E2"
  dark-subtext: "#CDB1A5"
  dark-accent: "#DFA88D"
  dark-card: "#2A1D19"
  dark-glass: "#30221E"
  dark-bloom: "#291813"
  dark-border: "#78574C"
typography:
  display:
    fontFamily: "InterVariable, Inter, system-ui, sans-serif"
    fontSize: "clamp(2.625rem, 5vw + 1rem, 5rem)"
    fontWeight: 680
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "InterVariable, Inter, system-ui, sans-serif"
    fontSize: "clamp(1.875rem, 3vw + 0.75rem, 3.25rem)"
    fontWeight: 640
    lineHeight: 1.1
  body:
    fontFamily: "InterVariable, Inter, system-ui, sans-serif"
    fontSize: "1.0625rem"
    lineHeight: 1.65
  label:
    fontFamily: "InterVariable, Inter, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
rounded:
  chip: "18px"
  field: "14px"
  button: "16px"
  glass: "28px"
  pill: "999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.pill}"
    padding: "12px 24px"
  glass-action:
    backgroundColor: "{colors.dark-glass}"
    textColor: "{colors.dark-text}"
    rounded: "{rounded.glass}"
    padding: "8px 24px 8px 20px"
  card-app:
    backgroundColor: "{colors.dark-card}"
    textColor: "{colors.dark-text}"
    rounded: "{rounded.button}"
    padding: "16px"
---

# Design System: Cera

**Twoja cera ma swój rytm — The Day's Rhythm.**

Warm, quiet self-care: milk foam and espresso, soft copper accents and restrained lighting. The app and landing should feel related without making the landing a generic SaaS template.

## Colors and materials

The app's current values live in `constants/colors.ts`. Preserve its warm light/dark palettes, legible text, muted borders and subtle bloom. Use copper for keyboard focus.

**Never use pink.** Cera’s primary color is deep coral, `oklch(55% .21 17)` (sRGB `#CF1743`).
Use the `primary` token in both themes. Reserve it for the wordmark dot, a primary action
or a selected filter. Keep inactive borders, journal icons and timeline marks neutral.
The active tab uses bronze. Inactive tabs use neutral ink.

**The Glass Rule.** Journal's period and new-product actions and the bottom tab bar have transparent glass surfaces, not solid primary fills. `GlassBackdrop` uses Expo Blur on web and Callstack Liquid Glass on supported iOS; an opaque themed fallback protects older platforms and reduced-transparency users.

## Typography and layout

Keep the existing cera. wordmark and Inter type (with platform-appropriate tab labels). Use a clear size/weight hierarchy, scalable type and PL/UA/EN text. Prefer breathing room, flat lists, an unboxed timeline, softly rounded controls and subtle separators/shadows only where needed. Keep tab layout stable between screens.

## Components and accessibility

- Use white text on deep coral for primary buttons. Give large landing page buttons a full pill shape.
- Glass actions: 28px radius, warm toned surfaces; the journal label and icon remain visible. Use a solid fallback without changing geometry.
- Inputs: restrained themed focus rings that remain visible for keyboard users. No browser-default blue ring.
- Cards and categories: calm low-emphasis surfaces, 16px buttons, 18px categories, 14px fields as preferred targets; preserve intentional component-specific sizes.
- Landing: preserve the day-to-night ritual narrative, existing typography, language switcher, and honest real-app screenshots with synthetic data. Keep texture and animation subtle.

## Do's and Don'ts

- Do verify accessible contrast, keyboard focus, touch targets, text scaling and reduced motion/transparency.
- Do keep routine/shelf lists and journal timeline uncluttered; prioritize content over ornament.
- Do use real user photos when present and decorative product-area placeholders otherwise.
- Don't use influencer gloss, loud gradients or sterile clinical styling.
- Don't add medical claims or imply that a journal observation establishes a cause.
