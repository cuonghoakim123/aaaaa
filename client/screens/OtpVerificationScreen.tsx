import React, { useState, useRef, useEffect } from "react";
import { View, StyleSheet, TextInput, Pressable, KeyboardAvoidingView, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";

import { Button } from "@/components/Button";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { AuthStackParamList } from "@/navigation/AuthStackNavigator";

type OtpVerificationScreenProps = {
  navigation: NativeStackNavigationProp<AuthStackParamList, "OtpVerification">;
  route: RouteProp<AuthStackParamList, "OtpVerification">;
};

export default function OtpVerificationScreen({
  navigation,
  route,
}: OtpVerificationScreenProps) {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { verifyOtp } = useAuth();
  const { phoneNumber } = route.params;

  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [isLoading, setIsLoading] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [error, setError] = useState("");
  const inputRefs = useRef<Array<TextInput | null>>([]);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleOtpChange = (value: string, index: number) => {
    if (value.length > 1) {
      // Handle paste
      const pastedOtp = value.slice(0, 6).split("");
      const newOtp = [...otp];
      pastedOtp.forEach((char, i) => {
        if (index + i < 6) {
          newOtp[index + i] = char;
        }
      });
      setOtp(newOtp);
      const nextIndex = Math.min(index + pastedOtp.length, 5);
      inputRefs.current[nextIndex]?.focus();
    } else {
      const newOtp = [...otp];
      newOtp[index] = value;
      setOtp(newOtp);

      if (value && index < 5) {
        inputRefs.current[index + 1]?.focus();
      }
    }
    setError("");
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const otpString = otp.join("");
    if (otpString.length !== 6) {
      setError("Please enter complete OTP code");
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setIsLoading(true);
    try {
      const success = await verifyOtp(otpString);
      if (success) {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        setError("Invalid OTP code. Please try again.");
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } catch (error) {
      setError("Verification failed. Please try again.");
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    setCountdown(60);
    setOtp(["", "", "", "", "", ""]);
    setError("");
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top + Spacing["6xl"],
            paddingBottom: insets.bottom + Spacing["3xl"],
          },
        ]}
      >
        <Animated.View entering={FadeInDown.duration(400)}>
          <ThemedText type="h3" style={styles.title}>
            Verification Code
          </ThemedText>
          <ThemedText
            type="body"
            style={[styles.subtitle, { color: theme.textSecondary }]}
          >
            Enter the 6-digit code sent to
          </ThemedText>
          <ThemedText type="body" style={styles.phoneNumber}>
            {phoneNumber}
          </ThemedText>
        </Animated.View>

        <Animated.View
          entering={FadeInUp.duration(400).delay(200)}
          style={styles.otpContainer}
        >
          {otp.map((digit, index) => (
            <TextInput
              key={index}
              ref={(ref) => (inputRefs.current[index] = ref)}
              style={[
                styles.otpInput,
                {
                  backgroundColor: theme.inputBackground,
                  borderColor: digit
                    ? theme.primary
                    : error
                      ? theme.destructive
                      : theme.border,
                  color: theme.text,
                },
              ]}
              value={digit}
              onChangeText={(value) => handleOtpChange(value, index)}
              onKeyPress={(e) => handleKeyPress(e, index)}
              keyboardType="number-pad"
              maxLength={6}
              selectTextOnFocus
              testID={`input-otp-${index}`}
            />
          ))}
        </Animated.View>

        {error ? (
          <Animated.View entering={FadeInUp.duration(200)}>
            <ThemedText
              type="small"
              style={[styles.error, { color: theme.destructive }]}
            >
              {error}
            </ThemedText>
          </Animated.View>
        ) : null}

        <Animated.View entering={FadeInUp.duration(400).delay(400)}>
          <Button
            onPress={handleVerify}
            disabled={isLoading || otp.join("").length !== 6}
            style={styles.button}
          >
            {isLoading ? "Verifying..." : "Verify"}
          </Button>

          <View style={styles.resendContainer}>
            {countdown > 0 ? (
              <ThemedText
                type="body"
                style={[styles.countdown, { color: theme.textSecondary }]}
              >
                Resend code in {countdown}s
              </ThemedText>
            ) : (
              <Pressable onPress={handleResend}>
                <ThemedText type="link">Resend Code</ThemedText>
              </Pressable>
            )}
          </View>
        </Animated.View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing["2xl"],
  },
  title: {
    marginBottom: Spacing.md,
  },
  subtitle: {
    marginBottom: Spacing.xs,
  },
  phoneNumber: {
    fontWeight: "600",
    marginBottom: Spacing["3xl"],
  },
  otpContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: Spacing.lg,
  },
  otpInput: {
    width: 48,
    height: 56,
    borderWidth: 2,
    borderRadius: BorderRadius.sm,
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
  },
  error: {
    textAlign: "center",
    marginBottom: Spacing.lg,
  },
  button: {
    marginTop: Spacing.lg,
  },
  resendContainer: {
    alignItems: "center",
    marginTop: Spacing["2xl"],
  },
  countdown: {},
});
