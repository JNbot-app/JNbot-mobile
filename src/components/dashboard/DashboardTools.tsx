import React from 'react';
import { useRouter } from 'expo-router';
import { NativeIcon } from '../NativeIcon';
import { SectionHeader } from '../ui';
import { InsetGroup, InsetRow, InsetRowIcon } from '../InsetGroup';
import { colors } from '../../theme/theme';

export function DashboardTools() {
  const router = useRouter();

  return (
    <>
      <SectionHeader title="Tools" />
      <InsetGroup>
        <InsetRow
          leading={
            <InsetRowIcon>
              <NativeIcon sf="terminal" material="terminal" size={20} color={colors.textMuted} />
            </InsetRowIcon>
          }
          title="Console"
          subtitle="View console logs"
          onPress={() => router.push('/(app)/logs')}
        />
        <InsetRow
          separator
          leading={
            <InsetRowIcon>
              <NativeIcon sf="gearshape" material="settings" size={20} color={colors.textMuted} />
            </InsetRowIcon>
          }
          title="Settings"
          subtitle="Runtime, server, proxy, and app"
          onPress={() => router.push('/(app)/settings')}
        />
      </InsetGroup>
    </>
  );
}
