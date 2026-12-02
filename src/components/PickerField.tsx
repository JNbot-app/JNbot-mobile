import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { List } from './List';
import { BottomSheet } from './BottomSheet';
import { NativeIcon } from './NativeIcon';
import { Badge, Button, IconButton, Txt } from './ui';
import { colors, font, radii, spacing } from '../theme/theme';

const isAndroid = Platform.OS === 'android';
const SEARCH_THRESHOLD = 7;

export type Choice = {
  label: string;
  value: string | number;
  description?: string;
};

const optionLabel = (options: Choice[], value: unknown) =>
  options.find((item) => item.value === value)?.label ?? String(value ?? '');

function SelectedChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <View style={styles.chip}>
      <Txt variant="faint" numberOfLines={1} style={styles.chipText}>
        {label}
      </Txt>
      <Pressable
        hitSlop={6}
        onPress={onRemove}
        android_ripple={{ color: colors.surfaceHover, borderless: true, radius: 14 }}
        style={styles.chipRemove}
        accessibilityRole="button"
        accessibilityLabel={`Remove ${label}`}
      >
        <NativeIcon sf="xmark" material="close" size={14} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}

function PickerOptionRow({
  item,
  active,
  multiple,
  isCustom,
  showDivider,
  onChoose,
  onRemoveCustom,
}: {
  item: Choice;
  active: boolean;
  multiple: boolean;
  isCustom: boolean;
  showDivider: boolean;
  onChoose: () => void;
  onRemoveCustom: () => void;
}) {
  const androidIndicator = multiple ? (
    <NativeIcon
      sf={active ? 'checkmark.circle.fill' : 'circle'}
      material={active ? 'check-box' : 'check-box-outline-blank'}
      size={22}
      color={active ? colors.primary : colors.textFaint}
    />
  ) : (
    <NativeIcon
      sf={active ? 'checkmark' : 'circle'}
      material={active ? 'radio-button-checked' : 'radio-button-unchecked'}
      size={22}
      color={active ? colors.primary : colors.textFaint}
    />
  );

  const iosIndicator = multiple ? (
    <NativeIcon
      sf={active ? 'checkmark.circle.fill' : 'circle'}
      material={active ? 'check-box' : 'check-box-outline-blank'}
      size={21}
      color={active ? colors.primary : colors.textFaint}
    />
  ) : active ? (
    <NativeIcon sf="checkmark" material="check" size={18} color={colors.primary} />
  ) : null;

  return (
    <Pressable
      accessibilityRole={multiple ? 'checkbox' : 'radio'}
      accessibilityState={multiple ? { checked: active } : { selected: active }}
      android_ripple={{ color: colors.surfaceHover, foreground: true }}
      onPress={() => {
        if (!isAndroid) void Haptics.selectionAsync().catch(() => {});
        onChoose();
      }}
      style={({ pressed }) => [
        styles.pickerRow,
        isAndroid && styles.pickerRowAndroid,
        isAndroid && active && styles.pickerRowSelectedAndroid,
        !isAndroid && showDivider && styles.pickerRowDividerIos,
        !isAndroid && pressed && styles.pickerRowPressedIos,
      ]}
    >
      {isAndroid ? androidIndicator : null}
      <View style={styles.rowCopy}>
        <View style={styles.rowTitleContainer}>
          <Txt
            variant="body"
            numberOfLines={1}
            style={[styles.rowTitle, active && styles.rowTitleSelected]}
          >
            {item.label}
          </Txt>
          {isCustom ? (
            <Badge label="Custom" color={colors.primary} bg={colors.primarySoft} />
          ) : null}
        </View>
        {item.description ? (
          <Txt variant="faint" numberOfLines={2}>
            {item.description}
          </Txt>
        ) : null}
      </View>
      <View style={styles.rowActions}>
        {isCustom ? (
          <Pressable
            hitSlop={8}
            android_ripple={{ color: colors.surfaceHover, borderless: true, radius: 18 }}
            onPress={onRemoveCustom}
            style={styles.trashBtn}
            accessibilityRole="button"
            accessibilityLabel={`Delete custom value ${item.label}`}
          >
            <NativeIcon sf="trash" material="delete-outline" size={18} color={colors.danger} />
          </Pressable>
        ) : null}
        {!isAndroid ? iosIndicator : null}
      </View>
    </Pressable>
  );
}

