import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { PresenceOrb } from '@/components/ui/PresenceOrb';
import { Text } from '@/components/ui/Text';
import { useBeat, useBeatHaptic, useBeatReached, useReverseBeat } from '@/hooks/useChoreography';
import { formatMoney } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import { useAppStore } from '@/store/app';
import { tokens } from '@/theme/tokens';

/** When each beat fires. The how lives in `motion.beat`. */
const { orb, commit, amount, summary, nextStep, undo, reversal } = tokens.motion.confirm;

/** Calm, no apology, no alarm colour — and the control is right there to try again. */
const UNDO_FAILED = "Couldn't undo that. Try again.";

/**
 * Confirm (D).
 *
 * A STATE, not a toast. Undo must not depend on the user catching a timed banner: it is a
 * permanent control here, it carries no countdown, and the decision stays reversible from
 * history afterwards. That is the difference between real reversibility and the theatrical kind.
 *
 * The arrival is one orchestrated sequence, never a loop: the co-pilot acknowledges (the orb, the
 * haptic on its peak), the amount settles, the report rises, the ask follows, and undo arrives
 * last. Nothing celebrates — the co-pilot reacts. Undoing gets its own beat: the amount lifts out
 * of the plan and the orb dims. It does not count down, because Even never moved anything.
 */
export default function ConfirmDecisionScreen() {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  // Frozen at mount: a successful undo clears `lastOutcome`, and the reversal still has to show
  // the figure that is leaving.
  const live = useAppStore((s) => s.lastOutcome);
  const [outcome] = useState(live);
  const undoDecision = useAppStore((s) => s.undoDecision);
  const [undoing, setUndoing] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [undoFailed, setUndoFailed] = useState(false);

  const orbStyle = useBeat('acknowledge', orb);
  useBeatHaptic('commit', commit);
  const amountStyle = useBeat('settle', amount);
  const summaryStyle = useBeat('rise', summary);
  const nextStepStyle = useBeat('rise', nextStep);
  const undoStyle = useBeat('fade', undo);
  // Nothing responds before it can be seen: no undo — or done — tapped while still invisible.
  const controlsReady = useBeatReached(undo);

  const { style: liftStyle, play: playLift } = useReverseBeat('lift');
  const { style: dimStyle, play: playDim } = useReverseBeat('dim');
  const { style: recedeStyle, play: playRecede } = useReverseBeat('recede');

  // The reversal plays only once the revert is confirmed, never optimistically.
  useEffect(() => {
    if (!leaving) return;
    // An acknowledgement, not a second commitment — hence the lightest primitive.
    haptics.tick();
    playLift();
    playDim();
    playRecede();
    const id = setTimeout(() => router.dismissTo('/'), reduceMotion ? 0 : reversal.home);
    return () => clearTimeout(id);
  }, [leaving, playLift, playDim, playRecede, reduceMotion]);

  const onUndo = async () => {
    if (!outcome) return router.dismissTo('/');
    setUndoing(true);
    setUndoFailed(false);
    if (await undoDecision(outcome.decision.id)) {
      setLeaving(true);
      return;
    }
    // It is the user's money: a failed revert is never silent, and never animated as if it
    // happened. Said calmly, and the button is back for another try.
    setUndoing(false);
    setUndoFailed(true);
    AccessibilityInfo.announceForAccessibility(UNDO_FAILED);
  };

  // Done stays as it looks while the undo runs — it is not `disabled`, which would drop it to
  // half opacity at once — and then leaves with the amount. The guard covers screen readers,
  // which `pointerEvents` does not stop.
  const onDone = () => {
    if (!undoing) router.dismissTo('/');
  };

  const figure = outcome?.decision.approvedAmount ?? outcome?.decision.proposal.adjustable.amount;

  return (
    <View
      className="flex-1 justify-between bg-canvas px-20"
      style={{ paddingTop: insets.top + tokens.spacing[48], paddingBottom: insets.bottom + tokens.spacing[20] }}>
      <View className="items-center gap-16">
        {/* Animated wrappers carry motion only; the entrance and the exit sit on separate nodes. */}
        <Animated.View style={orbStyle}>
          <Animated.View style={dimStyle}>
            <PresenceOrb size={tokens.size.orbSm} />
          </Animated.View>
        </Animated.View>

        {figure === undefined ? null : (
          <Animated.View style={amountStyle}>
            <Animated.View style={liftStyle}>
              <Text variant="displayLg" className="text-center">
                {formatMoney(figure)}
              </Text>
            </Animated.View>
          </Animated.View>
        )}

        <Animated.View style={summaryStyle}>
          <View className="items-center gap-8">
            {/* Not "Done." — that would read as though the transfer had happened. Even recorded a
                commitment; the user still moves the money in their own bank. */}
            <Text variant="displaySm" className="text-center" accessibilityRole="header">
              It&apos;s in your plan.
            </Text>
            {outcome ? (
              <Text variant="body" tone="secondary" className="text-center">
                {outcome.summary}
              </Text>
            ) : null}
          </View>
        </Animated.View>

        {outcome ? (
          <Animated.View style={nextStepStyle}>
            <Text variant="bodyMedium" className="text-center">
              {outcome.nextStep}
            </Text>
          </Animated.View>
        ) : null}
      </View>

      <Animated.View style={undoStyle} pointerEvents={controlsReady ? 'auto' : 'none'}>
        <View className="gap-8">
          {/* The failure takes the caption's place, so nothing shifts under the user's thumb. */}
          {undoFailed ? (
            <Text
              variant="caption"
              tone="secondary"
              className="text-center"
              accessibilityLiveRegion="polite">
              {UNDO_FAILED}
            </Text>
          ) : (
            <Text variant="caption" tone="muted" className="text-center">
              You can undo this anytime.
            </Text>
          )}
          <Button label="Undo" variant="secondary" icon="undo" pending={undoing} onPress={onUndo} />
          <Animated.View style={recedeStyle} pointerEvents={undoing ? 'none' : 'auto'}>
            <Button label="Done" onPress={onDone} />
          </Animated.View>
        </View>
      </Animated.View>
    </View>
  );
}
