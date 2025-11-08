// components/BottomBar.js
import React, { useContext, useMemo } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { ThemeContext } from '../App';

export default function BottomBar({ active = 'Mapa', navigation }) {
  const { colors } = useContext(ThemeContext);

  const s = useMemo(
    () => ({
      wrap: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: colors.bottomBg,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        elevation: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.12,
        shadowRadius: 4,
      },
      bar: {
        height: 64,                       // altura FIXA
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-around',
      },
      btn: {
        flex: 1,
        height: 64,                       // cada botão com altura fixa
        alignItems: 'center',
        justifyContent: 'center',
      },
      active: colors.primary,
      icon: colors.icon,
    }),
    [colors]
  );

  const go = (nome) => {
    if (nome === 'Mapa') navigation.navigate('Mapa');
    if (nome === 'Perfil') navigation.navigate('Perfil');
    if (nome === 'Configuração') navigation.navigate('Config');
  };

  const abas = [
    { nome: 'Perfil', icone: 'user' },
    { nome: 'Mapa', icone: 'map' },
    { nome: 'Configuração', icone: 'settings' },
  ];

  return (
    <SafeAreaView edges={['bottom']} style={s.wrap}>
      <View style={s.bar}>
        {abas.map((aba) => (
          <TouchableOpacity
            key={aba.nome}
            onPress={() => go(aba.nome)}
            activeOpacity={0.85}
            style={s.btn}
          >
            <Feather
              name={aba.icone}
              size={24}
              color={active === aba.nome ? s.active : s.icon}
            />
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}
