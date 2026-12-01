import React, { useContext, useEffect, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, Switch as RNSwitch, TextInput, View } from "react-native";
import { isHttpUrl, type UiPropValue } from "../../../generated/client-contract/uiExtension";
import { useFeedback } from "../../AppFeedback";
import { PickerField } from "../../PickerField";
import { SegmentedTabs } from "../../SegmentedTabs";
import { Button as UiButton, Txt } from "../../ui";
import { colors, font, radii, spacing } from "../../../theme/theme";
import { InlineChildren, UiViewContext, textOf, useHandler, type UiComponentProps } from "../UiView";
import { icon, num, options, str } from "./style";

/** Runs a handler and shows its error. */
function useAction(value: UiPropValue | undefined) {
  const handler = useHandler(value);
  const { showMessage } = useFeedback();
  if (!handler) return undefined;
  return async (...args: unknown[]) => {
    const error = await handler(...args);
    if (error) showMessage(error, "error");
  };
}

function useLocal<T>(value: T) {
  const [local, setLocal] = useState(value);
  useEffect(() => setLocal(value), [value]);
  return [local, setLocal] as const;
}

const VARIANT: Record<string, "primary" | "secondary" | "danger" | "ghost"> = {
  primary: "primary",
  default: "secondary",
  dashed: "secondary",
  text: "ghost",
  link: "ghost",
};

export function Button({ p, c }: UiComponentProps) {
  const action = useAction(p.onClick);
  const [loading, setLoading] = useState(false);
  const variant = p.danger ? "danger" : VARIANT[str(p.type)] ?? "secondary";
  const run = async () => {
    if (!action) return;
    setLoading(true);
    try {
      await action();
    } finally {
      setLoading(false);
    }
  };
  const press = () =>
    p.confirm
      ? Alert.alert(str(p.confirm), undefined, [
          { text: "Cancel", style: "cancel" },
          { text: "OK", style: p.danger ? "destructive" : "default", onPress: () => void run() },
        ])
      : void run();
  return (
    <UiButton
      title={textOf(c)}
      variant={variant}
      small={p.size !== "large"}
      full={!!p.block}
      disabled={!!p.disabled}
      loading={loading || !!p.loading}
      icon={icon(p.icon, variant === "primary" ? colors.primaryOn : variant === "danger" ? colors.danger : colors.text, 15)}
      onPress={press}
    />
  );
}

export function Link({ p, c }: UiComponentProps) {
  const action = useAction(p.onClick);
  const { openUrl } = useContext(UiViewContext);
  const href = isHttpUrl(p.href) ? p.href : undefined;
  return (
    <Txt style={{ color: colors.primary }} onPress={() => (href ? openUrl(href) : action?.())}>
      <InlineChildren nodes={c} />
    </Txt>
  );
}

export function Input({ p }: UiComponentProps) {
  const onChange = useAction(p.onChange);
  const onSubmit = useAction(p.onSubmit);
  const [value, setValue] = useLocal(str(p.value));
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <View style={styles.input}>
      {icon(p.icon, colors.textFaint)}
      <TextInput
        value={value}
        placeholder={str(p.placeholder)}
        placeholderTextColor={colors.textFaint}
        secureTextEntry={!!p.password}
        editable={!p.disabled}
        maxLength={1000}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType={onSubmit ? "search" : "done"}
        style={styles.inputText}
        onChangeText={(next) => {
          setValue(next);
          clearTimeout(timer.current);
          if (onChange) timer.current = setTimeout(() => onChange(next), 250);
        }}
        onSubmitEditing={() => {
          clearTimeout(timer.current);
          onSubmit?.(value);
        }}
      />
    </View>
  );
}

const clamp = (value: number, min?: number, max?: number) => Math.min(max ?? Infinity, Math.max(min ?? -Infinity, value));

export function NumberInput({ p }: UiComponentProps) {
  const onChange = useAction(p.onChange);
  const [text, setText] = useLocal(num(p.value) == null ? "" : String(num(p.value)));
  const commit = () => {
    const parsed = Number(text.replace(",", "."));
    const next = text.trim() && Number.isFinite(parsed) ? clamp(parsed, num(p.min), num(p.max)) : null;
    setText(next == null ? "" : String(next));
    onChange?.(next);
  };
  return (
    <View style={[styles.input, !p.block && styles.inline]}>
      {str(p.prefix) ? <Txt variant="muted">{str(p.prefix)}</Txt> : null}
      <TextInput
        value={text}
        placeholder={str(p.placeholder)}
        placeholderTextColor={colors.textFaint}
        editable={!p.disabled}
        keyboardType="decimal-pad"
        returnKeyType="done"
        style={styles.inputText}
        onChangeText={setText}
        onEndEditing={commit}
      />
      {str(p.suffix) ? <Txt variant="muted">{str(p.suffix)}</Txt> : null}
    </View>
  );
}

