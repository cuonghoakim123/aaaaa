import React, { useState, useEffect } from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { RouteProp } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, {
  FadeIn,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { Avatar } from "@/components/Avatar";
import { EncryptedBadge } from "@/components/EncryptedBadge";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type VoiceCallScreenProps = {
  route: RouteProp<RootStackParamList, "VoiceCall">;
};

export default function VoiceCallScreen({ route }: VoiceCallScreenProps) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { theme } = useTheme();
  const { contactName, isIncoming } = route.params;

  const [callState, setCallState] = useState<"connecting" | "ringing" | "connected">(
    isIncoming ? "ringing" : "connecting"
  );
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(false);
  const [callDuration, setCallDuration] = useState(0);

  const pulseScale = useSharedValue(1);

  useEffect(() => {
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.1, { duration: 1000 }),
        withTiming(1, { duration: 1000 })
      ),
      -1,
      true
    );
  }, []);

  useEffect(() => {
    // Simulate call connection
    const connectTimer = setTimeout(() => {
      setCallState("connected");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }, 2000);

    return () => clearTimeout(connectTimer);
  }, []);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (callState === "connected") {
      timer = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [callState]);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleEndCall = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    navigation.goBack();
  };

  const handleToggleMute = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsMuted(!isMuted);
  };

  const handleToggleSpeaker = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsSpeaker(!isSpeaker);
  };

  const pulseAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  const getCallStatusText = () => {
    switch (callState) {
      case "connecting":
        return "Connecting...";
      case "ringing":
        return "Ringing...";
      case "connected":
        return formatDuration(callDuration);
    }
  };

  return (
    <LinearGradient
      colors={[theme.primary, "#0D2A3D"]}
      style={styles.container}
    >
      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top + Spacing["4xl"],
            paddingBottom: insets.bottom + Spacing["3xl"],
          },
        ]}
      >
        <Animated.View
          entering={FadeIn.duration(500)}
          style={styles.topSection}
        >
          <Animated.View style={[styles.avatarContainer, pulseAnimatedStyle]}>
            <Avatar source={null} size="xlarge" />
          </Animated.View>

          <ThemedText
            type="h3"
            style={[styles.contactName, { color: "#FFFFFF" }]}
          >
            {contactName}
          </ThemedText>

          <ThemedText
            type="body"
            style={[styles.callStatus, { color: "rgba(255,255,255,0.8)" }]}
          >
            {getCallStatusText()}
          </ThemedText>

          <View style={styles.encryptedContainer}>
            <Feather name="lock" size={14} color={theme.success} />
            <ThemedText
              type="small"
              style={[styles.encryptedText, { color: theme.success }]}
            >
              End-to-end encrypted
            </ThemedText>
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeInUp.duration(500).delay(300)}
          style={styles.controlsSection}
        >
          <View style={styles.controlsRow}>
            <Pressable
              style={[
                styles.controlButton,
                {
                  backgroundColor: isMuted
                    ? "rgba(255,255,255,0.3)"
                    : "rgba(255,255,255,0.15)",
                },
              ]}
              onPress={handleToggleMute}
              testID="button-mute"
            >
              <Feather
                name={isMuted ? "mic-off" : "mic"}
                size={24}
                color="#FFFFFF"
              />
            </Pressable>

            <Pressable
              style={[
                styles.endCallButton,
                { backgroundColor: theme.destructive },
              ]}
              onPress={handleEndCall}
              testID="button-end-call"
            >
              <Feather name="phone-off" size={28} color="#FFFFFF" />
            </Pressable>

            <Pressable
              style={[
                styles.controlButton,
                {
                  backgroundColor: isSpeaker
                    ? "rgba(255,255,255,0.3)"
                    : "rgba(255,255,255,0.15)",
                },
              ]}
              onPress={handleToggleSpeaker}
              testID="button-speaker"
            >
              <Feather
                name={isSpeaker ? "volume-2" : "volume"}
                size={24}
                color="#FFFFFF"
              />
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "space-between",
  },
  topSection: {
    alignItems: "center",
    marginTop: Spacing["5xl"],
  },
  avatarContainer: {
    marginBottom: Spacing["2xl"],
  },
  contactName: {
    marginBottom: Spacing.sm,
  },
  callStatus: {
    marginBottom: Spacing.lg,
  },
  encryptedContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  encryptedText: {
    marginLeft: Spacing.xs,
  },
  controlsSection: {
    width: "100%",
    paddingHorizontal: Spacing["3xl"],
  },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing["3xl"],
  },
  controlButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  endCallButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
  },
});
