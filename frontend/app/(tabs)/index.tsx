import { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Alert,
  ImageBackground,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api, Routine } from "../../src/api";
import { colors, fonts, muscleGroupLabel } from "../../src/theme";
import { confirmAction } from "../../src/dialog";

export default function RoutinesScreen() {
  const router = useRouter();
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api.listRoutines();
      setRoutines(data);
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleDelete = (r: Routine) => {
    confirmAction(
      {
        title: "Elimina scheda",
        message: `Vuoi eliminare "${r.name}"?`,
        confirmText: "Elimina",
        destructive: true,
      },
      async () => {
        try {
          await api.deleteRoutine(r.id);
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
        data={routines}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <ImageBackground
            source={{
              uri: "https://static.prod-images.emergentagent.com/jobs/b955238f-2d81-45ae-87aa-3afab38fadac/images/4917098e5f9f7e5a428ec2b2319b7cebd463abaaa6a3cb63330278aa8f1f6b1b.png",
            }}
            style={styles.heroBg}
            imageStyle={{ opacity: 0.35 }}
          >
            <View style={styles.heroOverlay}>
              <Text style={styles.heroLabel}>READY TO TRAIN</Text>
              <Text style={styles.heroTitle}>LE TUE SCHEDE</Text>
              <Text style={styles.heroSubtitle}>
                {routines.length === 0
                  ? "Crea la tua prima scheda di allenamento"
                  : `${routines.length} scheda${routines.length === 1 ? "" : "e"} disponibile${routines.length === 1 ? "" : "i"}`}
              </Text>
            </View>
          </ImageBackground>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="barbell-outline" size={64} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>NESSUNA SCHEDA</Text>
            <Text style={styles.emptyText}>Tocca il pulsante in basso per creare la tua prima scheda</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card} testID={`routine-card-${item.id}`}>
            <TouchableOpacity
              style={styles.cardBody}
              onPress={() => router.push(`/workout/${item.id}` as any)}
              testID={`btn-start-${item.id}`}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{item.name}</Text>
                {!!item.description && (
                  <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>
                )}
                <View style={styles.cardMeta}>
                  <Ionicons name="fitness" size={14} color={colors.textMuted} />
                  <Text style={styles.cardMetaText}>
                    {item.exercises.length} esercizi{item.exercises.length === 1 ? "o" : ""}
                  </Text>
                </View>
                <View style={styles.tagsRow}>
                  {Array.from(new Set(item.exercises.map((e) => e.muscle_group)))
                    .slice(0, 4)
                    .map((g) => (
                      <View key={g} style={styles.tag}>
                        <Text style={styles.tagText}>{muscleGroupLabel(g)}</Text>
                      </View>
                    ))}
                </View>
              </View>
              <View style={styles.playBtn}>
                <Ionicons name="play" size={26} color={colors.textPrimary} />
              </View>
            </TouchableOpacity>
            <View style={styles.cardActions}>
              <TouchableOpacity
                style={styles.cardActionBtn}
                onPress={() => router.push(`/routine/${item.id}` as any)}
                testID={`btn-edit-${item.id}`}
              >
                <Ionicons name="create-outline" size={18} color={colors.textSecondary} />
                <Text style={styles.cardActionText}>MODIFICA</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.cardActionBtn}
                onPress={() => handleDelete(item)}
                testID={`btn-delete-${item.id}`}
              >
                <Ionicons name="trash-outline" size={18} color={colors.primary} />
                <Text style={[styles.cardActionText, { color: colors.primary }]}>ELIMINA</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push("/routine/new")}
        testID="btn-new-routine"
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={28} color={colors.textPrimary} />
        <Text style={styles.fabText}>NUOVA SCHEDA</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  listContent: { paddingBottom: 120 },
  heroBg: { paddingHorizontal: 20, paddingVertical: 32, marginBottom: 16, backgroundColor: "#000" },
  heroOverlay: {},
  heroLabel: {
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    letterSpacing: 3,
    color: colors.primary,
    marginBottom: 6,
  },
  heroTitle: {
    fontFamily: fonts.heading,
    fontSize: 44,
    color: colors.textPrimary,
    letterSpacing: 2,
    lineHeight: 46,
  },
  heroSubtitle: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 6,
  },
  empty: { alignItems: "center", paddingTop: 60, paddingHorizontal: 24 },
  emptyTitle: {
    fontFamily: fonts.heading,
    fontSize: 24,
    color: colors.textPrimary,
    letterSpacing: 2,
    marginTop: 16,
  },
  emptyText: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.textMuted,
    textAlign: "center",
    marginTop: 8,
  },
  card: {
    marginHorizontal: 16,
    marginBottom: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 4,
    overflow: "hidden",
  },
  cardBody: { flexDirection: "row", alignItems: "center", padding: 18 },
  cardTitle: {
    fontFamily: fonts.heading,
    fontSize: 24,
    color: colors.textPrimary,
    letterSpacing: 1.5,
  },
  cardDesc: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  cardMeta: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 },
  cardMetaText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.textMuted },
  tagsRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 },
  tag: {
    backgroundColor: colors.surfaceElevated,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tagText: {
    fontFamily: fonts.bodyBold,
    fontSize: 10,
    color: colors.textSecondary,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  playBtn: {
    width: 56,
    height: 56,
    borderRadius: 4,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 14,
  },
  cardActions: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  cardActionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    gap: 6,
  },
  cardActionText: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    color: colors.textSecondary,
    letterSpacing: 1.5,
  },
  fab: {
    position: "absolute",
    bottom: 20,
    left: 16,
    right: 16,
    backgroundColor: colors.primary,
    height: 60,
    borderRadius: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowColor: colors.primary,
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  fabText: {
    fontFamily: fonts.heading,
    fontSize: 20,
    color: colors.textPrimary,
    letterSpacing: 2,
  },
});
