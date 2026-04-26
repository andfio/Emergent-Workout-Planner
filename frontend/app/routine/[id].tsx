import { useEffect, useState } from "react";
import { View, ActivityIndicator } from "react-native";
import { useLocalSearchParams } from "expo-router";
import RoutineEditor from "../../src/RoutineEditor";
import { api, Routine } from "../../src/api";
import { colors } from "../../src/theme";

export default function EditRoutineScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [routine, setRoutine] = useState<Routine | null>(null);

  useEffect(() => {
    if (id) {
      api.getRoutine(id).then(setRoutine).catch(console.warn);
    }
  }, [id]);

  if (!routine) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return <RoutineEditor initial={routine} onSaved={() => {}} />;
}
