import { useEffect, useRef, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Vibration,
  BackHandler,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { api, Routine, CompletedExercise, CompletedSet } from "../../src/api";
import { colors, fonts, muscleGroupLabel } from "../../src/theme";
import { showChoice } from "../../src/dialog";

const fmtTime = (totalSeconds: number) => {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
};

export default function WorkoutSession() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [routine, setRoutine] = useState<Routine | null>(null);
  const [exercises, setExercises] = useState<CompletedExercise[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0); // workout total time
  const [restRemaining, setRestRemaining] = useState(0);
  const [restTotal, setRestTotal] = useState(0);
  const [restActive, setRestActive] = useState(false);
  const [saving, setSaving] = useState(false);
  const startTimeRef = useRef<number>(Date.now());
  const restEndRef = useRef<number | null>(null);
  const progressAnim = useRef(new Animated.Value(0)).current;

  // Load routine
  useEffect(() => {
    if (!id) return;
    api
      .getRoutine(id)
      .then((r) => {
        setRoutine(r);
        setExercises(
          r.exercises.map((e) => ({
            exercise_id: e.exercise_id,
            exercise_name: e.exercise_name,
            muscle_group: e.muscle_group,
            sets: Array.from({ length: e.target_sets }, () => ({
              weight: 0,
              reps: 0,
              completed: false,
            })),
            notes: "",
          }))
        );
      })
      .catch((e) => {
        Alert.alert("Errore", e.message);
        router.back();
      });
  }, [id, router]);

  // Workout elapsed timer
  useEffect(() => {
    const t = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  // Rest timer countdown
  useEffect(() => {
    if (!restActive) return;
    const t = setInterval(() => {
      if (restEndRef.current == null) return;
      const remaining = Math.max(0, Math.ceil((restEndRef.current - Date.now()) / 1000));
      setRestRemaining(remaining);
      if (remaining <= 0) {
        clearInterval(t);
        finishRest();
      }
    }, 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restActive]);

  const startRest = (seconds: number) => {
    setRestTotal(seconds);
    setRestRemaining(seconds);
    restEndRef.current = Date.now() + seconds * 1000;
    setRestActive(true);
    progressAnim.setValue(0);
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: seconds * 1000,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start();
  };

  const finishRest = () => {
    setRestActive(false);
    restEndRef.current = null;
    Vibration.vibrate([0, 300, 150, 300, 150, 500]);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  };

  const cancelRest = () => {
    setRestActive(false);
    restEndRef.current = null;
    progressAnim.stopAnimation();
  };

  const addSecondsToRest = (delta: number) => {
    if (!restActive || restEndRef.current == null) return;
    restEndRef.current = restEndRef.current + delta * 1000;
    const newRemaining = Math.max(0, Math.ceil((restEndRef.current - Date.now()) / 1000));
    const newTotal = Math.max(restTotal + delta, newRemaining);
    setRestTotal(newTotal);
    setRestRemaining(newRemaining);
  };

  // Block hardware back during workout
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      handleQuit();
      return true;
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateSet = useCallback((exIndex: number, setIndex: number, patch: Partial<CompletedSet>) => {
    setExercises((prev) => {
      const next = [...prev];
      const ex = { ...next[exIndex] };
      ex.sets = ex.sets.map((s, i) => (i === setIndex ? { ...s, ...patch } : s));
      next[exIndex] = ex;
      return next;
    });
  }, []);

  const toggleSetComplete = (exIndex: number, setIndex: number) => {
    const set = exercises[exIndex].sets[setIndex];
    const newCompleted = !set.completed;
    updateSet(exIndex, setIndex, { completed: newCompleted });
    if (newCompleted && routine) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      const restSec = routine.exercises[exIndex]?.rest_seconds ?? 90;
      if (restSec > 0) startRest(restSec);
    }
  };

  const addSet = (exIndex: number) => {
    setExercises((prev) => {
      const next = [...prev];
      const ex = { ...next[exIndex] };
      const last = ex.sets[ex.sets.length - 1];
      ex.sets = [
        ...ex.sets,
        { weight: last?.weight || 0, reps: last?.reps || 0, completed: false },
      ];
      next[exIndex] = ex;
      return next;
    });
  };

  const removeSet = (exIndex: number, setIndex: number) => {
    setExercises((prev) => {
      const next = [...prev];
      const ex = { ...next[exIndex] };
      ex.sets = ex.sets.filter((_, i) => i !== setIndex);
      next[exIndex] = ex;
      return next;
    });
  };

  const updateNotes = (exIndex: number, notes: string) => {
    setExercises((prev) => prev.map((e, i) => (i === exIndex ? { ...e, notes } : e)));
  };

  const handleQuit = () => {
    showChoice({
      title: "Termina allenamento?",
      message: "Cosa vuoi fare?",
      options: [
        { label: "Continua", style: "cancel" },
        { label: "Annulla allenamento", style: "destructive", onPress: () => router.back() },
        { label: "Salva e termina", onPress: handleFinish },
      ],
    });
  };

  const handleFinish = async () => {
    if (!routine) return;
    setSaving(true);
    try {
      // Filter to keep only exercises with at least 1 completed set OR notes
      const filtered = exercises
        .map((e) => ({
          ...e,
          sets: e.sets.filter((s) => s.completed),
        }))
        .filter((e) => e.sets.length > 0 || (e.notes && e.notes.trim().length > 0));

      await api.createWorkout({
        routine_id: routine.id,
        routine_name: routine.name,
        exercises: filtered.length > 0 ? filtered : exercises.map((e) => ({ ...e, sets: [] })),
        duration_seconds: elapsed,
        started_at: new Date(startTimeRef.current).toISOString(),
      });
      router.replace("/(tabs)/history" as any);
    } catch (e: any) {
      Alert.alert("Errore", e.message);
    } finally {
      setSaving(false);
    }
  };

  if (!routine) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator color={colors.primary} size="large" style={{ marginTop: 60 }} />
      </SafeAreaView>
    );
  }

  const completedSets = exercises.reduce(
    (acc, e) => acc + e.sets.filter((s) => s.completed).length,
    0
  );
  const totalSetsCount = exercises.reduce((acc, e) => acc + e.sets.length, 0);
  const progressPct = totalSetsCount > 0 ? (completedSets / totalSetsCount) * 100 : 0;

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleQuit} style={styles.headerBtn} testID="btn-quit-workout">
          <Ionicons name="close" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerLabel}>ALLENAMENTO</Text>
          <Text style={styles.headerTitle} numberOfLines={1}>{routine.name}</Text>
        </View>
        <View style={styles.timerBox}>
          <Ionicons name="time" size={14} color={colors.primary} />
          <Text style={styles.timerText}>{fmtTime(elapsed)}</Text>
        </View>
      </View>

      {/* Progress bar */}
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
      </View>
      <Text style={styles.progressLabel}>
        {completedSets} / {totalSetsCount} SERIE COMPLETATE
      </Text>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {exercises.map((ex, exIndex) => {
            const target = routine.exercises[exIndex];
            const isActive = activeIndex === exIndex;
            return (
              <View key={`${ex.exercise_id}-${exIndex}`} style={[styles.exCard, isActive && styles.exCardActive]}>
                <TouchableOpacity onPress={() => setActiveIndex(exIndex)} style={styles.exHeader} testID={`ex-header-${exIndex}`}>
                  <View style={[styles.exNumber, isActive && { backgroundColor: colors.primary }]}>
                    <Text style={styles.exNumberText}>{exIndex + 1}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.exName}>{ex.exercise_name}</Text>
                    <Text style={styles.exMeta}>
                      {muscleGroupLabel(ex.muscle_group).toUpperCase()}  {target?.target_reps} REPS  {target?.rest_seconds}s
                    </Text>
                  </View>
                  <Ionicons
                    name={isActive ? "chevron-up" : "chevron-down"}
                    size={20}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>

                {isActive && (
                  <View style={styles.exBody}>
                    {/* Set headers */}
                    <View style={styles.setHeaderRow}>
                      <Text style={[styles.setHeaderText, { width: 38 }]}>SERIE</Text>
                      <Text style={[styles.setHeaderText, { flex: 1 }]}>PESO (KG)</Text>
                      <Text style={[styles.setHeaderText, { flex: 1 }]}>REPS</Text>
                      <View style={{ width: 88 }} />
                    </View>

                    {ex.sets.map((s, setIdx) => (
                      <View
                        key={setIdx}
                        style={[styles.setRow, s.completed && styles.setRowDone]}
                        testID={`set-row-${exIndex}-${setIdx}`}
                      >
                        <Text style={styles.setNum}>{setIdx + 1}</Text>
                        <TextInput
                          value={s.weight ? String(s.weight) : ""}
                          onChangeText={(t) =>
                            updateSet(exIndex, setIdx, { weight: parseFloat(t.replace(",", ".")) || 0 })
                          }
                          placeholder="0"
                          placeholderTextColor={colors.textMuted}
                          keyboardType="decimal-pad"
                          style={styles.setInput}
                          testID={`input-weight-${exIndex}-${setIdx}`}
                        />
                        <TextInput
                          value={s.reps ? String(s.reps) : ""}
                          onChangeText={(t) =>
                            updateSet(exIndex, setIdx, { reps: parseInt(t) || 0 })
                          }
                          placeholder="0"
                          placeholderTextColor={colors.textMuted}
                          keyboardType="number-pad"
                          style={styles.setInput}
                          testID={`input-reps-${exIndex}-${setIdx}`}
                        />
                        <TouchableOpacity
                          style={[styles.checkBtn, s.completed && styles.checkBtnDone]}
                          onPress={() => toggleSetComplete(exIndex, setIdx)}
                          testID={`btn-complete-set-${exIndex}-${setIdx}`}
                        >
                          <Ionicons
                            name={s.completed ? "checkmark" : "checkmark-outline"}
                            size={20}
                            color={s.completed ? colors.textPrimary : colors.textMuted}
                          />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.removeSetBtn}
                          onPress={() => removeSet(exIndex, setIdx)}
                          testID={`btn-remove-set-${exIndex}-${setIdx}`}
                        >
                          <Ionicons name="close" size={16} color={colors.textMuted} />
                        </TouchableOpacity>
                      </View>
                    ))}

                    <TouchableOpacity
                      style={styles.addSetBtn}
                      onPress={() => addSet(exIndex)}
                      testID={`btn-add-set-${exIndex}`}
                    >
                      <Ionicons name="add" size={18} color={colors.textPrimary} />
                      <Text style={styles.addSetBtnText}>AGGIUNGI SERIE</Text>
                    </TouchableOpacity>

                    {/* Notes */}
                    <Text style={styles.notesLabel}>NOTE</Text>
                    <TextInput
                      value={ex.notes || ""}
                      onChangeText={(t) => updateNotes(exIndex, t)}
                      placeholder="Aggiungi note (es. sensazioni, tecnica, ecc.)"
                      placeholderTextColor={colors.textMuted}
                      style={styles.notesInput}
                      multiline
                      testID={`input-notes-${exIndex}`}
                    />
                  </View>
                )}
              </View>
            );
          })}

          <TouchableOpacity
            style={[styles.finishBtn, saving && { opacity: 0.6 }]}
            onPress={handleFinish}
            disabled={saving}
            testID="btn-finish-workout"
          >
            <Ionicons name="flag" size={22} color={colors.textPrimary} />
            <Text style={styles.finishBtnText}>{saving ? "SALVATAGGIO..." : "TERMINA E SALVA"}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Rest timer overlay */}
      {restActive && (
        <View style={styles.restOverlay} pointerEvents="box-none">
          <View style={styles.restCard}>
            <Text style={styles.restLabel}>RECUPERO</Text>
            <Text style={styles.restTime} testID="rest-timer-text">{fmtTime(restRemaining)}</Text>
            <View style={styles.restProgressBg}>
              <Animated.View
                style={[
                  styles.restProgressFill,
                  {
                    width: progressAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ["100%", "0%"],
                    }),
                  },
                ]}
              />
            </View>
            <View style={styles.restActions}>
              <TouchableOpacity
                style={styles.restActionBtn}
                onPress={() => addSecondsToRest(-15)}
                testID="btn-rest-minus-15"
              >
                <Text style={styles.restActionText}>-15s</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.restActionBtn, styles.restSkipBtn]}
                onPress={cancelRest}
                testID="btn-rest-skip"
              >
                <Ionicons name="play-skip-forward" size={18} color={colors.textPrimary} />
                <Text style={[styles.restActionText, { color: colors.textPrimary, marginLeft: 6 }]}>
                  SALTA
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.restActionBtn}
                onPress={() => addSecondsToRest(15)}
                testID="btn-rest-plus-15"
              >
                <Text style={styles.restActionText}>+15s</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerBtn: {
    width: 40,
    height: 40,
    backgroundColor: colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
  },
  headerLabel: { fontFamily: fonts.bodyBold, fontSize: 10, color: colors.textMuted, letterSpacing: 1.5 },
  headerTitle: { fontFamily: fonts.heading, fontSize: 22, color: colors.textPrimary, letterSpacing: 1.5 },
  timerBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  timerText: { fontFamily: fonts.heading, fontSize: 18, color: colors.textPrimary, letterSpacing: 1 },
  progressBar: { height: 4, backgroundColor: colors.surface, marginHorizontal: 16, marginTop: 12 },
  progressFill: { height: 4, backgroundColor: colors.primary },
  progressLabel: {
    fontFamily: fonts.bodyBold,
    fontSize: 10,
    color: colors.textMuted,
    letterSpacing: 1.5,
    paddingHorizontal: 16,
    marginTop: 6,
  },
  scroll: { padding: 16, paddingBottom: 40 },
  exCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 4,
    marginBottom: 12,
  },
  exCardActive: { borderColor: colors.primary, borderLeftWidth: 4 },
  exHeader: { flexDirection: "row", alignItems: "center", padding: 14, gap: 12 },
  exNumber: {
    width: 36,
    height: 36,
    backgroundColor: colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
  },
  exNumberText: { fontFamily: fonts.heading, fontSize: 18, color: colors.textPrimary, letterSpacing: 1 },
  exName: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.textPrimary },
  exMeta: { fontFamily: fonts.bodyBold, fontSize: 10, color: colors.textMuted, letterSpacing: 1.2, marginTop: 2 },
  exBody: { padding: 14, paddingTop: 0 },
  setHeaderRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  setHeaderText: { fontFamily: fonts.bodyBold, fontSize: 9, color: colors.textMuted, letterSpacing: 1.5 },
  setRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 6,
  },
  setRowDone: { opacity: 0.7 },
  setNum: {
    width: 38,
    fontFamily: fonts.heading,
    fontSize: 22,
    color: colors.textPrimary,
    letterSpacing: 1,
  },
  setInput: {
    flex: 1,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.textPrimary,
    height: 50,
    textAlign: "center",
    fontFamily: fonts.heading,
    fontSize: 22,
    borderRadius: 4,
    letterSpacing: 1,
  },
  checkBtn: {
    width: 50,
    height: 50,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 4,
  },
  checkBtnDone: { backgroundColor: colors.success, borderColor: colors.success },
  removeSetBtn: {
    width: 30,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
  },
  addSetBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    height: 50,
    borderRadius: 4,
    marginTop: 8,
  },
  addSetBtnText: { fontFamily: fonts.heading, fontSize: 16, color: colors.textPrimary, letterSpacing: 2 },
  notesLabel: { fontFamily: fonts.bodyBold, fontSize: 10, color: colors.textMuted, letterSpacing: 1.5, marginTop: 14, marginBottom: 6 },
  notesInput: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.textPrimary,
    padding: 12,
    fontFamily: fonts.body,
    fontSize: 14,
    minHeight: 70,
    textAlignVertical: "top",
    borderRadius: 4,
  },
  finishBtn: {
    backgroundColor: colors.primary,
    height: 64,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: 4,
    marginTop: 10,
  },
  finishBtnText: { fontFamily: fonts.heading, fontSize: 22, color: colors.textPrimary, letterSpacing: 2.5 },
  restOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
  },
  restCard: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 2,
    borderColor: colors.accent,
    padding: 18,
    borderRadius: 6,
    shadowColor: colors.accent,
    shadowOpacity: 0.4,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 12,
  },
  restLabel: {
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    color: colors.accent,
    letterSpacing: 2,
    textAlign: "center",
  },
  restTime: {
    fontFamily: fonts.heading,
    fontSize: 72,
    color: colors.textPrimary,
    textAlign: "center",
    letterSpacing: 2,
    marginVertical: 4,
  },
  restProgressBg: {
    height: 6,
    backgroundColor: colors.surface,
    borderRadius: 3,
    overflow: "hidden",
    marginVertical: 10,
  },
  restProgressFill: { height: 6, backgroundColor: colors.accent },
  restActions: { flexDirection: "row", gap: 10, marginTop: 6 },
  restActionBtn: {
    flex: 1,
    height: 50,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    borderRadius: 4,
  },
  restSkipBtn: { backgroundColor: colors.accent, borderColor: colors.accent },
  restActionText: { fontFamily: fonts.heading, fontSize: 16, color: colors.textSecondary, letterSpacing: 1.5 },
});
