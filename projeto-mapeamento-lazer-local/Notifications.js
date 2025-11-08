import { Platform, Alert } from 'react-native';
import * as Notifications from 'expo-notifications';

let _enabled = true; 

export function setNotificationsEnabled(v) {
  _enabled = !!v;
  console.log('[Notif] enabled =', _enabled);
}
export function getNotificationsEnabled() {
  return _enabled;
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensureAndroidChannel() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Padrão',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }
}

export async function requestNotificationPermission() {
  try {
    if (Platform.OS === 'web') {
      console.log('[Notif] Web: permissão simulada = granted');
      return true;
    }
    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === 'granted') return true;

    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch (e) {
    console.warn('[Notif] Falha ao solicitar permissão:', e);
    return false;
  }
}

export async function initNotifications() {
  await ensureAndroidChannel();
  if (Platform.OS !== 'web') {
    const { status } = await Notifications.getPermissionsAsync();
    console.log('[Notif] status atual:', status);
  }
}

export async function sendLocalNotification(title, body) {
  try {
    if (!_enabled) {
      console.log('[Notif] Ignorada (disabled).');
      return;
    }
    if (Platform.OS === 'web') {
      Alert.alert(title ?? 'Notificação', body ?? '');
      return;
    }
    const ok = await requestNotificationPermission();
    if (!ok) return;

    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: 'default' },
      trigger: null,
    });
  } catch (e) {
    console.warn('[Notif] Falha ao enviar notificação:', e);
  }
}

export async function scheduleLocalNotification({ title, body, seconds = 5 }) {
  try {
    if (!_enabled) {
      console.log('[Notif] Agendamento ignorado (disabled).');
      return null;
    }
    if (Platform.OS === 'web') {
      Alert.alert(`${title ?? 'Notificação'} (simulada)`, body ?? '');
      return null;
    }
    const ok = await requestNotificationPermission();
    if (!ok) return null;

    const id = await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: 'default' },
      trigger: { seconds },
    });
    return id;
  } catch (e) {
    console.warn('[Notif] Falha ao agendar:', e);
    return null;
  }
}

export async function cancelAllNotifications() {
  try {
    if (Platform.OS !== 'web') await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (e) {
    console.warn('[Notif] Falha ao cancelar:', e);
  }
}

export async function triggerTestNotification() {
  await sendLocalNotification('🔔 Notificações ativas', 'Se você está vendo isso, está tudo certo!');
}
