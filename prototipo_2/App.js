// App.js

import React, { useState, useEffect } from 'react';
import { Text, ActivityIndicator, View, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

// --- Importaciones de Firebase ---
import { auth } from './services/firebaseService';
import { onAuthStateChanged } from 'firebase/auth';

// --- Importaciones de Pantallas ---
import NotificationsScreen from './screens/NotificationsScreen';
import TrackerScreen from './screens/TrackerScreen';
import LoginScreen from './screens/LoginScreen';
import RegisterScreen from './screens/RegisterScreen';
import CompleteProfileScreen from './screens/ProfileScreen'; // ← NUEVO
import ProfileScreenWrapper from './screens/ProfileScreenWrapper';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// ----------------------------------------------------------------
// 1. TU NAVEGADOR DE TABS (AppStack)
// ----------------------------------------------------------------
// App.js (Reemplazar la función AppStack)

function AppStack() {
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: '#3498db',
        tabBarInactiveTintColor: '#7f8c8d',
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopWidth: 1,
          borderTopColor: '#e0e0e0',
          paddingTop: 5,
          paddingBottom: insets.bottom,
          height: 60 + insets.bottom,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        headerStyle: { backgroundColor: '#3498db' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: 'bold' },
      }}>
      
      <Tab.Screen
        name="Seguimiento"
        component={TrackerScreen}
        options={{
          tabBarIcon: ({ size }) => (<Text style={{ fontSize: size }}>📊</Text>),
          title: '📊 Medicamento',
        }}
      />
      <Tab.Screen
        name="Notificaciones"
        component={NotificationsScreen}
        options={{
          tabBarIcon: ({ size }) => (<Text style={{ fontSize: size }}>🔔</Text>),
          title: '🔔 Diario',
        }}
      />
      <Tab.Screen
        name="Perfil"
        component={ProfileScreenWrapper}
        options={{
          tabBarIcon: ({ size }) => (<Text style={{ fontSize: size }}>👤</Text>),
          title: '👤 Perfil',
        }}
      />
    </Tab.Navigator>
  );
}

// ----------------------------------------------------------------
// 2. STACK DE AUTENTICACIÓN (AuthStack)
// ----------------------------------------------------------------
function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
    </Stack.Navigator>
  );
}

// ----------------------------------------------------------------
// 3. COMPONENTE APP PRINCIPAL (Con verificación de perfil)
// ----------------------------------------------------------------
export default function App() {
  const [user, setUser] = useState(null);
  const [showProfileForm, setShowProfileForm] = useState(false); // ← CAMBIO: Control manual
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    
    return () => unsubscribe();
  }, []);
  const handleShowProfileForm = () => {
    setShowProfileForm(true);
  };
  const handleProfileComplete = () => {
    setShowProfileForm(false);
    console.log("✅ Perfil completado, mostrando app principal");
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3498db" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {!user ? (
            // Usuario NO autenticado -> Mostrar Login/Register
            <>
              <Stack.Screen name="Login" component={LoginScreen} />
              <Stack.Screen name="Register">
                {(props) => (
                  <RegisterScreen 
                    {...props}
                    onRegisterSuccess={handleShowProfileForm}
                  />
                )}
              </Stack.Screen>
            </>
          ) : showProfileForm ? (
            // Usuario recién registrado -> Completar perfil
            <Stack.Screen name="CompleteProfile">
              {(props) => (
                <CompleteProfileScreen 
                  {...props}
                  onProfileComplete={handleProfileComplete}
                />
              )}
            </Stack.Screen>
          ) : (
            // Usuario autenticado -> App principal
            <Stack.Screen name="Main" component={AppStack} />
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  }
});