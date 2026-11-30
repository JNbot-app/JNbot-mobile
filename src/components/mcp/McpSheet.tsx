import React from "react";
import { Modal, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { IconButton, Txt } from "../ui";
import { colors, spacing } from "../../theme/theme";

/** Page sheet with a title and close button, shared by the AI access sheets. */
export function McpSheet({ visible, title, subtitle, onClose, children }: {
  visible: boolean;
  title?: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <SafeAreaView style={styles.safe} edges={["top", "left", "right", "bottom"]}>
        <View style={styles.header}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt variant="heading" numberOfLines={1}>{title}</Txt>
            {subtitle ? <Txt variant="faint" numberOfLines={1}>{subtitle}</Txt> : null}
          </View>
          <IconButton accessibilityLabel="Close" bg="transparent" size={36} onPress={onClose}>
            <Ionicons name="close" size={24} color={colors.text} />
          </IconButton>
        </View>
        {visible ? children : null}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderSubtle },
});
