import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { createBottomTabNavigator, BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';

import { ClientDashboardScreen } from '../screens/client/ClientDashboardScreen';
import { BookingScreen } from '../screens/client/BookingScreen';
import { EventSayaScreen } from '../screens/client/EventSayaScreen';
import { DetailEventClientScreen } from '../screens/client/DetailEventClientScreen';
import { InvoiceScreen } from '../screens/client/InvoiceScreen';
import { ProfileClientScreen } from '../screens/client/ProfileClientScreen';
import { LayananScreen } from '../screens/client/LayananScreen';
import { NotifikasiClientScreen } from '../screens/client/NotifikasiClientScreen';
import { EditProfileScreen } from '../screens/client/EditProfileScreen';
import { ChangePasswordClientScreen } from '../screens/client/ChangePasswordClientScreen';
import { SettingsClientScreen } from '../screens/client/SettingsClientScreen';
import { HelpClientScreen } from '../screens/client/HelpClientScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();
const BookingStack = createNativeStackNavigator();
const EventStack = createNativeStackNavigator();
const ProfileStack = createNativeStackNavigator();

// Beranda Stack to handle Client Dashboard and Notifications
const BerandaStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="BerandaHome" component={ClientDashboardScreen} />
    <Stack.Screen name="Notifikasi" component={NotifikasiClientScreen} />
    <Stack.Screen name="Layanan" component={LayananScreen} />
  </Stack.Navigator>
);

const BookingStackNavigator = () => (
  <BookingStack.Navigator screenOptions={{ headerShown: false }}>
    <BookingStack.Screen name="BookingHome" component={BookingScreen} />
    <BookingStack.Screen name="Layanan" component={LayananScreen} />
  </BookingStack.Navigator>
);

const EventStackNavigator = () => (
  <EventStack.Navigator screenOptions={{ headerShown: false }}>
    <EventStack.Screen name="EventSayaList" component={EventSayaScreen} />
    <EventStack.Screen name="DetailEventClient" component={DetailEventClientScreen} />
  </EventStack.Navigator>
);

const ProfileStackNavigator = () => (
  <ProfileStack.Navigator screenOptions={{ headerShown: false }}>
    <ProfileStack.Screen name="ProfileMain" component={ProfileClientScreen} />
    <ProfileStack.Screen name="EditProfile" component={EditProfileScreen} />
    <ProfileStack.Screen name="ChangePassword" component={ChangePasswordClientScreen} />
    <ProfileStack.Screen name="Settings" component={SettingsClientScreen} />
    <ProfileStack.Screen name="Help" component={HelpClientScreen} />
  </ProfileStack.Navigator>
);

const CustomTabBar = ({ state, descriptors, navigation }: BottomTabBarProps) => {
  const insets = useSafeAreaInsets();
  const focusedRoute = state.routes[state.index];
  const { options: focusedOptions } = descriptors[focusedRoute.key];
  if (focusedOptions.tabBarStyle && (focusedOptions.tabBarStyle as any).display === 'none') {
    return null;
  }

  // Fallback to guarantee hiding TabBar on specific nested screens
  const getNestedRouteName = (routeState: any): string => {
    if (!routeState || !routeState.routes || typeof routeState.index !== 'number') return '';
    const activeRoute = routeState.routes[routeState.index];
    if (activeRoute.state) return getNestedRouteName(activeRoute.state);
    return activeRoute.name;
  };

  let activeRouteName = focusedRoute.name;
  if (focusedRoute.state) {
    activeRouteName = getNestedRouteName(focusedRoute.state) || focusedRoute.name;
  } else if (focusedRoute.params && (focusedRoute.params as any).screen) {
    activeRouteName = (focusedRoute.params as any).screen;
  }

  const hideOnScreens = [
    'DetailEventClient',
    'Layanan',
    'Notifikasi',
    'EditProfile',
    'ChangePassword',
    'Settings',
    'Help',
  ];
  if (hideOnScreens.includes(activeRouteName)) {
    return null;
  }

  return (
    <View
      style={[
        styles.tabBarWrapper,
        {
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      <View style={styles.tabBarInner}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const label = options.title !== undefined ? options.title : route.name;
          const isFocused = state.index === index;

          const onPress = () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          const icons: { [key: string]: keyof typeof Ionicons.glyphMap } = {
            Beranda: isFocused ? 'home' : 'home-outline',
            Booking: isFocused ? 'add-circle' : 'add-circle-outline',
            EventSaya: isFocused ? 'calendar' : 'calendar-outline',
            Invoice: isFocused ? 'receipt' : 'receipt-outline',
            Profil: isFocused ? 'person' : 'person-outline',
          };
          const iconName = icons[route.name] ?? 'ellipse-outline';

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              testID={options.tabBarButtonTestID}
              onPress={onPress}
              activeOpacity={0.8}
              style={styles.tabItem}
            >
              {/* Active top bar accent */}
              <View
                style={[
                  styles.topActiveBar,
                  { backgroundColor: isFocused ? '#F97316' : 'transparent' },
                ]}
              />

              <View
                style={[
                  styles.iconPill,
                  isFocused && styles.iconPillActive,
                ]}
              >
                <Ionicons
                  name={iconName}
                  size={21}
                  color={isFocused ? '#F97316' : '#64748B'}
                />
              </View>
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: isFocused ? '#F97316' : '#64748B',
                    fontWeight: isFocused ? '800' : '600',
                  },
                ]}
                numberOfLines={1}
              >
                {label as string}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

export const ClientNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <CustomTabBar {...props} />}
    >
      <Tab.Screen name="Beranda" component={BerandaStack} />
      <Tab.Screen
        name="Booking"
        component={BookingStackNavigator}
        options={({ route }) => {
          const routeName = getFocusedRouteNameFromRoute(route) ?? 'BookingHome';
          return {
            tabBarStyle: routeName !== 'BookingHome' ? { display: 'none' } : undefined,
          };
        }}
      />
      <Tab.Screen
        name="EventSaya"
        component={EventStackNavigator}
        options={({ route }) => {
          const routeName = getFocusedRouteNameFromRoute(route) ?? 'EventSayaList';
          return {
            title: 'Event Saya',
            tabBarStyle: routeName !== 'EventSayaList' ? { display: 'none' } : undefined,
          };
        }}
      />
      <Tab.Screen name="Invoice" component={InvoiceScreen} />
      <Tab.Screen
        name="Profil"
        component={ProfileStackNavigator}
        options={({ route }) => {
          const routeName = getFocusedRouteNameFromRoute(route) ?? 'ProfileMain';
          return {
            tabBarStyle: routeName !== 'ProfileMain' ? { display: 'none' } : undefined,
          };
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  tabBarWrapper: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 2,
    elevation: 16,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
  },
  tabBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    height: 60,
    paddingHorizontal: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    position: 'relative',
  },
  topActiveBar: {
    position: 'absolute',
    top: -2,
    width: 28,
    height: 3,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
  },
  iconPill: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPillActive: {
    backgroundColor: '#FFF7ED',
  },
  tabLabel: {
    fontSize: 10.5,
    marginTop: 2,
    letterSpacing: -0.1,
  },
});
