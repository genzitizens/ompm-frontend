/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React, { useState } from 'react';
import { StatusBar, useColorScheme } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import BillsScreen from './src/screens/BillsScreen';
import LoginScreen from './src/screens/LoginScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import TransactionHistoryScreen from './src/screens/TransactionHistoryScreen';
import { colors } from './src/theme/colors';

const Drawer = createDrawerNavigator();

function App() {
  const isDarkMode = useColorScheme() === 'dark';
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      {isLoggedIn ? (
        <NavigationContainer>
          <Drawer.Navigator
            screenOptions={{
              headerStyle: { backgroundColor: colors.card },
              headerTintColor: colors.textPrimary,
              headerTitleStyle: { fontWeight: '600' },
              drawerStyle: { backgroundColor: colors.card },
              drawerActiveTintColor: colors.accent,
              drawerInactiveTintColor: colors.textSecondary,
              drawerLabelStyle: { fontSize: 14 },
            }}
          >
            <Drawer.Screen name="Split a bill">
              {() => <BillsScreen onLogout={() => setIsLoggedIn(false)} />}
            </Drawer.Screen>
            <Drawer.Screen name="Transaction History">
              {() => <TransactionHistoryScreen />}
            </Drawer.Screen>
            <Drawer.Screen name="Profile">
              {() => <ProfileScreen onLogout={() => setIsLoggedIn(false)} />}
            </Drawer.Screen>
          </Drawer.Navigator>
        </NavigationContainer>
      ) : (
        <LoginScreen onLoginSuccess={() => setIsLoggedIn(true)} />
      )}
    </SafeAreaProvider>
  );
}


export default App;
