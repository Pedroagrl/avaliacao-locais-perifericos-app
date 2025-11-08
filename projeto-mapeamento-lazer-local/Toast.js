import React, { createContext, useContext, useRef, useState } from 'react';
import { Animated, Text, View } from 'react-native';

const ToastCtx = createContext({ show: (_msg) => {} });
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [msg, setMsg] = useState('');
  const opacity = useRef(new Animated.Value(0)).current;

  const show = (m) => {
    setMsg(m);
    Animated.sequence([
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.delay(1400),
      Animated.timing(opacity, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start();
  };

  return (
    <ToastCtx.Provider value={{ show }}>
      {children}
      <Animated.View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 80,
          alignItems: 'center',
          opacity,
          pointerEvents: 'none',
        }}
      >
        {msg ? (
          <View style={{ backgroundColor: '#111a', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12 }}>
            <Text style={{ color: '#fff', fontWeight: '700' }}>{msg}</Text>
          </View>
        ) : null}
      </Animated.View>
    </ToastCtx.Provider>
  );
}
