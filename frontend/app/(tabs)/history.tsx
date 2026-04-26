import { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api, WorkoutSession } from "../../src/api";
import { colors, fonts } from "../../src/theme";
import { confirmAction } from "../../src/dialog";

const formatDate = (iso: string) => {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("it-IT", {
      day: "2-digit",
      month: "short",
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
  if (m === 0) return `${s}s`;
  return `${m}m ${s}s`;
};

const totalSets = (w: WorkoutSession) =>
  w.exercises.reduce((acc, e) => acc + e.sets.filter((s) => s.completed).length, 0);

const totalVolume = (w: WorkoutSession) =>
  w.exercises.reduce(
    (acc, e) => acc + e.sets.reduce((a, s) => a + (s.completed ? s.weight * s.reps : 0), 0),
    0
  );

export default function HistoryScreen() {
  const router = useRouter();
  const [workouts, setWorkouts] = useState<WorkoutSession[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await api.listWorkouts();
      setWorkouts(data);
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleDelete = (w: WorkoutSession) => {
    confirmAction(
      {
        title: "Elimina allenamento",
        message: `Eliminare "${w.routine_name}"?`,
        confirmText: "Elimina",
        destructive: true,
      },
      async () => {
        try {
          await api.deleteWorkout(w.id);
          load();
        } catch (e) {
          console.warn(e);
        }
      }
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["bottom"]}>
        <ActivityIndicator color={colors.primary} size="large" style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <FlatList
        data={workouts}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="time-outline" size={64} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>NESSUN ALLENAMENTO</Text>
            <Text style={styles.emptyText}>
              Completa il tuo primo allenamento per vederlo qui
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push(`/workout-detail/${item.id}` as any)}
            onLongPress={() => handleDelete(item)}
            testID={`workout-${item.id}`}
          >
            <View style={styles.cardHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.date}>{formatDate(item.completed_at)}</Text>
                <Text style={styles.title}>{item.routine_name}</Text>
              </View>
              <Ionicons name="chevron-forward" size={22} color={colors.textMuted} />
            </View>
            <View style={styles.statsRow}>
              <View style={styles.stat}>
                <Text style={styles.statValue}>{item.exercises.length}</Text>
                <Text style={styles.statLabel}>ESERCIZI</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.stat}>
                <Text style={styles.statValue}>{totalSets(item)}</Text>
                <Text style={styles.statLabel}>SERIE</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.stat}>
                <Text style={styles.statValue}>{formatDuration(item.duration_seconds)}</Text>
                <Text style={styles.statLabel}>DURATA</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.stat}>
                <Text style={styles.statValue}>{Math.round(totalVolume(item))}kg</Text>
                <Text style={styles.statLabel}>VOLUME</Text>
              </View>
            </View>
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  empty: { alignItems: "center", paddingTop: 80, paddingHorizontal: 24 },
  emptyTitle: { fontFamily: fonts.heading, fontSize: 24, color: colors.textPrimary, letterSpacing: 2, marginTop: 16 },
  emptyText: { fontFamily: fonts.body, fontSize: 14, color: colors.textMuted, textAlign: "center", marginTop: 8 },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    borderRadius: 4,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  date: { fontFamily: fonts.bodyBold, fontSize: 11, color: colors.textMuted, letterSpacing: 1 },
  title: { fontFamily: fonts.heading, fontSize: 22, color: colors.textPrimary, letterSpacing: 1.5, marginTop: 2 },
  statsRow: { flexDirection: "row", alignItems: "center" },
  stat: { flex: 1, alignItems: "center" },
  divider: { width: 1, height: 28, backgroundColor: colors.border },
  statValue: { fontFamily: fonts.heading, fontSize: 22, color: colors.textPrimary, letterSpacing: 1 },
  statLabel: { fontFamily: fonts.bodyBold, fontSize: 9, color: colors.textMuted, letterSpacing: 1.5, marginTop: 2 },
});
