import React from 'react';
import { ExtensionSurface } from '../uiExtension/ExtensionSurface';
import { SectionHeader } from '../ui';
import { useExtensionSurfaces } from '../../hooks/useExtensionSurfaces';

/** The active profile's own dashboard section, when its UI extension has one. */
export function DashboardExtension() {
  const { profileKey, name, surfaces } = useExtensionSurfaces();
  if (!surfaces?.includes('dashboard')) return null;
  return (
    <>
      <SectionHeader title={name || 'Profile'} />
      <ExtensionSurface profileKey={profileKey} surface="dashboard" />
    </>
  );
}
