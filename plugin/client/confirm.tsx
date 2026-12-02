import { Modal } from "@getpaseo/plugin/client/ui";
import type { PluginTheme } from "@getpaseo/plugin";
import { Pressable, Text, View } from "react-native";

export interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm(): void;
}

export function ConfirmModal({ request, theme, onClose }: { request: ConfirmRequest | null; theme: PluginTheme; onClose(): void }) {
  return (
    <Modal title={request?.title ?? ""} open={request !== null} onOpenChange={(open) => !open && onClose()}>
      <Modal.Content>
        <Text style={{ color: theme.colors.foreground }}>{request?.message}</Text>
        <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
          <Pressable accessibilityRole="button" onPress={onClose} style={{ paddingHorizontal: 12, paddingVertical: 6 }}>
            <Text style={{ color: theme.colors.foregroundMuted }}>{request?.cancelLabel}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              request?.onConfirm();
              onClose();
            }}
            style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6, backgroundColor: theme.colors.accent }}
          >
            <Text style={{ color: theme.colors.accentForeground }}>{request?.confirmLabel}</Text>
          </Pressable>
        </View>
      </Modal.Content>
    </Modal>
  );
}
