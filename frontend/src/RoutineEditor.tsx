import { useEffect, useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  Modal,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api, Exercise, RoutineExercise, Routine } from "./api";
import { colors, fonts, muscleGroups, muscleGroupLabel } from "./theme";

type Props = {
  initial?: Routine;
  onSaved: () => void;
};

const REST_PRESETS = [30, 60, 90, 120, 180, 240];

export default function RoutineEditor({ initial, onSaved }: Props) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [exercises, setExercises] = useState<RoutineExercise[]>(initial?.exercises || []);
  const [saving, setSaving] = useState(false);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [allExercises, setAllExercises] = useState<Exercise[]>([]);
  const [loadingPicker, setLoadingPicker] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const [pickerFilter, setPickerFilter] = useState<string | null>(null);

  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  useEffect(() => {
    if (pickerOpen && allExercises.length === 0) {
      setLoadingPicker(true);
      api
        .listExercises()
        .then(setAllExercises)
        .finally(() => setLoadingPicker(false));
    }
  }, [pickerOpen, allExercises.length]);

  const filteredPicker = useMemo(() => {
    return allExercises.filter((e) => {
      if (pickerFilter && e.muscle_group !== pickerFilter) return false;
      if (pickerSearch && !e.name.toLowerCase().includes(pickerSearch.toLowerCase())) return false;
      return true;
    });
  }, [allExercises, pickerSearch, pickerFilter]);

  const addExercise = (ex: Exercise) => {
    setExercises((prev) => [
      ...prev,
      {
        exercise_id: ex.id,
        exercise_name: ex.name,
        muscle_group: ex.muscle_group,
        target_sets: 3,
        target_reps: "10",
        rest_seconds: 90,
      },
    ]);
    setPickerOpen(false);
    setPickerSearch("");
    setPickerFilter(null);
  };

  const removeExercise = (i: number) => {
    setExercises((prev) => prev.filter((_, idx) => idx !== i));
  };

  const moveExercise = (i: number, dir: -1 | 1) => {
    setExercises((prev) => {
      const next = [...prev];
      const j = i + dir;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  };

  const updateExercise = (i: number, patch: Partial<RoutineExercise>) => {
    setExercises((prev) => prev.map((e, idx) => (idx === i ? { ...e, ...patch } : e)));
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert("Nome richiesto", "Inserisci un nome per la scheda");
      return;
    }
    if (exercises.length === 0) {
      Alert.alert("Aggiungi esercizi", "Aggiungi almeno un esercizio alla scheda");
      return;
    }
    setSaving(true);
    try {
      if (initial) {
        await api.updateRoutine(initial.id, { name: name.trim(), description, exercises });
      } else {
        await api.createRoutine({ name: name.trim(), description, exercises });
      }
      onSaved();
      router.back();
    } catch (e: any) {
      Alert.alert("Errore", e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <Text style={styles.label}>Nome Scheda</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="es. Push Day, Full Body, ..."
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            testID="input-routine-name"
          />
          <Text style={styles.label}>Descrizione (opzionale)</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Note sulla scheda..."
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { height: 70, textAlignVertical: "top" }]}
            multiline
            testID="input-routine-description"
          />

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>ESERCIZI ({exercises.length})</Text>
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => setPickerOpen(true)}
              testID="btn-add-exercise"
            >
              <Ionicons name="add" size={18} color={colors.textPrimary} />
              <Text style={styles.addBtnText}>AGGIUNGI</Text>
            </TouchableOpacity>
          </View>

          {exercises.length === 0 && (
            <View style={styles.emptyExercises}>
              <Text style={styles.emptyText}>Nessun esercizio. Tocca AGGIUNGI per iniziare.</Text>
            </View>
          )}

          {exercises.map((ex, i) => (
            <View key={`${ex.exercise_id}-${i}`} style={styles.exCard} testID={`routine-exercise-${i}`}>
              <View style={styles.exHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.exName}>{ex.exercise_name}</Text>
                  <Text style={styles.exGroup}>{muscleGroupLabel(ex.muscle_group).toUpperCase()}</Text>
                </View>
                <TouchableOpacity
                  onPress={() => moveExercise(i, -1)}
                  style={styles.iconBtn}
                  testID={`btn-move-up-${i}`}
                >
                  <Ionicons name="arrow-up" size={16} color={colors.textSecondary} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => moveExercise(i, 1)}
                  style={styles.iconBtn}
                  testID={`btn-move-down-${i}`}
                >
                  <Ionicons name="arrow-down" size={16} color={colors.textSecondary} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => removeExercise(i)}
                  style={styles.iconBtn}
                  testID={`btn-remove-exercise-${i}`}
                >
                  <Ionicons name="trash" size={16} color={colors.primary} />
                </TouchableOpacity>
              </View>

              <View style={styles.fieldsRow}>
                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>SERIE</Text>
                  <View style={styles.stepper}>
                    <TouchableOpacity
                      style={styles.stepBtn}
                      onPress={() => updateExercise(i, { target_sets: Math.max(1, ex.target_sets - 1) })}
                      testID={`btn-sets-minus-${i}`}
                    >
                      <Ionicons name="remove" size={18} color={colors.textPrimary} />
                    </TouchableOpacity>
                    <Text style={styles.stepValue}>{ex.target_sets}</Text>
                    <TouchableOpacity
                      style={styles.stepBtn}
                      onPress={() => updateExercise(i, { target_sets: ex.target_sets + 1 })}
                      testID={`btn-sets-plus-${i}`}
                    >
                      <Ionicons name="add" size={18} color={colors.textPrimary} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>RIPETIZIONI</Text>
                  <TextInput
                    value={ex.target_reps}
                    onChangeText={(t) => updateExercise(i, { target_reps: t })}
                    placeholder="10"
                    placeholderTextColor={colors.textMuted}
                    style={styles.repsInput}
                    testID={`input-reps-${i}`}
                  />
                </View>
              </View>

              <Text style={styles.fieldLabel}>RECUPERO</Text>
              <View style={styles.restRow}>
                {REST_PRESETS.map((s) => (
                  <TouchableOpacity
                    key={s}
                    onPress={() => updateExercise(i, { rest_seconds: s })}
                    style={[styles.restChip, ex.rest_seconds === s && styles.restChipActive]}
                    testID={`btn-rest-${s}-${i}`}
                  >
                    <Text
                      style={[
                        styles.restChipText,
                        ex.rest_seconds === s && { color: colors.textPrimary },
                      ]}
                    >
                      {s}s
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))}
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.saveBtn, saving && { opacity: 0.6 }]}
            disabled={saving}
            onPress={handleSave}
            testID="btn-save-routine"
          >
            <Text style={styles.saveBtnText}>{saving ? "SALVATAGGIO..." : "SALVA SCHEDA"}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* Exercise picker modal */}
      <Modal visible={pickerOpen} animationType="slide" transparent>
        <SafeAreaView style={styles.pickerWrap} edges={["top", "bottom"]}>
          <View style={styles.pickerHeader}>
            <Text style={styles.pickerTitle}>SELEZIONA ESERCIZIO</Text>
            <TouchableOpacity onPress={() => setPickerOpen(false)} testID="btn-close-picker">
              <Ionicons name="close" size={26} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color={colors.textMuted} />
            <TextInput
              value={pickerSearch}
              onChangeText={setPickerSearch}
              placeholder="Cerca..."
              placeholderTextColor={colors.textMuted}
              style={styles.searchInput}
              testID="input-picker-search"
            />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersRow}>
            <TouchableOpacity
              onPress={() => setPickerFilter(null)}
              style={[styles.filterChip, pickerFilter === null && styles.filterChipActive]}
            >
              <Text style={[styles.filterText, pickerFilter === null && styles.filterTextActive]}>TUTTI</Text>
            </TouchableOpacity>
            {muscleGroups.map((g) => (
              <TouchableOpacity
                key={g.id}
                onPress={() => setPickerFilter(g.id)}
                style={[styles.filterChip, pickerFilter === g.id && styles.filterChipActive]}
              >
                <Text
                  style={[styles.filterText, pickerFilter === g.id && styles.filterTextActive]}
                >
                  {g.label.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          {loadingPicker ? (
            <ActivityIndicator color={colors.primary} size="large" style={{ marginTop: 40 }} />
          ) : (
            <FlatList
              data={filteredPicker}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{ padding: 16, paddingBottom: 30 }}
              ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.pickerItem}
                  onPress={() => addExercise(item)}
                  testID={`picker-exercise-${item.id}`}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.pickerItemName}>{item.name}</Text>
                    <Text style={styles.pickerItemGroup}>{muscleGroupLabel(item.muscle_group).toUpperCase()}</Text>
                  </View>
                  <Ionicons name="add-circle" size={26} color={colors.primary} />
                </TouchableOpacity>
              )}
            />
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scrollContent: { padding: 16, paddingBottom: 30 },
  label: { fontFamily: fonts.bodyBold, fontSize: 11, color: colors.textMuted, letterSpacing: 1.5, marginTop: 6, marginBottom: 6 },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.textPrimary,
    padding: 14,
    fontFamily: fonts.bodyMedium,
    fontSize: 16,
    borderRadius: 4,
    marginBottom: 4,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 22,
    marginBottom: 10,
  },
  sectionTitle: { fontFamily: fonts.heading, fontSize: 22, color: colors.textPrimary, letterSpacing: 2 },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    height: 40,
    borderRadius: 4,
  },
  addBtnText: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.textPrimary, letterSpacing: 1.5 },
  emptyExercises: { alignItems: "center", padding: 30, backgroundColor: colors.surface, borderRadius: 4, borderWidth: 1, borderColor: colors.border },
  emptyText: { fontFamily: fonts.body, color: colors.textMuted },
  exCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    borderRadius: 4,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  exHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 12 },
  exName: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.textPrimary },
  exGroup: { fontFamily: fonts.bodyBold, fontSize: 10, color: colors.primary, letterSpacing: 1.5, marginTop: 2 },
  iconBtn: {
    width: 36,
    height: 36,
    backgroundColor: colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
  },
  fieldsRow: { flexDirection: "row", gap: 12, marginBottom: 10 },
  field: { flex: 1 },
  fieldLabel: { fontFamily: fonts.bodyBold, fontSize: 10, color: colors.textMuted, letterSpacing: 1.5, marginBottom: 6 },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surfaceElevated,
    borderRadius: 4,
    height: 48,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stepBtn: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  stepValue: {
    flex: 1,
    textAlign: "center",
    fontFamily: fonts.heading,
    fontSize: 22,
    color: colors.textPrimary,
    letterSpacing: 1,
  },
  repsInput: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.textPrimary,
    paddingHorizontal: 14,
    height: 48,
    fontFamily: fonts.heading,
    fontSize: 22,
    textAlign: "center",
    borderRadius: 4,
    letterSpacing: 1,
  },
  restRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  restChip: {
    paddingHorizontal: 14,
    height: 38,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
  },
  restChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  restChipText: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.textSecondary, letterSpacing: 1 },
  footer: {
    padding: 16,
    paddingBottom: 12,
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  saveBtn: {
    backgroundColor: colors.primary,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
  },
  saveBtnText: { fontFamily: fonts.heading, fontSize: 22, color: colors.textPrimary, letterSpacing: 2.5 },
  pickerWrap: { flex: 1, backgroundColor: colors.bg },
  pickerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pickerTitle: { fontFamily: fonts.heading, fontSize: 22, color: colors.textPrimary, letterSpacing: 2 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    height: 50,
    gap: 10,
    margin: 16,
    marginBottom: 8,
    borderRadius: 4,
  },
  searchInput: { flex: 1, color: colors.textPrimary, fontFamily: fonts.body, fontSize: 14 },
  filtersRow: { paddingHorizontal: 16, paddingVertical: 6, gap: 8 },
  filterChip: {
    paddingHorizontal: 14,
    height: 36,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { fontFamily: fonts.bodyBold, fontSize: 11, color: colors.textMuted, letterSpacing: 1.5 },
  filterTextActive: { color: colors.textPrimary },
  pickerItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    borderRadius: 4,
  },
  pickerItemName: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.textPrimary },
  pickerItemGroup: { fontFamily: fonts.bodyBold, fontSize: 10, color: colors.primary, letterSpacing: 1.5, marginTop: 2 },
});
