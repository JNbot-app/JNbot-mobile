import React from 'react';
import { useRouter } from 'expo-router';
import { NativeIcon } from '../NativeIcon';
import { SectionHeader } from '../ui';
import { DashboardGroup, DashboardRow, DashboardRowIcon } from './DashboardGroup';
import { colors } from '../../theme/theme';

export function DashboardTools() {
  const router = useRouter();

  return (
    <>
      <SectionHeader title="Tools" />
      <DashboardGroup>
        <DashboardRow
          leading={
            <DashboardRowIcon>
              <NativeIcon sf="terminal" material="terminal" size={20} color={colors.textMuted} />
            </DashboardRowIcon>
          }
          title="Console"
          subtitle="View console logs"
          onPress={() => router.push('/(app)/logs')}
        />
      </DashboardGroup>
    </>
  );
}