export function PickerModal({
  visible,
  title,
  options,
  value,
  multiple,
  clearable,
  freeSolo,
  onChange,
  onClose,
}: {
  visible: boolean;
  title: string;
  options: Choice[];
  value: unknown;
  multiple: boolean;
  clearable?: boolean;
  freeSolo?: boolean;
  onChange: (value: unknown) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [customChoices, setCustomChoices] = useState<Choice[]>([]);

  const selected: (string | number)[] = useMemo(() => {
    if (!multiple) {
      return value !== undefined && value !== null && value !== ''
        ? [value as string | number]
        : [];
    }
    return (Array.isArray(value) ? value : []).filter(
      (entry) => entry !== undefined && entry !== null && entry !== '',
    ) as (string | number)[];
  }, [multiple, value]);

  useEffect(() => {
    if (visible) {
      setQuery('');
      const optionValues = new Set(options.map((item) => item.value));
      const existingCustom = selected
        .filter((entry) => !optionValues.has(entry))
        .map((entry) => ({
          label: String(entry),
          value: entry,
          description: 'Custom value',
        }));
      setCustomChoices(existingCustom);
    }
  }, [visible]);

  const allOptions = useMemo(() => {
    const optionValues = new Set(options.map((item) => item.value));
    const uniqueCustom = customChoices.filter((c) => !optionValues.has(c.value));
    return [...uniqueCustom, ...options];
  }, [options, customChoices]);

  const filtered = useMemo(
    () =>
      allOptions.filter((item) => {
        const q = query.trim().toLowerCase();
        if (!q) return true;
        return (
          item.label.toLowerCase().includes(q) ||
          (item.description && item.description.toLowerCase().includes(q))
        );
      }),
    [allOptions, query],
  );

  const choose = (item: Choice) => {
    if (!multiple) {
      onChange(item.value);
      onClose();
      return;
    }
    onChange(
      selected.includes(item.value)
        ? selected.filter((entry) => entry !== item.value)
        : [...selected, item.value],
    );
  };

  const removeCustom = (itemValue: string | number) => {
    setCustomChoices((prev) => prev.filter((c) => c.value !== itemValue));
    if (multiple) {
      onChange(selected.filter((entry) => entry !== itemValue));
    } else if (value === itemValue) {
      onChange(undefined);
    }
  };

  const removeSelected = (itemValue: string | number) => {
    if (multiple) {
      onChange(selected.filter((entry) => entry !== itemValue));
    } else {
      onChange(undefined);
    }
    const isPredefined = options.some((item) => item.value === itemValue);
    if (!isPredefined) {
      setCustomChoices((prev) => prev.filter((c) => c.value !== itemValue));
    }
  };

  const clearAll = () => {
    onChange(multiple ? [] : undefined);
    setCustomChoices([]);
    if (!multiple) onClose();
  };

  const trimmedQuery = query.trim();
  const canAddCustom =
    Boolean(freeSolo && trimmedQuery) &&
    !allOptions.some(
      (item) =>
        String(item.value).toLowerCase() === trimmedQuery.toLowerCase() ||
        item.label.toLowerCase() === trimmedQuery.toLowerCase(),
    );

  const commitQuery = () => {
    if (!trimmedQuery) return;
    const existing = allOptions.find(
      (item) =>
        String(item.value).toLowerCase() === trimmedQuery.toLowerCase() ||
        item.label.toLowerCase() === trimmedQuery.toLowerCase(),
    );
    if (existing) {
      choose(existing);
      setQuery('');
      return;
    }
    if (!freeSolo) return;
    if (!multiple) {
      onChange(trimmedQuery);
      onClose();
      return;
    }
    const newChoice: Choice = {
      label: trimmedQuery,
      value: trimmedQuery,
      description: 'Custom value',
    };
    setCustomChoices((prev) => [
      newChoice,
      ...prev.filter((c) => c.value !== trimmedQuery),
    ]);
    if (!selected.includes(trimmedQuery)) {
      onChange([...selected, trimmedQuery]);
    }
    setQuery('');
  };

  const { height: windowHeight } = useWindowDimensions();
  const showSearch = Boolean(freeSolo || allOptions.length > SEARCH_THRESHOLD);
  const useBottomSheet = isAndroid || !showSearch;
  const fixedSheetHeight = useBottomSheet && showSearch
    ? Math.min(Math.round(windowHeight * 0.62), 520)
    : undefined;
  const hasSelection = selected.length > 0;

  const header = isAndroid ? (
    <View style={styles.headerAndroid}>
      <Txt variant="heading" numberOfLines={1} style={styles.headerTitleAndroid}>
        {title}
      </Txt>
      {clearable && hasSelection ? (
        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: colors.surfaceHover, foreground: true }}
          onPress={clearAll}
          style={styles.clearLink}
        >
          <Txt variant="label" style={styles.clearLinkText}>
            Clear
          </Txt>
        </Pressable>
      ) : null}
      <IconButton
        size={40}
        bg="transparent"
        accessibilityLabel="Close"
        onPress={onClose}
      >
        <NativeIcon sf="xmark" material="close" size={22} color={colors.textMuted} />
      </IconButton>
    </View>
  ) : (
    <View style={styles.headerIos}>
      <View style={styles.headerSideIos}>
        {clearable && hasSelection ? (
          <Pressable accessibilityRole="button" hitSlop={10} onPress={clearAll}>
            <Txt variant="body" style={{ color: colors.danger }}>
              Clear
            </Txt>
          </Pressable>
        ) : null}
      </View>
      <Txt variant="heading" numberOfLines={1} style={styles.headerTitleIos}>
        {title}
      </Txt>
      <View style={[styles.headerSideIos, styles.headerSideRightIos]}>
        <Pressable accessibilityRole="button" hitSlop={10} onPress={onClose}>
          <Txt variant="body" style={styles.doneTextIos}>
            Done
          </Txt>
        </Pressable>
      </View>
    </View>
  );

  const content = (
    <View
      style={[
        styles.sheetBody,
        !useBottomSheet && styles.sheetBodyFull,
        fixedSheetHeight !== undefined && { height: fixedSheetHeight },
      ]}
    >
      {header}
      {showSearch ? (
        <View style={styles.search}>
          <NativeIcon
            sf="magnifyingglass"
            material="search"
            size={isAndroid ? 20 : 18}
            color={colors.textFaint}
          />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={commitQuery}
            returnKeyType={freeSolo ? 'done' : 'search'}
            clearButtonMode="while-editing"
            placeholder={freeSolo ? 'Search or add custom value' : 'Search'}
            placeholderTextColor={colors.textFaint}
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.searchInput}
          />
          {isAndroid && query.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              hitSlop={8}
              android_ripple={{ color: colors.surfaceHover, borderless: true, radius: 16 }}
              onPress={() => setQuery('')}
              style={styles.searchClearBtn}
            >
              <NativeIcon sf="xmark.circle.fill" material="close" size={18} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {canAddCustom ? (
        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: colors.surfaceHover, foreground: true }}
          onPress={commitQuery}
          style={({ pressed }) => [styles.customChoice, !isAndroid && pressed && { opacity: 0.75 }]}
        >
          <NativeIcon sf="plus.circle.fill" material="add-circle-outline" size={20} color={colors.primary} />
          <Txt variant="body" numberOfLines={1} style={styles.customChoiceText}>
            Add “{trimmedQuery}”
          </Txt>
        </Pressable>
      ) : null}
      {multiple && hasSelection ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={styles.modalChipsContainer}
          contentContainerStyle={styles.modalChipsScroll}
        >
          {selected.map((val) => (
            <SelectedChip
              key={String(val)}
              label={optionLabel(allOptions, val)}
              onRemove={() => removeSelected(val)}
            />
          ))}
        </ScrollView>
      ) : null}
      <List
        data={filtered}
        keyExtractor={(item) => String(item.value)}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={useBottomSheet && fixedSheetHeight === undefined ? styles.sheetList : styles.fullList}
        contentContainerStyle={styles.pickerList}
        renderItem={({ item, index }) => (
          <PickerOptionRow
            item={item}
            active={selected.includes(item.value)}
            multiple={multiple}
            isCustom={customChoices.some((c) => c.value === item.value)}
            showDivider={index > 0}
            onChoose={() => choose(item)}
            onRemoveCustom={() => removeCustom(item.value)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyPicker}>
            <Txt variant="muted">
              {freeSolo ? 'Type a value above to add it.' : 'No matching options'}
            </Txt>
          </View>
        }
      />
      {isAndroid && multiple ? (
        <View style={styles.footerAndroid}>
          <Button
            title={hasSelection ? `Done (${selected.length})` : 'Done'}
            full
            onPress={onClose}
          />
        </View>
      ) : null}
    </View>
  );

  if (useBottomSheet) {
    return (
      <BottomSheet
        visible={visible}
        onClose={onClose}
        accessibilityLabel={title}
        dragHandleOnly
      >
        {content}
      </BottomSheet>
    );
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.pickerSheet} edges={['top', 'left', 'right', 'bottom']}>
        <KeyboardAvoidingView behavior="padding" style={styles.keyboardAvoid}>
          {content}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

