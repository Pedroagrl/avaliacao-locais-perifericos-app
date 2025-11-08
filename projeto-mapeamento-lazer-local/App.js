import React, { createContext, useEffect, useMemo, useState } from 'react';
import { View, ActivityIndicator, StatusBar } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { auth } from './firebaseConfig';
import { initNotifications } from './Notifications';

import LoginScreen from './LoginScreen';
import CadastroScreen from './CadastroScreen';
import MapaScreen from './MapaScreen';
import AvaliacaoScreen from './AvaliacaoScreen';
import DetalhesScreen from './DetalhesScreen';
import PerfilScreen from './PerfilScreen';
import ConfigScreen from './ConfigScreen';
import MinhasAvaliacoesScreen from './MinhasAvaliacoesScreen';
import MapaGeralScreen from './MapaGeralScreen'; 

export const ThemeContext = createContext({
  colors: {},
  isDark: false,
  setIsDark: () => {},
});

const LIGHT_COLORS = {
  bg: '#FFFFFF',
  card: '#FFFFFF',
  bottomBg: '#FFFFFF',
  text: '#1F2937',
  subtext: '#6B7280',
  border: '#E5E7EB',
  icon: '#9CA3AF',
  primary: '#3B82F6',
};

const DARK_COLORS = {
  bg: '#121212',
  card: '#1A1A1A',
  bottomBg: '#161616',
  text: '#F3F4F6',
  subtext: '#A3A3A3',
  border: '#2A2A2A',
  icon: '#9CA3AF',
  primary: '#60A5FA',
};

const Stack = createNativeStackNavigator();

export default function App() {
  const [isDark, setIsDark] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => { initNotifications(); }, []);
  useEffect(() => {
    const unsub = auth.onAuthStateChanged((u) => { setUser(u || null); setCheckingAuth(false); });
    return () => unsub();
  }, []);

  const colors = useMemo(() => (isDark ? DARK_COLORS : LIGHT_COLORS), [isDark]);
  const themeCtx = useMemo(() => ({ colors, isDark, setIsDark }), [colors, isDark]);

  if (checkingAuth) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      </View>
    );
  }

  return (
    <ThemeContext.Provider value={themeCtx}>
      <NavigationContainer theme={isDark ? DarkTheme : DefaultTheme}>
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
        {user ? (
          <Stack.Navigator
            initialRouteName="Mapa"
            screenOptions={({ route }) => ({
              headerShown: route.name !== 'Mapa',
              headerTitleAlign: 'left',
              animation: 'fade',
              animationDuration: 220,
            })}
          >
            <Stack.Screen name="Mapa" component={MapaScreen} options={{ headerShown: false, title: 'Mapa' }} />
            <Stack.Screen name="MapaGeral" component={MapaGeralScreen} options={{ title: 'Mapa' }} />
            <Stack.Screen name="Avaliacao" component={AvaliacaoScreen} options={{ title: 'Nova avaliação' }} />
            <Stack.Screen name="Detalhes" component={DetalhesScreen} options={{ title: 'Detalhes' }} />
            <Stack.Screen name="Perfil" component={PerfilScreen} options={{ title: 'Perfil' }} />
            <Stack.Screen name="Config" component={ConfigScreen} options={{ title: 'Configurações' }} />
            <Stack.Screen name="MinhasAvaliacoes" component={MinhasAvaliacoesScreen} options={{ title: 'Suas avaliações' }} />
          </Stack.Navigator>
        ) : (
          <Stack.Navigator initialRouteName="Login" screenOptions={{ headerShown: true, headerTitleAlign: 'left' }}>
            <Stack.Screen name="Login" component={LoginScreen} options={{ title: 'Entrar' }} />
            <Stack.Screen name="Cadastro" component={CadastroScreen} options={{ title: 'Criar conta' }} />
          </Stack.Navigator>
        )}
      </NavigationContainer>
    </ThemeContext.Provider>
  );
}
