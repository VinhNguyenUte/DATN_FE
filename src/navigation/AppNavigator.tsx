import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import TabNavigator from './TabNavigator';
import LoginScreen from '../screens/Auth/LoginScreen';
import RegisterScreen from '../screens/Auth/RegisterScreen';
import WalletsScreen from '../screens/Wallets/WalletsScreen';
import NotificationsScreen from '../screens/Notifications/NotificationsScreen';
import AdminListScreen from '../screens/Admin/AdminListScreen';
import AdminDetailScreen from '../screens/Admin/AdminDetailScreen';
import AdminUsersScreen from '../screens/Admin/AdminUsersScreen';
import ProposeCategoryScreen from '../screens/Categories/ProposeCategoryScreen';
import { useAuth } from '../context/AuthContext';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const { token } = useAuth();

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      {!token ? (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
        </>
      ) : (
        <>
          <Stack.Screen name="MainTabs" component={TabNavigator} />
          <Stack.Screen name="Wallets" component={WalletsScreen} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} />
          <Stack.Screen name="ProposeCategory" component={ProposeCategoryScreen} />
          <Stack.Screen name="AdminList" component={AdminListScreen} />
          <Stack.Screen name="AdminDetail" component={AdminDetailScreen} />
          <Stack.Screen name="AdminUsers" component={AdminUsersScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}
