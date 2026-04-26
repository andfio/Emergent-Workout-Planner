import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api, WorkoutSession } from "../../src/api";
import { colors, fonts, muscleGroupLabel } from "../../src/theme";

const formatDate = (iso: string) => {
  try {
    return new Date(iso).toLocaleDateString("it-IT", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
};

const formatDuration = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s}s`;
};

export default function WorkoutDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [workout, setWorkout] = useState<WorkoutSession | null>(null);

  useEffect(() => {
    if (id) api.getWorkout(id).then(setWorkout).catch(console.warn);
  }, [id]);

  if (!workout) {
    return (
      <SafeAreaView style={styles.container} edges={["bottom"]}>
        <ActivityIndicator color={colors.primary} size="large" style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }

  const totalVolume = workout.exercises.reduce(
    (acc, e) => acc + e.sets.reduce((a, s) => a + s.weight * s.reps, 0),
    0
  );
  const totalSets = workout.exercises.reduce((acc, e) => acc + e.sets.length, 0);

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.date}>{formatDate(workout.completed_at)}</Text>
        <Text style={styles.title}>{workout.routine_name}</Text>

        <View style={styles.statsCard}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{workout.exercises.length}</Text>
            <Text style={styles.statLabel}>ESERCIZI</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{totalSets}</Text>
            <Text style={styles.statLabel}>SERIE</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{formatDuration(workout.duration_seconds)}</Text>
            <Text style={styles.statLabel}>DURATA</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{Math.round(totalVolume)}kg</Text>
            <Text style={styles.statLabel}>VOLUME</Text>
          </View>
        </View>

        {workout.exercises.map((ex, i) => (
          <View key={i} style={styles.exCard}>
            <View style={styles.exHeader}>
              <View style={styles.exNumber}>
                <Text style={styles.exNumberText}>{i + 1}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.exName}>{ex.exercise_name}</Text>
                <Text style={styles.exGroup}>{muscleGroupLabel(ex.muscle_group).toUpperCase()}</Text>
              </View>
            </View>

            {ex.sets.length > 0 ? (
              <View style={styles.setsList}>
                <View style={styles.setHead}>
                  <Text style={[styles.setHeadText, { width: 50 }]}>SERIE</Text>
                  <Text style={[styles.setHeadText, { flex: 1 }]}>PESO</Text>
                  <Text style={[styles.setHeadText, { flex: 1 }]}>REPS</Text>
                </View>
                {ex.sets.map((s, j) => (
                  <View key={j} style={styles.setLine}>
                    <Text style={styles.setIdx}>{j + 1}</Text>
                    <Text style={styles.setVal}>{s.weight}kg</Text>
                    <Text style={styles.setVal}>{s.reps}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={styles.skipped}>Esercizio saltato</Text>
            )}

            {!!ex.notes && (
              <View style={styles.notes}>
                <Ionicons name="document-text-outline" size={14} color={colors.textMuted} />
                <Text style={styles.notesText}>{ex.notes}</Text>
              </View>
            )}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 16, paddingBottom: 40 },
  date: { fontFamily: fonts.bodyBold, fontSize: 11, color: colors.textMuted, letterSpacing: 1.5 },
  title: { fontFamily: fonts.heading, fontSize: 30, color: colors.textPrimary, letterSpacing: 2, marginTop: 4 },
  statsCard: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginTop: 14,
    marginBottom: 18,
    borderRadius: 4,
  },
  stat: { flex: 1, alignItems: "center" },
  divider: { width: 1, backgroundColor: colors.border, marginVertical: 4 },
  statValue: { fontFamily: fonts.heading, fontSize: 24, color: colors.textPrimary, letterSpacing: 1 },
  statLabel: { fontFamily: fonts.bodyBold, fontSize: 9, color: colors.textMuted, letterSpacing: 1.5, marginTop: 2 },
  exCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
    borderRadius: 4,
    padding: 14,
    marginBottom: 12,
  },
  exHeader: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 10 },
  exNumber: {
    width: 34,
    height: 34,
    backgroundColor: colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
  },
  exNumberText: { fontFamily: fonts.heading, fontSize: 18, color: colors.textPrimary },
  exName: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.textPrimary },
  exGroup: { fontFamily: fonts.bodyBold, fontSize: 10, color: colors.primary, letterSpacing: 1.5, marginTop: 2 },
  setsList: { marginTop: 4 },
  setHead: { flexDirection: "row", alignItems: "center", paddingVertical: 4 },
  setHeadText: { fontFamily: fonts.bodyBold, fontSize: 9, color: colors.textMuted, letterSpacing: 1.5 },
  setLine: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  setIdx: { width: 50, fontFamily: fonts.heading, fontSize: 18, color: colors.textPrimary },
  setVal: { flex: 1, fontFamily: fonts.heading, fontSize: 20, color: colors.textPrimary, letterSpacing: 1 },
  skipped: { fontFamily: fonts.body, fontSize: 13, color: colors.textMuted, fontStyle: "italic", paddingVertical: 6 },
  notes: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: colors.surfaceElevated,
    borderRadius: 4,
    padding: 10,
    marginTop: 10,
  },
  notesText: { flex: 1, fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary, lineHeight: 18 },
});
