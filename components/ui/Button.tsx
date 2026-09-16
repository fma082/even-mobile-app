import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { tokens } from '@/theme/tokens';

import { Icon, type IconName, type IconTone } from './Icon';
import { PressableScale, type PressableScaleProps } from './PressableScale';
import { Text, type Tone } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

// Resolved styles, not classes — see the note in Card.tsx.
const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: tokens.spacing[8],
    borderRadius: tokens.radius.sm,
    paddingHorizontal: tokens.spacing[20],
    paddingVertical: tokens.spacing[12],
  },
  primary: { backgroundColor: tokens.colors.accent },
  secondary: {
    backgroundColor: tokens.colors.surface,
    borderWidth: tokens.size.hairline,
    borderColor: tokens.colors.borderStrong,
  },
  ghost: { backgroundColor: 'transparent' },
  // The label stays mounted at zero opacity so the button keeps its width while it waits.
  spinner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

const variantStyle: Record<ButtonVariant, object> = {
  primary: styles.primary,
  secondary: styles.secondary,
  ghost: styles.ghost,
};

const labelTone: Record<ButtonVariant, Tone> = {
  primary: 'accentOn',
  secondary: 'primary',
  ghost: 'accent',
};

/** The indicator has to match the label it replaces. */
const labelColor: Record<ButtonVariant, string> = {
  primary: tokens.colors.accentOn,
  secondary: tokens.colors.textPrimary,
  ghost: tokens.colors.accent,
};

const iconTone: Record<ButtonVariant, IconTone> = {
  primary: 'onAccent',
  secondary: 'default',
  ghost: 'active',
};

export type ButtonProps = Omit<PressableScaleProps, 'children'> & {
  label: string;
  variant?: ButtonVariant;
  /** Trailing icon. */
  icon?: IconName;
  /**
   * The action is running. The label crossfades to an indicator, the button stops responding,
   * and the press scale is held so the surface stays visibly committed. Without this, every
   * async action looks broken on a slow connection.
   */
  pending?: boolean;
};

export function Button({
  label,
  variant = 'primary',
  icon,
  disabled,
  pending = false,
  className,
  style,
  ...rest
}: ButtonProps) {
  const progress = useSharedValue(pending ? 1 : 0);

  useEffect(() => {
    progress.set(withTiming(pending ? 1 : 0, { duration: tokens.motion.duration.fast }));
  }, [pending, progress]);

  const labelStyle = useAnimatedStyle(() => ({ opacity: 1 - progress.get() }));
  const spinnerStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) || pending, busy: pending }}
      disabled={disabled || pending}
      held={pending}
      className={className}
      style={[
        styles.base,
        variantStyle[variant],
        disabled && { opacity: tokens.opacity.disabled },
        style,
      ]}
      {...rest}>
      <Animated.View style={labelStyle}>
        <Text variant="bodyMedium" tone={labelTone[variant]}>
          {label}
        </Text>
      </Animated.View>
      {icon ? (
        <Animated.View style={labelStyle}>
          <Icon name={icon} tone={iconTone[variant]} size={tokens.size.iconSm} />
        </Animated.View>
      ) : null}
      {pending ? (
        <Animated.View style={[styles.spinner, spinnerStyle]} pointerEvents="none">
          <ActivityIndicator size="small" color={labelColor[variant]} />
        </Animated.View>
      ) : null}
    </PressableScale>
  );
}
