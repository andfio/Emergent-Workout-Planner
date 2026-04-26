import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { BebasNeue_400Regular } from "@expo-google-fonts/bebas-neue";
import { Manrope_400Regular, Manrope_500Medium, Manrope_700Bold, Manrope_800ExtraBold } from "@expo-google-fonts/manrope";
import { View, ActivityIndicator } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    BebasNeue_400Regular,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: "#050505", justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator color="#FF3B30" size="large" />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: "#050505" }}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#050505" },
          headerTintColor: "#FFFFFF",
          headerTitleStyle: { fontFamily: "BebasNeue_400Regular", fontSize: 24, letterSpacing: 2 },
          contentStyle: { backgroundColor: "#050505" },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="routine/new" options={{ title: "NUOVA SCHEDA", presentation: "card" }} />
        <Stack.Screen name="routine/[id]" options={{ title: "MODIFICA SCHEDA" }} />
        <Stack.Screen name="workout/[id]" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="workout-detail/[id]" options={{ title: "DETTAGLIO ALLENAMENTO" }} />
      </Stack>
    </GestureHandlerRootView>
  );
}
