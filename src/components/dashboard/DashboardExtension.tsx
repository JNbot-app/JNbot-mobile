import React from 'react';
import { ExtensionOptionsButton } from '../uiExtension/ExtensionOptionsButton';
import { ExtensionSurface } from '../uiExtension/ExtensionSurface';
import { SectionHeader } from '../ui';
import { useSurfaceExtensions } from '../../hooks/useExtensions';

/** A dashboard section per UI extension of the active profile that has one. */
export function DashboardExtension() {
  const { profileKey, extensions } = useSurfaceExtensions('dashboard');
  return (
    <>
      {extensions?.map((extension) => (
        <React.Fragment key={extension.pluginId}>
          <SectionHeader title={extension.title} right={<ExtensionOptionsButton extension={extension} />} />
          <ExtensionSurface profileKey={profileKey} pluginId={extension.pluginId} surface="dashboard" />
        </React.Fragment>
      ))}
    </>
  );
}
