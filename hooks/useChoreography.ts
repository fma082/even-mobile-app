import { useEffect, useState } from 'react';
import {
  cancelAnimation,
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { haptics, type HapticKind } from '@/lib/haptics';
import { tokens, type Beat, type BeatMotion } from '@/theme/tokens';

/**
 * Orchestrated entrances, as a sequence of named beats.
 *
 * Deliberately NOT one hook returning every style: that would mean calling `useSharedValue` and
 * `useAnimatedStyle` in a loop over a config object, which breaks the rules of hooks and falls
 * apart the moment the config changes between renders. One static `useBeat` call per beat, in
 * the component that owns it, keeps the hook count fixed.
 */

/** A shared clock, so beats in different components land on the same absolute timeline. */
export type Timeline = { readonly startedAt: number };

/**
 * Start a sequence. Only needed when its beats live in more than one component — Home's card
 * mounts late, after its data arrives, and still has to land on time.
 */
export function useTimeline(): Timeline {
  const [timeline] = useState<Timeline>(() => ({ startedAt: Date.now() }));
  return timeline;
}

/** Milliseconds still to wait before a beat scheduled at `at` should fire. */
function remainingDelay(at: number, startedAt: number): number {
  return Math.max(0, at - (Date.now() - startedAt));
}

/**
 * One beat of a sequence. `at` is milliseconds from the start of the sequence, not from mount.
 *
 * Without a `timeline` the beat times from its own mount, which is what a screen whose content
 * all arrives at once wants. With one, a late-mounting beat reads the elapsed time and shortens
 * its own delay so it still lands in sequence.
 */
export function useBeat(motion: BeatMotion, at = 0, timeline?: Timeline) {
  const reduceMotion = useReducedMotion();
  const [mountedAt] = useState(() => Date.now());
  // Widened to `Beat`: `satisfies` narrows each entry to its own literal shape, which
  // would make the optional fields unreachable here.
  const spec: Beat = tokens.motion.beat[motion];
  const progress = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    // Reduced motion gets the end state, immediately — not a faster animation.
    if (reduceMotion) {
      progress.set(1);
      return;
    }
    const delay = remainingDelay(at, timeline?.startedAt ?? mountedAt);
    const animation =
      spec.spring !== undefined
        ? withSpring(1, tokens.motion.spring[spec.spring])
        : withTiming(1, {
            duration: tokens.motion.duration[spec.duration ?? 'base'],
            easing: Easing.out(Easing.cubic),
          });
    progress.set(withDelay(delay, animation));
    return () => cancelAnimation(progress);
  }, [reduceMotion, at, timeline, mountedAt, spec, progress]);

  return useAnimatedStyle(() => {
    const p = progress.get();
    const transform = [];
    if (spec.translateY !== undefined) {
      transform.push({ translateY: interpolate(p, [0, 1], [spec.translateY, 0]) });
    }
    if (spec.scale !== undefined) {
      transform.push({ scale: interpolate(p, [0, 1], [spec.scale, 1]) });
    }
    return {
      opacity:
        spec.opacity === undefined
          ? 1
          : interpolate(p, [0, spec.fadeIn], [spec.opacity, 1], Extrapolation.CLAMP),
      transform,
    };
  });
}

/**
 * Fire a haptic on a beat, once.
 *
 * Reduced motion does NOT silence it: that preference is about movement, not about feedback —
 * the same reason `PressableScale` keeps its haptic and drops its scale.
 */
export function useBeatHaptic(kind: HapticKind, at: number, timeline?: Timeline) {
  const [mountedAt] = useState(() => Date.now());

  useEffect(() => {
    const delay = remainingDelay(at, timeline?.startedAt ?? mountedAt);
    const id = setTimeout(() => haptics[kind](), delay);
    return () => clearTimeout(id);
  }, [kind, at, timeline, mountedAt]);
}