export function PickerField({
  title,
  options,
  value,
  multiple = false,
  clearable,
  freeSolo,
  placeholder = 'Choose an option',
  onChange,
}: {
  title: string;
  options: Choice[];
  value: unknown;
  multiple?: boolean;
  clearable?: boolean;
  freeSolo?: boolean;
  placeholder?: string;
  onChange: (value: unknown) => void;
}) {
  const [open, setOpen] = useState(false);
  const values = multiple ? (Array.isArray(value) ? value : []) : [value];
  const validValues = values.filter(
    (entry) => entry !== undefined && entry !== null && entry !== '',
  ) as (string | number)[];
  const summary = validValues.map((entry) => optionLabel(options, entry));
  const hasValue = summary.length > 0;
  const label = multiple
    ? hasValue
      ? `${summary.length} selected`
      : placeholder
    : summary[0] || placeholder;

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}: ${label}`}
        android_ripple={{ color: colors.surfaceHover, foreground: true }}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.pickerButton,
          !isAndroid && pressed && { backgroundColor: colors.surfaceHover },
        ]}
      >
        <Txt
          variant="body"
          numberOfLines={1}
          style={[styles.pickerButtonText, { color: hasValue ? colors.text : colors.textFaint }]}
        >
          {label}
        </Txt>
        {!multiple && clearable && hasValue ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Clear ${title}`}
            hitSlop={8}
            android_ripple={{ color: colors.surfaceHover, borderless: true, radius: 16 }}
            onPress={(e) => {
              e.stopPropagation();
              onChange(undefined);
            }}
            style={styles.inlineClear}
          >
            <NativeIcon sf="xmark.circle.fill" material="close" size={17} color={colors.textFaint} />
          </Pressable>
        ) : null}
        <NativeIcon
          sf="chevron.up.chevron.down"
          material="arrow-drop-down"
          size={isAndroid ? 22 : 16}
          color={colors.textFaint}
        />
      </Pressable>
      {multiple && validValues.length > 0 ? (
        <View style={styles.fieldChipsWrap}>
          {validValues.map((entry) => (
            <SelectedChip
              key={String(entry)}
              label={optionLabel(options, entry)}
              onRemove={() => onChange(validValues.filter((v) => v !== entry))}
            />
          ))}
        </View>
      ) : null}
      <PickerModal
        visible={open}
        title={title}
        options={options}
        value={value}
        multiple={multiple}
        clearable={clearable}
        freeSolo={freeSolo}
        onChange={onChange}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  pickerButton: {
    minHeight: isAndroid ? 48 : 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
  },
  pickerButtonText: {
    flex: 1,
  },
  inlineClear: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerSheet: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  keyboardAvoid: {
    flex: 1,
  },
  sheetBody: {
    flexShrink: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  sheetBodyFull: {
    flex: 1,
    paddingTop: spacing.md,
  },
  headerAndroid: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingBottom: spacing.xs,
  },
  headerTitleAndroid: {
    flex: 1,
    minWidth: 0,
  },
  clearLink: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
    overflow: 'hidden',
  },
  clearLinkText: {
    color: colors.primary,
  },
  headerIos: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: spacing.xs,
  },
  headerSideIos: {
    minWidth: 60,
  },
  headerSideRightIos: {
    alignItems: 'flex-end',
  },
  headerTitleIos: {
    flex: 1,
    textAlign: 'center',
  },
  doneTextIos: {
    color: colors.primary,
    fontWeight: font.weight.semibold,
  },
  search: {
    minHeight: isAndroid ? 46 : 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: isAndroid ? spacing.lg : spacing.md,
    borderRadius: isAndroid ? radii.pill : radii.md,
    borderCurve: 'continuous',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderSubtle,
  },
  searchInput: {
    flex: 1,
    alignSelf: 'stretch',
    color: colors.text,
    paddingVertical: spacing.sm,
    fontSize: font.size.base,
  },
  searchClearBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customChoice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.primarySoft,
    overflow: 'hidden',
  },
  customChoiceText: {
    flex: 1,
    color: colors.primary,
    fontWeight: font.weight.medium,
  },
  modalChipsContainer: {
    flexGrow: 0,
    maxHeight: 40,
  },
  modalChipsScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: 2,
  },
  fieldChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceAlt,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingLeft: spacing.sm + 2,
    paddingRight: 6,
    paddingVertical: 5,
  },
  chipText: {
    fontSize: font.size.xs,
    color: colors.text,
    maxWidth: 220,
  },
  chipRemove: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetList: {
    flexGrow: 0,
    flexShrink: 1,
  },
  fullList: {
    flex: 1,
  },
  pickerList: {
    paddingBottom: spacing.sm,
    gap: isAndroid ? 2 : 0,
  },
  pickerRow: {
    minHeight: isAndroid ? 52 : 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  pickerRowAndroid: {
    borderRadius: radii.md,
    overflow: 'hidden',
  },
  pickerRowSelectedAndroid: {
    backgroundColor: colors.primarySoft,
  },
  pickerRowDividerIos: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderSubtle,
  },
  pickerRowPressedIos: {
    backgroundColor: colors.surfaceHover,
  },
  rowCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  rowTitle: {
    flexShrink: 1,
  },
  rowTitleSelected: {
    fontWeight: font.weight.semibold,
  },
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  trashBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyPicker: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  footerAndroid: {
    paddingTop: spacing.xs,
  },
});
