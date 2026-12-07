import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ClipboardList,
  Home,
  MoreHorizontal,
  ReceiptText,
  Store,
} from 'lucide-react-native';
import { MainTabParamList, RootStackParamList } from './types';
import { HomeScreen } from '../screens/HomeScreen';
import { ShopsScreen } from '../screens/ShopsScreen';
import { OrdersScreen } from '../screens/OrdersScreen';
import { BillsScreen } from '../screens/BillsScreen';
import { MoreScreen } from '../screens/MoreScreen';
import { ProductsScreen } from '../screens/ProductsScreen';
import { BusinessProfileScreen } from '../screens/BusinessProfileScreen';
import { ShopFormScreen } from '../screens/ShopFormScreen';
import { ShopLedgerScreen } from '../screens/ShopLedgerScreen';
import { BillFormScreen } from '../screens/BillFormScreen';
import { BillDetailScreen } from '../screens/BillDetailScreen';
import { OrderFormScreen } from '../screens/OrderFormScreen';
import { OrderDetailScreen } from '../screens/OrderDetailScreen';
import { ProfitLossScreen } from '../screens/ProfitLossScreen';
import { ProfitLossFormScreen } from '../screens/ProfitLossFormScreen';
import { ProfitLossDetailScreen } from '../screens/ProfitLossDetailScreen';
import { colors } from '../theme/theme';

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

function MainTabs() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 56 + bottomPadding,
          paddingBottom: bottomPadding,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Home size={size - 2} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Shops"
        component={ShopsScreen}
        options={{
          title: 'Shops',
          tabBarIcon: ({ color, size }) => (
            <Store size={size - 2} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Orders"
        component={OrdersScreen}
        options={{
          title: 'Orders',
          tabBarIcon: ({ color, size }) => (
            <ClipboardList size={size - 2} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Bills"
        component={BillsScreen}
        options={{
          title: 'Bills',
          tabBarIcon: ({ color, size }) => (
            <ReceiptText size={size - 2} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="More"
        component={MoreScreen}
        options={{
          title: 'More',
          tabBarIcon: ({ color, size }) => (
            <MoreHorizontal size={size - 2} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="MainTabs" component={MainTabs} />
        <Stack.Screen name="Products" component={ProductsScreen} />
        <Stack.Screen
          name="BusinessProfile"
          component={BusinessProfileScreen}
        />
        <Stack.Screen name="ShopForm" component={ShopFormScreen} />
        <Stack.Screen name="ShopLedger" component={ShopLedgerScreen} />
        <Stack.Screen name="BillForm" component={BillFormScreen} />
        <Stack.Screen name="BillDetail" component={BillDetailScreen} />
        <Stack.Screen name="OrderForm" component={OrderFormScreen} />
        <Stack.Screen name="OrderDetail" component={OrderDetailScreen} />
        <Stack.Screen name="ProfitLoss" component={ProfitLossScreen} />
        <Stack.Screen name="ProfitLossForm" component={ProfitLossFormScreen} />
        <Stack.Screen
          name="ProfitLossDetail"
          component={ProfitLossDetailScreen}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
