import { useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  ScrollView,
  Modal,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api, Exercise } from "../../src/api";
import { colors, fonts, muscleGroups, muscleGroupLabel } from "../../src/theme";
import { confirmAction } from "../../src/dialog";

export default function LibraryScreen() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newGroup, setNewGroup] = useState<string>("petto");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api.listExercises();
      setExercises(data);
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

  const filtered = useMemo(() => {
    return exercises.filter((e) => {
      if (filter && e.muscle_group !== filter) return false;
      if (search && !e.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [exercises, search, filter]);

  const handleCreate = async () => {
    if (!newName.trim()) {
      Alert.alert("Nome richiesto", "Inserisci un nome per l'esercizio");
      return;
    }
    setSaving(true);
    try {
      await api.createExercise({ name: newName.trim(), muscle_group: newGroup });
      setNewName("");
      setNewGroup("petto");
      setModalOpen(false);
      load();
    } catch (e: any) {
      Alert.alert("Errore", e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (ex: Exercise) => {
    if (!ex.is_custom) return;
    confirmAction(
      {
        title: "Elimina esercizio",
        message: `Eliminare "${ex.name}"?`,
        confirmText: "Elimina",
        destructive: true,
      },
      async () => {
        try {
          await api.deleteExercise(ex.id);
          load();
        } catch (e) {
          console.warn(e);
        }
      }
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Cerca esercizio..."
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
            testID="input-search-exercise"
          />
          {!!search && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filtersRow}
      >
        <TouchableOpacity
          onPress={() => setFilter(null)}
          style={[styles.filterChip, filter === null && styles.filterChipActive]}
          testID="filter-all"
        >
          <Text style={[styles.filterText, filter === null && styles.filterTextActive]}>TUTTI</Text>
        </TouchableOpacity>
        {muscleGroups.map((g) => (
          <TouchableOpacity
            key={g.id}
            onPress={() => setFilter(g.id)}
            style={[styles.filterChip, filter === g.id && styles.filterChipActive]}
            testID={`filter-${g.id}`}
          >
            <Ionicons
              name={g.icon as any}
              size={14}
              color={filter === g.id ? colors.textPrimary : colors.textMuted}
            />
            <Text style={[styles.filterText, filter === g.id && styles.filterTextActive]}>
              {g.label.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <ActivityIndicator color={colors.primary} size="large" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100 }}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          renderItem={({ item }) => (
            <View style={styles.exerciseRow} testID={`exercise-${item.id}`}>
              <View style={styles.exIcon}>
                <Ionicons name="fitness" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Text style={styles.exName}>{item.name}</Text>
                  {item.is_custom && (
                    <View style={styles.customBadge}>
                      <Text style={styles.customBadgeText}>CUSTOM</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.exGroup}>{muscleGroupLabel(item.muscle_group).toUpperCase()}</Text>
                {!!item.description && (
                  <Text style={styles.exDesc} numberOfLines={1}>
                    {item.description}
                  </Text>
                )}
              </View>
              {item.is_custom && (
                <TouchableOpacity
                  onPress={() => handleDelete(item)}
                  style={styles.deleteBtn}
                  testID={`btn-delete-exercise-${item.id}`}
                >
                  <Ionicons name="trash" size={18} color={colors.primary} />
                </TouchableOpacity>
              )}
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>Nessun esercizio trovato</Text>
            </View>
          }
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => setModalOpen(true)}
        testID="btn-add-custom-exercise"
      >
        <Ionicons name="add" size={26} color={colors.textPrimary} />
        <Text style={styles.fabText}>AGGIUNGI ESERCIZIO</Text>
      </TouchableOpacity>

      <Modal visible={modalOpen} animationType="slide" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalWrap}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>NUOVO ESERCIZIO</Text>
              <TouchableOpacity onPress={() => setModalOpen(false)} testID="btn-close-modal">
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.label}>Nome</Text>
            <TextInput
              value={newName}
              onChangeText={setNewName}
              placeholder="es. Panca Stretta"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              testID="input-new-exercise-name"
            />
            <Text style={styles.label}>Gruppo Muscolare</Text>
            <View style={styles.groupGrid}>
              {muscleGroups.map((g) => (
                <TouchableOpacity
                  key={g.id}
                  onPress={() => setNewGroup(g.id)}
                  style={[styles.groupChip, newGroup === g.id && styles.groupChipActive]}
                  testID={`select-group-${g.id}`}
                >
                  <Ionicons
                    name={g.icon as any}
                    size={16}
                    color={newGroup === g.id ? colors.textPrimary : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.groupChipText,
                      newGroup === g.id && { color: colors.textPrimary },
                    ]}
                  >
                    {g.label.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              style={[styles.saveBtn, saving && { opacity: 0.6 }]}
              disabled={saving}
              onPress={handleCreate}
              testID="btn-save-exercise"
            >
              <Text style={styles.saveBtnText}>{saving ? "SALVATAGGIO..." : "SALVA"}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  searchRow: { paddingHorizontal: 16, paddingTop: 12 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    height: 50,
    gap: 10,
    borderRadius: 4,
  },
  searchInput: { flex: 1, color: colors.textPrimary, fontFamily: fonts.body, fontSize: 14 },
  filtersRow: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    height: 38,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 4,
  },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: {
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    color: colors.textMuted,
    letterSpacing: 1.5,
  },
  filterTextActive: { color: colors.textPrimary },
  exerciseRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 12,
    borderRadius: 4,
  },
  exIcon: {
    width: 42,
    height: 42,
    backgroundColor: colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
  },
  exName: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.textPrimary },
  exGroup: { fontFamily: fonts.bodyBold, fontSize: 10, color: colors.primary, letterSpacing: 1.5, marginTop: 2 },
  exDesc: { fontFamily: fonts.body, fontSize: 12, color: colors.textMuted, marginTop: 2 },
  customBadge: { backgroundColor: colors.accent, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 2 },
  customBadgeText: { fontFamily: fonts.bodyBold, fontSize: 9, color: colors.textPrimary, letterSpacing: 1 },
  deleteBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceElevated,
    borderRadius: 4,
  },
  empty: { alignItems: "center", paddingVertical: 40 },
  emptyText: { fontFamily: fonts.body, color: colors.textMuted },
  fab: {
    position: "absolute",
    bottom: 20,
    left: 16,
    right: 16,
    backgroundColor: colors.primary,
    height: 56,
    borderRadius: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  fabText: { fontFamily: fonts.heading, fontSize: 18, color: colors.textPrimary, letterSpacing: 2 },
  modalWrap: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopWidth: 2,
    borderTopColor: colors.primary,
    padding: 20,
    paddingBottom: 36,
    gap: 12,
  },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 },
  modalTitle: { fontFamily: fonts.heading, fontSize: 24, color: colors.textPrimary, letterSpacing: 2 },
  label: { fontFamily: fonts.bodyBold, fontSize: 11, color: colors.textMuted, letterSpacing: 1.5, marginTop: 4 },
  input: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.textPrimary,
    padding: 14,
    fontFamily: fonts.bodyMedium,
    fontSize: 16,
    borderRadius: 4,
  },
  groupGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  groupChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    height: 40,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 4,
  },
  groupChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  groupChipText: { fontFamily: fonts.bodyBold, fontSize: 11, color: colors.textSecondary, letterSpacing: 1 },
  saveBtn: {
    backgroundColor: colors.primary,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    borderRadius: 4,
  },
  saveBtnText: { fontFamily: fonts.heading, fontSize: 20, color: colors.textPrimary, letterSpacing: 2 },
});
