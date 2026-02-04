import React, { useState } from "react";
import { View, StyleSheet, Image, TextInput, Pressable, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import * as Haptics from "expo-haptics";
import Animated, {
  FadeInDown,
  FadeInUp,
} from "react-native-reanimated";

import { Button } from "@/components/Button";
import { ThemedText } from "@/components/ThemedText";
import { EncryptedBadge } from "@/components/EncryptedBadge";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { AuthStackParamList } from "@/navigation/AuthStackNavigator";

type LoginScreenProps = {
  navigation: NativeStackNavigationProp<AuthStackParamList, "Login">;
};

export default function LoginScreen({ navigation }: LoginScreenProps) {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { login } = useAuth();
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [countryCode] = useState("+84");

  const handleSendOtp = async () => {
    if (!phoneNumber.trim() || phoneNumber.length < 9) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setIsLoading(true);
    try {
      const fullPhone = countryCode + phoneNumber.replace(/^0/, "");
      await login(fullPhone);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.navigate("OtpVerification", { phoneNumber: fullPhone });
    } catch (error) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + Spacing["4xl"],
            paddingBottom: insets.bottom + Spacing["3xl"],
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          entering={FadeInDown.duration(600).delay(100)}
          style={styles.logoContainer}
        >
          <Image
            source={require("../../assets/images/icon.png")}
            style={styles.logo}
            resizeMode="contain"
          />
          <ThemedText type="h2" style={styles.appName}>
            SecureChat
          </ThemedText>
          <View style={styles.badgeContainer}>
            <EncryptedBadge size="medium" showText animate />
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeInUp.duration(600).delay(300)}
          style={styles.formContainer}
        >
          <ThemedText type="h4" style={styles.title}>
            Login with Phone
          </ThemedText>
          <ThemedText
            type="body"
            style={[styles.subtitle, { color: theme.textSecondary }]}
          >
            Enter your phone number to receive a verification code
          </ThemedText>

          <View style={styles.phoneInputContainer}>
            <View
              style={[
                styles.countryCodeContainer,
                {
                  backgroundColor: theme.inputBackground,
                  borderColor: theme.border,
                },
              ]}
            >
              <ThemedText type="body" style={styles.countryCode}>
                {countryCode}
              </ThemedText>
            </View>
            <TextInput
              style={[
                styles.phoneInput,
                {
                  backgroundColor: theme.inputBackground,
                  borderColor: theme.border,
                  color: theme.text,
                },
              ]}
              placeholder="Phone number"
              placeholderTextColor={theme.textSecondary}
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              keyboardType="phone-pad"
              maxLength={12}
              testID="input-phone"
            />
          </View>

          <Button
            onPress={handleSendOtp}
            disabled={isLoading || phoneNumber.length < 9}
            style={styles.button}
          >
            {isLoading ? "Sending..." : "Send OTP"}
          </Button>
        </Animated.View>

        <Animated.View
          entering={FadeInUp.duration(600).delay(500)}
          style={styles.footer}
        >
          <ThemedText
            type="small"
            style={[styles.footerText, { color: theme.textSecondary }]}
          >
            By continuing, you agree to our
          </ThemedText>
          <Pressable>
            <ThemedText type="link" style={styles.link}>
              Privacy Policy
            </ThemedText>
          </Pressable>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing["2xl"],
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: Spacing["4xl"],
  },
  logo: {
    width: 100,
    height: 100,
    marginBottom: Spacing.lg,
  },
  appName: {
    marginBottom: Spacing.md,
  },
  badgeContainer: {
    marginTop: Spacing.sm,
  },
  formContainer: {
    flex: 1,
  },
  title: {
    marginBottom: Spacing.sm,
  },
  subtitle: {
    marginBottom: Spacing["2xl"],
  },
  phoneInputContainer: {
    flexDirection: "row",
    marginBottom: Spacing["2xl"],
  },
  countryCodeContainer: {
    height: Spacing.inputHeight,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.sm,
  },
  countryCode: {
    fontWeight: "600",
  },
  phoneInput: {
    flex: 1,
    height: Spacing.inputHeight,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    fontSize: 16,
  },
  button: {
    marginTop: Spacing.md,
  },
  footer: {
    alignItems: "center",
    marginTop: Spacing["3xl"],
  },
  footerText: {
    marginBottom: Spacing.xs,
  },
  link: {},
});
