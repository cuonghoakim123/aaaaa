import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import ContactsScreen from "@/screens/ContactsScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type ContactsStackParamList = {
  ContactsList: undefined;
};

const Stack = createNativeStackNavigator<ContactsStackParamList>();

export default function ContactsStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="ContactsList"
        component={ContactsScreen}
        options={{
          headerTitle: "Contacts",
        }}
      />
    </Stack.Navigator>
  );
}
