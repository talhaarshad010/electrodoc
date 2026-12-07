import React from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppNavigator } from './src/navigation/AppNavigator';
import { AuthScreen } from './src/screens/AuthScreen';
import { AppStoreProvider } from './src/store/AppStoreContext';
import { AuthProvider, useAuth } from './src/store/AuthContext';
import { colors } from './src/theme/theme';

function RootGate() {
  const { token, restoring } = useAuth();

  if (restoring) {
    return <View style={styles.root} />;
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
    <SafeAreaProvider style={styles.root}>
      <StatusBar barStyle="dark-content" />
      <AuthProvider>
        <RootGate />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
