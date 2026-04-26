export const colors = {
  bg: "#050505",
  surface: "#121212",
  surfaceElevated: "#1C1C1E",
  textPrimary: "#FFFFFF",
  textSecondary: "#A1A1AA",
  textMuted: "#71717A",
  primary: "#FF3B30",
  primaryHover: "#FF4F45",
  accent: "#007AFF",
  success: "#32D74B",
  border: "rgba(255,255,255,0.1)",
  borderStrong: "rgba(255,255,255,0.2)",
};

export const fonts = {
  heading: "BebasNeue_400Regular",
  body: "Manrope_400Regular",
  bodyMedium: "Manrope_500Medium",
  bodyBold: "Manrope_700Bold",
  bodyExtraBold: "Manrope_800ExtraBold",
};

export const muscleGroups = [
  { id: "petto", label: "Petto", icon: "fitness" },
  { id: "schiena", label: "Schiena", icon: "body" },
  { id: "gambe", label: "Gambe", icon: "walk" },
  { id: "spalle", label: "Spalle", icon: "barbell" },
  { id: "braccia", label: "Braccia", icon: "barbell-outline" },
  { id: "core", label: "Core", icon: "flame" },
] as const;

export const muscleGroupLabel = (id: string) => {
  const m = muscleGroups.find((g) => g.id === id);
  return m ? m.label : id;
};
