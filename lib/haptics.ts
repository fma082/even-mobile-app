import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// Haptics are a native affordance; on web this is a silent no-op.
const enabled = Platform.OS === 'ios' || Platform.OS === 'android';

const ignore = () => {};

export const haptics = {
  /** Light tap acknowledging a press. */
  press: () => {
    if (enabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(ignore);
  },
  /** Discrete change (tab switch, toggle). */
  select: () => {
    if (enabled) Haptics.selectionAsync().catch(ignore);
  },
  /** Passing one step while scrubbing — the slider. Same primitive as `select`, different
   *  intent: this one fires repeatedly, so it must stay the lightest thing available. */
  tick: () => {
    if (enabled) Haptics.selectionAsync().catch(ignore);
  },
  /**
   * An action landing, synced to a visual beat. An impact rather than a success notification:
   * the notification pattern is multi-part and cannot land on a single frame, which is exactly
   * what a beat needs.
   */
  commit: () => {
    if (enabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(ignore);
  },
};

export type HapticKind = keyof typeof haptics;
