import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DecisionCard } from '@/components/decision/DecisionCard';
import { GradientText } from '@/components/ui/GradientText';
import { IconButton } from '@/components/ui/IconButton';
import { PresenceOrb } from '@/components/ui/PresenceOrb';
import { SecondaryRow } from '@/components/ui/SecondaryRow';
import { Text } from '@/components/ui/Text';
import { useBeat, useTimeline, type Timeline } from '@/hooks/useChoreography';
import { pendingDecisions, useAppStore } from '@/store/app';
import { tokens } from '@/theme/tokens';

/** When each beat of the entrance fires. The how lives in `motion.beat`. */
const { presence, greeting, card } = tokens.motion.entrance;

/**
 * Full-bleed backdrop, white falling to the sunken grey. It deliberately does NOT end on
 * `canvas`: that sits 1.5% off white, so the gradient was invisible on device.
 */
const backdrop = [tokens.colors.surface, tokens.colors.surfaceSunken] as const;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const decisions = useAppStore((s) => s.decisions);
  const loadDecisions = useAppStore((s) => s.loadDecisions);
  // One clock for the whole entrance: the decision card mounts only once its data arrives, and
  // still has to land on the beat rather than restarting the sequence.
  const timeline = useTimeline();
  const presenceStyle = useBeat('emerge', presence, timeline);
  const greetingStyle = useBeat('rise', greeting, timeline);

  useEffect(() => {
    loadDecisions();
  }, [loadDecisions]);

  // The store holds every decision now; Home only ever surfaces one that is still waiting.
  const [featured] = pendingDecisions(decisions);

  return (
    <LinearGradient colors={backdrop} style={styles.fill}>
      <View style={{ paddingTop: insets.top }}>
        <Header />
      </View>

      <ScrollView contentContainerClassName="items-center px-20 pb-48 pt-24">
        <Animated.View style={presenceStyle}>
          <PresenceOrb />
        </Animated.View>

        <Animated.View style={greetingStyle}>
          <View className="mb-32 mt-16 items-center gap-4">
            <Text variant="displayLg" accessibilityRole="header">
              Good morning, Facu
            </Text>
            <Text variant="body" tone="secondary">
              {featured ? 'I have a decision for you.' : 'Nothing needs you right now.'}
            </Text>
          </View>
        </Animated.View>

        {featured ? (
          <Surfacing timeline={timeline}>
            <DecisionCard
              decision={featured}
              onPress={() =>
                router.push({ pathname: '/decision/[id]', params: { id: featured.id } })
              }
            />
            <SecondaryRow
              title="Your savings goal"
              subtitle="can wait"
              onPress={() => router.push('/cashflow')}
            />
          </Surfacing>
        ) : null}
      </ScrollView>
    </LinearGradient>
  );
}

function Header() {
  return (
    <View className="flex-row items-center justify-between px-20 py-8">
      <IconButton
        icon="expand"
        accessibilityLabel="Expand co-pilot"
        // TODO: open the full-screen co-pilot conversation.
        onPress={() => {}}
      />
      <GradientText>Even</GradientText>
      <IconButton
        icon="menu"
        variant="plain"
        accessibilityLabel="Menu"
        onPress={() => router.push('/settings')}
      />
    </View>
  );
}

/** Mounts on the card's beat in the Home entrance sequence, however late its data arrives. */
function Surfacing({ timeline, children }: { timeline: Timeline; children: ReactNode }) {
  const style = useBeat('surface', card, timeline);
  // Animated wrappers carry motion only; layout classes live on the inner View.
  return (
    <Animated.View style={[styles.stretch, style]}>
      <View className="gap-16">{children}</View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  stretch: { alignSelf: 'stretch' },
});
