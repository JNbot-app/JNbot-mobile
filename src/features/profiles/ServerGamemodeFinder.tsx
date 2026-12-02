import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Txt } from '../../components/ui';
import { PickerField } from '../../components/PickerField';
import { useStore } from '../../store/store';
import { useConnection } from '../../net/ConnectionProvider';
import type { ServerDetection } from '../../generated/client-contract/serverDetection';
import { ProfileLabel } from './ProfileFormControls';
import { spacing } from '../../theme/theme';

type Props = {
  host: string;
  port: number;
  /** Add the chosen gamemodes (and the detected version and premium mode) to the profile. */
  onApply: (detection: ServerDetection, names: string[]) => void;
};
type State =
  | { step: 'idle' | 'running' }
  | { step: 'error'; error: string }
  | { step: 'done'; detection: ServerDetection; chosen: string[] };

const JOIN_LABELS = { auto: 'Auto', direct: 'Already connected', command: 'Run a command', selector: 'Server selector', action: 'Run an action' } as const;

/** A bot joins the server, opens its gamemode menu and offers what it finds. Same flow as the desktop wizard. */
export function ServerGamemodeFinder({ host, port, onApply }: Props) {
  const { detectServer } = useConnection();
  const alts = useStore((state) => state.sharedAlts);
  const [state, setState] = useState<State>({ step: 'idle' });
  const [account, setAccount] = useState<string>();

  const find = async (withAccount?: string) => {
    setState({ step: 'running' });
    try {
      const detection = await detectServer({ host, port, account: withAccount });
      setState({ step: 'done', detection, chosen: detection.gamemodes.map(({ name }) => name) });
    } catch (reason) {
      setState({ step: 'error', error: reason instanceof Error ? reason.message : 'Could not look around this server.' });
    }
  };
  const apply = (detection: ServerDetection, names: string[]) => { onApply(detection, names); setState({ step: 'idle' }); };

  if (state.step !== 'done') return <View style={styles.form}>
    <Button title={state.step === 'running' ? 'Looking around the server…' : 'Find gamemodes on the server'} variant="secondary" loading={state.step === 'running'} disabled={!host || state.step === 'running'} full onPress={() => void find(account)} />
    {state.step === 'error' ? <Txt variant="muted">{state.error}</Txt>
      : state.step === 'running' ? <Txt variant="faint">A bot is joining {host} to open its gamemode menu. This takes up to a minute.</Txt>
      : !host ? <Txt variant="faint">Enter the server address first.</Txt> : null}
  </View>;

  const { detection, chosen } = state;
  return <View style={styles.form}>
    <Txt>{detection.summary}</Txt>
    {detection.needsAccount ? <>
      <ProfileLabel label="Premium alt"><PickerField title="Premium alt" options={alts.map(({ username }) => ({ label: username, value: username }))} value={account} placeholder="Choose an alt" onChange={(next) => setAccount(String(next))} /></ProfileLabel>
      <Button title="Look again" variant="secondary" disabled={!account} full onPress={() => void find(account)} />
    </> : null}
    {detection.gamemodes.length ? <>
      <ProfileLabel label="Gamemodes"><PickerField title="Gamemodes" options={detection.gamemodes.map(({ name, join }) => ({ label: name, value: name, description: JOIN_LABELS[join.kind] }))} value={chosen} multiple onChange={(next) => setState({ ...state, chosen: Array.isArray(next) ? next.map(String) : [] })} /></ProfileLabel>
      <Button title={`Add ${chosen.length} gamemode${chosen.length === 1 ? '' : 's'}`} disabled={!chosen.length} full onPress={() => apply(detection, chosen)} />
    </> : !detection.needsAccount ? <Button title="OK" full onPress={() => apply(detection, [])} /> : null}
    <Button title="Cancel" variant="ghost" full onPress={() => setState({ step: 'idle' })} />
  </View>;
}
const styles = StyleSheet.create({ form: { gap: spacing.md } });
