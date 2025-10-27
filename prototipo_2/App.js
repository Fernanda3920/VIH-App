// App.js
import React, { useState, useEffect } from 'react';
import { Text, ActivityIndicator, View, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

// --- Firebase ---
import { auth, getUserProfile } from './services/firebaseService';
import { onAuthStateChanged } from 'firebase/auth';

// --- Screens ---
import NotificationsScreen from './screens/NotificationsScreen';
import TrackerScreen from './screens/TrackerScreen';
import LoginScreen from './screens/LoginScreen';
import RegisterScreen from './screens/RegisterScreen';
import CompleteProfileScreen from './screens/ProfileScreen';
import ProfileScreenWrapper from './screens/ProfileScreenWrapper';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// -----------------------
// AppStack con control de rol
// -----------------------
function AppStack({ user }) {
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
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        headerStyle: { backgroundColor: '#3498db' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: 'bold' },
      }}
    >
      {/* Tab de Medicamentos: siempre visible */}
      <Tab.Screen
        name="Seguimiento"
        component={TrackerScreen}
        options={{
          tabBarIcon: ({ size }) => <Text style={{ fontSize: size }}>📊</Text>,
          title: '📊 Medicamento',
        }}
      />

      {/* Tab de Notificaciones: SOLO usuarios que NO sean tipo B */}
      {user.tipoUsuario?.trim().toLowerCase() !== 'usuario b' && (
        <Tab.Screen
          name="Notificaciones"
          component={NotificationsScreen}
          options={{
            tabBarIcon: ({ size }) => <Text style={{ fontSize: size }}>🔔</Text>,
            title: '🔔 Diario',
          }}
        />
      )}

      {/* Tab de Perfil: siempre visible */}
      <Tab.Screen
        name="Perfil"
        component={ProfileScreenWrapper}
        options={{
          tabBarIcon: ({ size }) => <Text style={{ fontSize: size }}>👤</Text>,
          title: '👤 Perfil',
        }}
      />
    </Tab.Navigator>
  );
}

// -----------------------
// AuthStack
// -----------------------
function AuthStack({ onRegisterSuccess }) {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register">
        {(props) => <RegisterScreen {...props} onRegisterSuccess={onRegisterSuccess} />}
      </Stack.Screen>
    </Stack.Navigator>
  );
}

// -----------------------
// Componente principal App
// -----------------------
export default function App() {
  const [user, setUser] = useState(null);
  const [showProfileForm, setShowProfileForm] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        // Traer perfil completo
        const profile = await getUserProfile(currentUser.uid);
        const tipo = profile?.tipoUsuario?.trim().toLowerCase() || '';
        setUser({ ...currentUser, tipoUsuario: tipo });
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleShowProfileForm = () => setShowProfileForm(true);
  const handleProfileComplete = () => {
    setShowProfileForm(false);
    console.log('✅ Perfil completado, mostrando app principal');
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
            // Usuario NO autenticado
            <Stack.Screen name="Auth">
              {() => <AuthStack onRegisterSuccess={handleShowProfileForm} />}
            </Stack.Screen>
          ) : showProfileForm ? (
            // Usuario recién registrado -> Completar perfil
            <Stack.Screen name="CompleteProfile">
              {(props) => <CompleteProfileScreen {...props} onProfileComplete={handleProfileComplete} />}
            </Stack.Screen>
          ) : (
            // Usuario autenticado -> App principal
            <Stack.Screen name="Main">
              {() => <AppStack user={user} />}
            </Stack.Screen>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

// -----------------------
// Estilos
// -----------------------
const styles = StyleSheet.create({
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
