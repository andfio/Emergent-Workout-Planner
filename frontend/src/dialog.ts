import { Alert, Platform } from "react-native";

type ConfirmOptions = {
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
};

export function confirmAction(opts: ConfirmOptions, onConfirm: () => void) {
  const { title, message = "", confirmText = "OK", cancelText = "Annulla", destructive = false } = opts;
  if (Platform.OS === "web") {
    const ok = typeof window !== "undefined" && window.confirm(message ? `${title}\n\n${message}` : title);
    if (ok) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: cancelText, style: "cancel" },
    {
      text: confirmText,
      style: destructive ? "destructive" : "default",
      onPress: onConfirm,
    },
  ]);
}

type ChoiceOptions = {
  title: string;
  message?: string;
  options: { label: string; onPress?: () => void; style?: "default" | "cancel" | "destructive" }[];
};

export function showChoice({ title, message = "", options }: ChoiceOptions) {
  if (Platform.OS === "web") {
    // Build a numbered prompt for web fallback
    const list = options
      .map((o, i) => `${i + 1}. ${o.label}`)
      .join("\n");
    const ans = typeof window !== "undefined" && window.prompt(`${title}${message ? "\n" + message : ""}\n\n${list}\n\nInserisci il numero della scelta (annulla per chiudere):`);
    if (ans == null) return;
    const idx = parseInt(ans, 10) - 1;
    if (idx >= 0 && idx < options.length) {
      options[idx].onPress?.();
    }
    return;
  }
  Alert.alert(
    title,
    message,
    options.map((o) => ({ text: o.label, style: o.style, onPress: o.onPress }))
  );
}
