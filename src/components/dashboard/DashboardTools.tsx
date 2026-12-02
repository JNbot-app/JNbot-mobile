import React from 'react';
import { useRouter } from 'expo-router';
import { NativeIcon } from '../NativeIcon';
import { SectionHeader } from '../ui';
import { InsetGroup, InsetRow, InsetRowIcon } from '../InsetGroup';
import { useSurfaceExtensions } from '../../hooks/useExtensions';
import { colors } from '../../theme/theme';

export function DashboardTools() {
  const router = useRouter();
  const { extensions: pages } = useSurfaceExtensions('page');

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
        {pages?.map((page) => (
          <InsetRow
            key={page.pluginId}
            separator
            leading={
              <InsetRowIcon>
                <NativeIcon sf="puzzlepiece.extension" material="extension" size={20} color={colors.textMuted} />
              </InsetRowIcon>
            }
            title={page.title}
            onPress={() => router.push({ pathname: '/(app)/extension/[pluginId]', params: { pluginId: page.pluginId } })}
          />
        ))}
      </InsetGroup>
    </>
  );
}
