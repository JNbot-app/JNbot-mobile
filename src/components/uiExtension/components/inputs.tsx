import React, { useContext, useEffect, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, Switch as RNSwitch, TextInput, View } from "react-native";
import { isHttpUrl, type UiPropValue } from "../../../generated/client-contract/uiExtension";
import { useFeedback } from "../../AppFeedback";
import { PickerField } from "../../PickerField";
import { SegmentedTabs } from "../../SegmentedTabs";
import { Button as UiButton, Txt } from "../../ui";
import { colors, font, radii, spacing } from "../../../theme/theme";
import { InlineChildren, UiViewContext, textOf, useHandler, type UiComponentProps } from "../UiView";
import { icon, options, str } from "./style";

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
  switch: { flexDirection: "row", alignItems: "center", gap: spacing.md },
});
