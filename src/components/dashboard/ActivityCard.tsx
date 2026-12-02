import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SectionHeader, Txt } from '../ui';
import { NativeIcon } from '../NativeIcon';
import { InsetGroup, InsetRow, InsetRowIcon } from '../InsetGroup';
import { colors, font } from '../../theme/theme';
import { HISTORY_WEEKS } from '../../generated/client-contract/statsHistory';
import { compactCount, compactDuration, type DashboardStats } from '../../features/dashboardStats';

const METRICS = [
  { key: 'onlineTime', label: 'Playtime', sf: 'clock', material: 'schedule', format: compactDuration },
  { key: 'botsJoined', label: 'Bots joined', sf: 'arrow.right.circle', material: 'login', format: compactCount },
  { key: 'scriptsStarted', label: 'Scripts started', sf: 'play.circle', material: 'play-circle-outline', format: compactCount },
] as const;

/** This week's numbers per metric, compared to last week, with a ten-week trend. */
export function ActivityCard({ weeks }: { weeks: DashboardStats['weeks'] }) {
  if (!METRICS.some(({ key }) => weeks[key].some(Boolean))) return null;

  return (
    <>
      <SectionHeader title="Activity" right={<Txt variant="faint">This week</Txt>} />
      <InsetGroup>
        {METRICS.map(({ key, label, sf, material, format }, index) => {
          const values = weeks[key].slice(-HISTORY_WEEKS);
          const current = format(values.at(-1) ?? 0);
          const previous = format(values.at(-2) ?? 0);
          return (
            <InsetRow
              key={key}
              separator={index > 0}
              chevron={false}
              leading={
                <InsetRowIcon tint>
                  <NativeIcon sf={sf} material={material} size={20} color={colors.primary} />
                </InsetRowIcon>
              }
              title={label}
              subtitle={`Last week ${previous}`}
              accessibilityLabel={`${label}: ${current} this week, ${previous} last week`}
              trailing={
                <>
                  <Sparkline values={values} />
                  <Txt variant="none" style={styles.value} numberOfLines={1}>
                    {current}
                  </Txt>
                </>
              }
            />
          );
        })}
      </InsetGroup>
    </>
  );
}

/** Weekly bars, right-aligned so a short history still lines up with the current week. */
function Sparkline({ values }: { values: number[] }) {
  const max = Math.max(...values, 1);
  return (
    <View style={styles.sparkline}>
      {values.map((value, i) => (
        <View
          key={i}
          style={[
            styles.bar,
            { height: `${Math.max(8, (value / max) * 100)}%` },
            // Empty weeks stay as faint stubs; the current week is drawn solid.
            !value ? styles.barEmpty : i < values.length - 1 && styles.barPast,
          ]}
        />
      ))}
    </View>
  );
}

const BAR = 4;

const styles = StyleSheet.create({
  sparkline: {
    width: HISTORY_WEEKS * (BAR + 3) - 3,
    height: 24,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    gap: 3,
  },
  bar: { width: BAR, borderRadius: BAR / 2, backgroundColor: colors.primary },
  barPast: { opacity: 0.45 },
  barEmpty: { opacity: 0.15 },
  value: {
    minWidth: 56,
    textAlign: 'right',
    color: colors.text,
    fontSize: font.size.lg,
    fontWeight: font.weight.semibold,
    fontVariant: ['tabular-nums'],
  },
});
