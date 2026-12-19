# FinVoice Design System — Grok + Apple Light Theme

## 1. Visual Theme & Atmosphere
Luminous Cupertino clarity paired with Grok's crisp monochrome precision: airy `#F5F5F7` canvas, optical `#FFFFFF` squircle cards, frosted vibrancy top/bottom chrome, whisper-thin `rgba(0,0,0,0.065)` hairlines, and solid `#111113` Space-Black pill triggers accented sparingly by Apple System Blue (`#0071E3`). Zero dark-mode slabs, zero purple/neon gradients.

## 2. Color Palette & Roles
- **Cupertino Canvas (`#F5F5F7`)**: Primary page background.
- **Pure Optical White (`#FFFFFF`)**: Squircle cards, composer, tooltip, portrait stage base.
- **Grok Stone (`#EBEBED`)**: Segmented tracks, active dock pill, user chat bubbles.
- **Space Black (`#111113` / `#1D1D1F`)**: Primary display ink, CTA pills, brand dot, History chart line.
- **Apple Secondary (`#6E6E73`) & Tertiary (`#86868B`)**: Subtitles, labels, metadata.
- **Apple System Blue (`#0071E3`)**: Focus rings, Forecast median/cone, active listening pulse.
- **Semantic**: Apple Cash Green (`#15803D` / `#34C759`) inflow, Apple System Red (`#D70015`) outflow.

## 3. Typography Rules
- **Display & UI**: `-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Plus Jakarta Sans", system-ui, sans-serif` (tight-tracked `-0.032em` headings, `tabular-nums` numerals, formal sentence-case metadata with zero caps-lock monospace).

## 4. Chrome, Shapes & Native Mobile Mic
- **TopBar & Bottom Dock**: Translucent frosted glass (`backdrop-filter: saturate(180%) blur(20px)`).
- **Radii**: `24px` Apple squircles (`--radius-vault`), `14px` grouped ledger rows (`--radius-ledger`), `9999px` Grok pill triggers (`--radius-pill`).
- **Phone LAN Mic Permission**: Never redirects to `localhost`. Serving over HTTPS (`VITE_HTTPS=true bun run dev` → `:5174`) unlocks Chrome/Safari's original native `"Allow while using this site"` microphone permission modal directly inside the user's tap gesture.

## 5. Motion (Framer Motion 60fps+ GPU)
- Root wrapped in `<LazyMotion features={domMax}>` + `<MotionConfig reducedMotion={process.env.NODE_ENV === "production" ? "user" : "never"}>`.
- Odometer digit wheels (`AnimatedNumber`), `layoutId` morphing pills, magnetic spring triggers (`MagneticButton`), and subtle scroll-linked monochrome/blue SVG path drawing.