const THUMB = 22;

export function Slider({ p }: UiComponentProps) {
  const onChange = useAction(p.onChange);
  const min = num(p.min) ?? 0;
  const max = Math.max(min, num(p.max) ?? 100);
  const step = num(p.step) || 1;
  const [value, setValue] = useLocal(clamp(num(p.value) ?? min, min, max));
  const [width, setWidth] = useState(0);
  const latest = useRef(value);
  latest.current = value;
  const valueAt = (x: number) => clamp(min + Math.round(((x / (width || 1)) * (max - min)) / step) * step, min, max);
  const move = (x: number) => setValue((latest.current = valueAt(x)));
  const percent = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return (
    <View style={styles.slider}>
      <View
        style={styles.sliderTrack}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => !p.disabled}
        onMoveShouldSetResponder={() => !p.disabled}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(event) => move(event.nativeEvent.locationX)}
        onResponderMove={(event) => move(event.nativeEvent.locationX)}
        onResponderRelease={() => onChange?.(latest.current)}
      >
        <View pointerEvents="none" style={styles.sliderRail}>
          <View style={[styles.sliderFill, { width: `${percent}%` }]} />
        </View>
        <View pointerEvents="none" style={[styles.sliderThumb, { left: `${percent}%`, opacity: p.disabled ? 0.5 : 1 }]} />
      </View>
      <Txt variant="muted" style={styles.sliderValue}>{value}</Txt>
    </View>
  );
}

export function Select({ p }: UiComponentProps) {
  const onChange = useAction(p.onChange);
  const [value, setValue] = useLocal(p.value);
  return (
    <PickerField
      title={str(p.placeholder) || "Choose"}
      options={options(p.options)}
      value={value}
      multiple={!!p.multiple}
      clearable={!!p.allowClear}
      placeholder={str(p.placeholder) || undefined}
      onChange={(next) => {
        setValue(next as UiPropValue);
        onChange?.(next ?? null);
      }}
    />
  );
}

export function Switch({ p }: UiComponentProps) {
  const onChange = useAction(p.onChange);
  const [checked, setChecked] = useLocal(!!p.checked);
  return (
    <Pressable style={styles.switch} disabled={!!p.disabled} onPress={() => { setChecked(!checked); onChange?.(!checked); }}>
      {str(p.label) ? <Txt style={{ flex: 1 }}>{str(p.label)}</Txt> : null}
      <RNSwitch
        value={checked}
        disabled={!!p.disabled}
        trackColor={{ true: colors.primary, false: colors.surfaceAlt }}
        onValueChange={(next) => {
          setChecked(next);
          onChange?.(next);
        }}
      />
    </Pressable>
  );
}

export function Segmented({ p }: UiComponentProps) {
  const onChange = useAction(p.onChange);
  const items = options(p.options);
  const [value, setValue] = useLocal(str(p.value ?? p.defaultValue) || str(items[0]?.value));
  if (!items.length) return null;
  return (
    <SegmentedTabs
      tabs={items.map((item) => ({ value: String(item.value), label: item.label }))}
      value={value}
      onChange={(next) => {
        setValue(next);
        // Hand back the original option value (it may be a number).
        onChange?.(items.find((item) => String(item.value) === next)?.value ?? next);
      }}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  inputText: { flex: 1, paddingVertical: spacing.sm, color: colors.text, fontSize: font.size.base },
  inline: { alignSelf: "flex-start", minWidth: 120 },
  slider: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  sliderTrack: { flex: 1, height: THUMB + spacing.md, justifyContent: "center" },
  sliderRail: { height: 4, borderRadius: radii.pill, backgroundColor: colors.surfaceAlt, overflow: "hidden" },
  sliderFill: { height: "100%", backgroundColor: colors.primary },
  sliderThumb: {
    position: "absolute",
    width: THUMB,
    height: THUMB,
    marginLeft: -THUMB / 2,
    borderRadius: THUMB / 2,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  sliderValue: { minWidth: 32, textAlign: "right", fontVariant: ["tabular-nums"] },
  switch: { flexDirection: "row", alignItems: "center", gap: spacing.md },
});
