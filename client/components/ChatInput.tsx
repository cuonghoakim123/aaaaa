import React, { useState } from "react";
import { View, StyleSheet, TextInput, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

interface ChatInputProps {
  onSend: (text: string) => void;
  onAttachment?: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function ChatInput({ onSend, onAttachment }: ChatInputProps) {
  const { theme } = useTheme();
  const [text, setText] = useState("");
  const sendScale = useSharedValue(1);

  const handleSend = async () => {
    if (!text.trim()) return;

    sendScale.value = withSpring(0.8, { damping: 15, stiffness: 400 });
    setTimeout(() => {
      sendScale.value = withSpring(1, { damping: 15, stiffness: 400 });
    }, 100);

    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSend(text.trim());
    setText("");
  };

  const sendAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: sendScale.value }],
  }));

  const canSend = text.trim().length > 0;

  return (
    <View
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
    >
      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor: theme.inputBackground,
            borderColor: theme.border,
          },
        ]}
      >
        <Pressable
          style={styles.attachButton}
          onPress={onAttachment}
          testID="button-attachment"
        >
          <Feather name="paperclip" size={20} color={theme.textSecondary} />
        </Pressable>

        <TextInput
          style={[styles.input, { color: theme.text }]}
          placeholder="Message..."
          placeholderTextColor={theme.textSecondary}
          value={text}
          onChangeText={setText}
          multiline
          maxLength={1000}
          testID="input-message"
        />

        <AnimatedPressable
          style={[
            styles.sendButton,
            sendAnimatedStyle,
            {
              backgroundColor: canSend ? theme.primary : theme.backgroundSecondary,
            },
          ]}
          onPress={handleSend}
          disabled={!canSend}
          testID="button-send"
        >
          <Feather
            name="send"
            size={18}
            color={canSend ? "#FFFFFF" : theme.textSecondary}
          />
        </AnimatedPressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  attachButton: {
    padding: Spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: 16,
    maxHeight: 100,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
});
