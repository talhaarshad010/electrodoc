import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppNavigator } from './src/navigation/AppNavigator';
import { AuthScreen } from './src/screens/AuthScreen';
import { AppStoreProvider } from './src/store/AppStoreContext';
import { AuthProvider, useAuth } from './src/store/AuthContext';

function RootGate() {
  const { token, restoring } = useAuth();

  if (restoring) {
    return null;
  }

  if (!token) {
    return <AuthScreen />;
  }

  return (
    <AppStoreProvider>
      <AppNavigator />
    </AppStoreProvider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <AuthProvider>
        <RootGate />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
