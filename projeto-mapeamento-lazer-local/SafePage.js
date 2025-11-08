import React from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemeContext } from './App';

export default function SafePage({ children, scroll = true }) {
  const { colors } = React.useContext(ThemeContext);
  const insets = useSafeAreaInsets();

  if (scroll) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right']}>
        <ScrollView
          style={{ flex: 1, width: '100%' }}
          contentContainerStyle={{ paddingBottom: Math.max(24, insets.bottom + 24) }}
          showsVerticalScrollIndicator
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right']}>
      <View style={{ flex: 1 }}>{children}</View>
    </SafeAreaView>
  );
}
