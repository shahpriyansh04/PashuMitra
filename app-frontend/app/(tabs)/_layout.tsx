import { icons } from "@/constants/icons";
import { images } from "@/constants/images";
import { Tabs } from "expo-router";
import React from "react";
import { Image, ImageBackground, Text, View } from "react-native";

const TabIcon = ({
  focused,
  icon,
  title,
}: {
  focused: boolean;
  icon: any;
  title: string;
}) => {
  if (focused) {
    return (
      <>
      <View className="size-full justify-center items-center mt-4 rounded-4">
        <Image source={icon} tintColor="#007E2F" className="size-7r"></Image>
      </View>
      </>
    );
  } else {
    return (
      <View className="size-full justify-center items-center mt-4 rounded-4">
        <Image source={icon} tintColor="#C8E6C9" className="size-5"></Image>
      </View>
    );
  }
};
const _layout = () => {
  return (
    <Tabs
      screenOptions={{
        tabBarShowLabel: false,
        tabBarItemStyle: {
          width: "100%",
          height: "100%",
          justifyContent: "center",
          alignItems: "center",
        },
        tabBarStyle: {
          backgroundColor: "#06401A",
          borderRadius: 50,
          marginHorizontal: 20,
          marginBottom: 36,
          height: 52,
          position: "absolute",
          overflow: "hidden",
          borderWidth: 1,
          borderColor: "#06401A",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          headerShown: false,
          tabBarIcon: ({ focused }) => {
            return <TabIcon focused={focused} icon={icons.home} title="Home" />;
          },
        }}
      />

      <Tabs.Screen
        name="animals"
        options={{
          headerShown: false,
          tabBarIcon: ({ focused }) => {
            return (
              <TabIcon focused={focused} icon={icons.search} title="Animals" />
            );
          },
        }}
      />

      <Tabs.Screen
        name="learning"
        options={{
          headerShown: false,
          tabBarIcon: ({ focused }) => {
            return (
              <TabIcon focused={focused} icon={icons.save} title="Learning" />
            );
          },
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          headerShown: false,
          tabBarIcon: ({ focused }) => {
            return (
              <TabIcon focused={focused} icon={icons.person} title="Profile" />
            );
          },
        }}
      />
    </Tabs>
  );
};

export default _layout;
