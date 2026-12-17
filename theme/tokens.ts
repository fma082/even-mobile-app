/**
 * Even design tokens — the single entry point for every visual value in the app.
 *
 * Colour, spacing, radius and type come from Figma via tokens/even-tokens.json and are
 * REGENERATED (`npm run tokens`); never edit them here. Motion, element sizes and opacity
 * are authored below, because Figma does not describe them — a token re-export must never
 * silently reset the spring that makes the decision card land.
 *
 * Keep this file plain data + pure helpers (no React Native imports): app.config.ts loads it
 * at build time.
 */
import {
  colors,
  fontFamily,
  fontWeight,
  gradient,
  gradientStops,
  radius,
  spacing,
  typography,
} from './tokens.generated';

/** `#RRGGBB` + alpha → `rgba()`. Pure, so it is safe at build time too. */
export function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/**
 * The accent gradient's rotation token → LinearGradient `start`/`end`.
 * Tokens Studio measures in degrees clockwise from straight up, so 0 runs bottom-to-top and
 * the token's 100 gives a left-to-right sweep tilted slightly downward.
 */
export function gradientDirection(rotation: number = gradient.rotation) {
  const rad = (rotation * Math.PI) / 180;
  const dx = Math.sin(rad) / 2;
  const dy = -Math.cos(rad) / 2;
  return { start: { x: 0.5 - dx, y: 0.5 - dy }, end: { x: 0.5 + dx, y: 0.5 + dy } };
}

/** Fixed element sizes (dp). Geometry, not design tokens. */
const size = {
  hairline: 1,
  dot: 6,
  icon: 20,
  iconSm: 16,
  iconStroke: 1.75,
  iconButton: 40,
  focusRing: 2,
  orb: 136,
  /** The orb on the confirmation: present, but the amount is the subject there. */
  orbSm: 64,
  wordmarkHeight: 34,
  tabBarHeight: 56,
  tabBarFade: 24,
  hitSlop: 8,
} as const;

const opacity = {
  pressed: 0.7,
  disabled: 0.4,
  orbCore: 1,
  orbHalo: 0.35,
} as const;

/**
 * Motion. Everything answers a user action, except the presence `breath` (the ONE persistent
 * loop) and the decision chip `pulse`. Durations in ms.
 */
const duration = { fast: 120, base: 220, slow: 420, breath: 3600, pulse: 1400 } as const;

const spring = {
  press: { damping: 22, stiffness: 340, mass: 0.6 },
  /** Deliberately under-damped: the card overshoots slightly, then settles. */
  surface: { damping: 15, stiffness: 130, mass: 1 },
  presence: { damping: 14, stiffness: 90, mass: 1 },
  /**
   * The orb's acknowledgement on the confirmation. Tuned so its single overshoot PEAKS at
   * ~125 ms (ζ ≈ 0.34, ω ≈ 26.5 rad/s → t = π/ω_d), which is where `confirm.commit` lands the
   * haptic. Retiming one means retiming the other.
   */
  acknowledge: { damping: 18, stiffness: 700, mass: 1 },
} as const;

/**
 * HOW a beat moves — where it starts and what carries it to rest. Separate from WHEN it fires
 * (see `entrance` and `confirm` below), so retiming a screen never touches the motion vocabulary
 * and a beat like `settle` is defined once and reused wherever something has to land.
 *
 * `fadeIn` is the progress point at which opacity reaches 1. Spring-driven beats reach it early
 * so an overshoot does not make the opacity oscillate.
 *
 * Exits are beats played BACKWARDS (`useReverseBeat`): the same shape then describes where the
 * element ends up instead of where it starts.
 */
type Beat = {
  opacity?: number;
  scale?: number;
  translateY?: number;
  fadeIn: number;
  spring?: keyof typeof spring;
  duration?: keyof typeof duration;
};

const beat = {
  /** Swells into being. The co-pilot's presence. */
  emerge: { opacity: 0, scale: 0.6, fadeIn: 1, spring: 'presence' },
  /** Lifts into place. Text that follows something else. */
  rise: { opacity: 0, translateY: 8, fadeIn: 1, duration: 'slow' },
  /** Floats up and lands with a slight overshoot. Cards arriving. */
  surface: { opacity: 0, translateY: 28, scale: 0.96, fadeIn: 0.5, spring: 'surface' },
  /** Comes to rest from slightly too large — reads as landing, not growing. */
  settle: { opacity: 0, scale: 1.08, fadeIn: 0.5, spring: 'surface' },
  /** Just appears. For anything that must not compete. */
  fade: { opacity: 0, fadeIn: 1, duration: 'base' },
  /** Appears and brightens once — the single overshoot is the peak. The co-pilot acknowledging. */
  acknowledge: { opacity: 0, scale: 0.8, fadeIn: 0.5, spring: 'acknowledge' },
  /**
   * EXIT, played backwards. The mirror of `settle`: rises a touch, grows slightly and fades.
   * Something leaving the plan — not counting down, because nothing ever moved.
   */
  lift: { opacity: 0, scale: 1.04, translateY: -4, fadeIn: 1, duration: 'slow' },
  /** EXIT, played backwards. Dims without leaving — the co-pilot is still here. */
  dim: { opacity: 0.4, fadeIn: 1, duration: 'slow' },
  /** EXIT, played backwards. Leaves alongside `lift` — same duration — without moving. */
  recede: { opacity: 0, fadeIn: 1, duration: 'slow' },
} as const satisfies Record<string, Beat>;

const motion = {
  duration,
  pressScale: 0.97,
  spring,
  beat,
  /** WHEN, on Home. Milliseconds from the start of the sequence. */
  entrance: { presence: 0, greeting: 320, card: 640 },
  /**
   * WHEN, on the confirmation. The fact first (orb, amount), then the co-pilot's report, then
   * its ask, and undo last: present and permanent, never competing with the result.
   */
  confirm: {
    orb: 0,
    commit: 120,
    amount: 200,
    summary: 450,
    nextStep: 575,
    undo: 700,
    /**
     * Undo, from the moment the revert is confirmed. The amount lifts and the orb dims
     * together, then Home — once the lift has finished.
     */
    reversal: { home: duration.slow },
  },
  breath: { scaleFrom: 0.94, scaleTo: 1.04, opacityFrom: 0.8, opacityTo: 1 },
  pulse: { opacityFrom: 0.5, scaleTo: 2.4 },
} as const;

export type BeatMotion = keyof typeof beat;
export type { Beat };

/**
 * Drop shadows, as RN style props rather than a `boxShadow` string.
 *
 * iOS reads shadowColor/Offset/Opacity/Radius and ignores `elevation`; Android reads
 * `elevation` (plus shadowColor on API 28+) and ignores the rest — so one object covers both
 * with no Platform branch, which also keeps this file free of react-native imports.
 *
 * Deliberately NOT inset: a white inner highlight on a white surface is invisible, and the
 * separation a raised surface needs comes from the border plus a neutral shadow.
 */
const elevation = {
  /** A card floating above the canvas. */
  card: {
    shadowColor: colors.textPrimary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  /** A small control — icon buttons, pills. */
  control: {
    shadowColor: colors.textPrimary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
} as const;

export const tokens = {
  colors,
  gradient,
  gradientStops,
  spacing,
  radius,
  fontFamily,
  fontWeight,
  type: typography,
  size,
  opacity,
  motion,
  elevation,
} as const;

export type Tokens = typeof tokens;
export type { ColorToken, RadiusToken, SpacingToken, TypeVariant } from './tokens.generated';
