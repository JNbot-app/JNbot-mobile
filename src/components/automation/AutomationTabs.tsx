import React, { useEffect, useRef } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Txt } from '../ui';
import { colors, spacing } from '../../theme/theme';

type Section = 'scripts' | 'plugins' | 'chains' | 'cooldowns' | 'triggers';

export function AutomationTabs({
  sections,
  selected,
  onSelect,
}: {
  sections: ReadonlyArray<{ id: Section; label: string }>;
  selected: Section;
  onSelect: (section: Section) => void;
}) {
  const scrollRef = useRef<ScrollView>(null);
  const tabX = useRef<Partial<Record<Section, number>>>({});

  // Keep the selected tab visible, including when a deep link selects it.
  useEffect(() => {
    const x = tabX.current[selected];
    if (x !== undefined) scrollRef.current?.scrollTo({ x: Math.max(0, x - spacing.xl), animated: true });
  }, [selected]);

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.content}
    >
      <View style={styles.tabs} accessibilityRole="tablist" accessibilityLabel="Automation sections">
        {sections.map((section) => {
          const active = selected === section.id;
          return (
            <Pressable
              key={section.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onLayout={(event) => { tabX.current[section.id] = event.nativeEvent.layout.x; }}
              onPress={() => {
                if (active) return;
                if (Platform.OS === 'ios') void Haptics.selectionAsync().catch(() => { });
                onSelect(section.id);
              }}
              android_ripple={{ color: colors.surfaceHover }}
              style={({ pressed }) => [styles.tab, pressed && Platform.OS === 'ios' && styles.pressed]}
            >
              <Txt variant="label" style={[styles.label, active && styles.activeLabel]}>
                {section.label}
              </Txt>
              {active ? <View pointerEvents="none" style={styles.indicator} /> : null}
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0, marginTop: -spacing.lg, marginBottom: spacing.md },
  content: { flexGrow: 1, paddingHorizontal: spacing.lg },
  tabs: { flexGrow: 1, flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderSubtle },
  tab: {
    flexGrow: 1, flexShrink: 0,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
    alignItems: 'center', justifyContent: 'center',
  },
  indicator: {
    position: 'absolute', bottom: 0, left: spacing.md, right: spacing.md,
    height: 2, borderRadius: 1, backgroundColor: colors.primary,
  },
  label: { color: colors.textMuted },
  activeLabel: { color: colors.primary },
  pressed: { opacity: 0.7 },
});
