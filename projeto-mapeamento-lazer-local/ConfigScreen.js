import React, { useContext, useMemo, useState, useEffect } from 'react';
import { View, Text, Switch, TouchableOpacity, Modal, ScrollView, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import styles from './styles';
import { ThemeContext } from './App';
import { auth } from './firebaseConfig';
import {
  requestNotificationPermission,
  cancelAllNotifications,
  triggerTestNotification,
  setNotificationsEnabled,
  getNotificationsEnabled,
} from './Notifications';

export default function ConfigScreen({ navigation }) {
  const { colors, isDark, setIsDark } = useContext(ThemeContext);

  const [notifications, setNotifications] = useState(getNotificationsEnabled());
  const [openAbout, setOpenAbout] = useState(false);
  const [openPrivacy, setOpenPrivacy] = useState(false);
  const [openTerms, setOpenTerms] = useState(false);
  const [abaAtiva, setAbaAtiva] = useState('Configuração');

  useEffect(() => { setNotifications(getNotificationsEnabled()); }, []);

  const themed = useMemo(
    () => ({
      titulo: { fontSize: 26, fontWeight: '800', color: colors.text, marginBottom: 24, alignSelf: 'center', marginTop: 10 },
      card: {
        width: '100%',
        backgroundColor: colors.card,
        borderRadius: 50,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderWidth: 1,
        borderColor: colors.border,
        marginBottom: 16,
      },
      cardPressable: {
        width: '100%',
        backgroundColor: colors.card,
        borderRadius: 50,
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderWidth: 1,
        borderColor: colors.border,
        marginBottom: 16,
      },
      cardPressableText: { color: colors.text, fontSize: 16, fontWeight: '700', marginLeft: 10 },
      label: { fontSize: 16, color: colors.text, fontWeight: '600' },
      botaoSair: {
        backgroundColor: '#FF3B30',
        borderRadius: 50,
        paddingVertical: 14,
        alignItems: 'center',
        marginTop: 8,
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowOffset: { width: 0, height: 2 },
        shadowRadius: 4,
        elevation: 5,
      },
      textoSair: { color: '#fff', fontSize: 16, fontWeight: '700' },

      bottomWrap: {
        position: 'absolute', left: 0, right: 0, bottom: 0,
        backgroundColor: colors.bottomBg, borderTopWidth: 1, borderTopColor: colors.border,
        elevation: 6, shadowColor: '#000', shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.12, shadowRadius: 4,
      },
      bottomBar: {
        height: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around',
      },
      bottomBtn: { flex: 1, height: 64, alignItems: 'center', justifyContent: 'center' },

      modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
      modalSheet: { backgroundColor: colors.card, borderTopLeftRadius: 18, borderTopRightRadius: 18, maxHeight: '80%', borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
      modalHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
      modalTitle: { color: colors.text, fontSize: 18, fontWeight: '800', marginLeft: 8 },
      modalBody: { paddingHorizontal: 16, paddingVertical: 14 },
      modalText: { color: colors.text, lineHeight: 22, marginBottom: 12 },
      modalClose: { alignSelf: 'center', backgroundColor: colors.primary, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, margin: 12 },
      modalCloseText: { color: '#fff', fontWeight: '800' },
    }),
    [colors, isDark]
  );

  async function onToggleNotifications(value) {
    if (value) {
      const ok = await requestNotificationPermission();
      if (!ok) {
        Alert.alert('Permissão necessária', 'Para receber alertas, permita notificações nas configurações do sistema.');
        setNotifications(false);
        setNotificationsEnabled(false);
        return;
      }
      setNotifications(true);
      setNotificationsEnabled(true);
      await triggerTestNotification();
    } else {
      setNotifications(false);
      setNotificationsEnabled(false);
      await cancelAllNotifications();
    }
  }

  const handleLogout = async () => { try { await auth.signOut(); } catch (e) { console.log('Erro ao sair:', e); } };

  const abas = [
    { nome: 'Perfil', icone: 'user' },
    { nome: 'Mapa', icone: 'map' },
    { nome: 'Configuração', icone: 'settings' },
  ];

  const onSelectAba = (nome) => {
    setAbaAtiva(nome);
    if (nome === 'Perfil') navigation.navigate('Perfil');
    if (nome === 'Mapa') navigation.navigate('Mapa');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        style={{ flex: 1, width: '100%' }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 120 }}
        showsVerticalScrollIndicator
      >
        <Text style={themed.titulo}>Configurações</Text>

        <View style={themed.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Feather name={isDark ? 'moon' : 'sun'} size={18} color={colors.text} style={{ marginRight: 8 }} />
            <Text style={themed.label}>Tema Escuro</Text>
          </View>
          <Switch
            value={isDark}
            onValueChange={() => setIsDark((v) => !v)}
            trackColor={{ false: '#ccc', true: '#0f9d58' }}
            thumbColor={'#fff'}
          />
        </View>

        <View style={themed.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Feather name="bell" size={18} color={colors.text} style={{ marginRight: 8 }} />
            <Text style={themed.label}>Notificações</Text>
          </View>
          <Switch
            value={notifications}
            onValueChange={onToggleNotifications}
            trackColor={{ false: '#ccc', true: '#0f9d58' }}
            thumbColor={'#fff'}
          />
        </View>

        <TouchableOpacity
          style={themed.cardPressable}
          activeOpacity={0.9}
          onPress={() => navigation.navigate('MinhasAvaliacoes')}
        >
          <Feather name="star" size={18} color={colors.text} />
          <Text style={themed.cardPressableText}>Minhas avaliações</Text>
        </TouchableOpacity>


        <TouchableOpacity style={themed.cardPressable} activeOpacity={0.9} onPress={() => setOpenAbout(true)}>
          <Feather name="info" size={18} color={colors.text} />
          <Text style={themed.cardPressableText}>Sobre o aplicativo</Text>
        </TouchableOpacity>

        <TouchableOpacity style={themed.cardPressable} activeOpacity={0.9} onPress={() => setOpenPrivacy(true)}>
          <Feather name="shield" size={18} color={colors.text} />
          <Text style={themed.cardPressableText}>Política de Privacidade</Text>
        </TouchableOpacity>

        <TouchableOpacity style={themed.cardPressable} activeOpacity={0.9} onPress={() => setOpenTerms(true)}>
          <Feather name="file-text" size={18} color={colors.text} />
          <Text style={themed.cardPressableText}>Termos de Serviço</Text>
        </TouchableOpacity>

        <TouchableOpacity style={themed.botaoSair} onPress={handleLogout}>
          <Text style={themed.textoSair}>SAIR</Text>
        </TouchableOpacity>
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={themed.bottomWrap}>
        <View style={themed.bottomBar}>
          {abas.map((aba) => (
            <TouchableOpacity
              key={aba.nome}
              onPress={() => onSelectAba(aba.nome)}
              activeOpacity={0.8}
              style={themed.bottomBtn}
            >
              <Feather
                name={aba.icone}
                size={24}
                color={abaAtiva === aba.nome ? colors.primary : colors.icon}
              />
            </TouchableOpacity>
          ))}
        </View>
      </SafeAreaView>

      <Modal visible={openAbout} animationType="slide" transparent onRequestClose={() => setOpenAbout(false)}>
        <View style={themed.modalBackdrop}>
          <SafeAreaView edges={['bottom']} style={themed.modalSheet}>
            <View style={themed.modalHeader}>
              <Feather name="info" size={18} color={colors.subtext} />
              <Text style={themed.modalTitle}>Sobre o aplicativo</Text>
              <TouchableOpacity onPress={() => setOpenAbout(false)} style={{ marginLeft: 'auto', padding: 6 }}>
                <Feather name="x" size={20} color={colors.subtext} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={themed.modalBody} showsVerticalScrollIndicator>
              <Text style={themed.modalText}>
                O Lazer é um app comunitário para mapear espaços públicos e avaliá-los em Acessibilidade, Segurança e Lazer.
              </Text>
              <TouchableOpacity onPress={() => setOpenAbout(false)} style={themed.modalClose}>
                <Text style={themed.modalCloseText}>Fechar</Text>
              </TouchableOpacity>
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>

      <Modal visible={openPrivacy} animationType="slide" transparent onRequestClose={() => setOpenPrivacy(false)}>
        <View style={themed.modalBackdrop}>
          <SafeAreaView edges={['bottom']} style={themed.modalSheet}>
            <View style={themed.modalHeader}>
              <Feather name="shield" size={18} color={colors.subtext} />
              <Text style={themed.modalTitle}>Política de Privacidade</Text>
              <TouchableOpacity onPress={() => setOpenPrivacy(false)} style={{ marginLeft: 'auto', padding: 6 }}>
                <Feather name="x" size={20} color={colors.subtext} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={themed.modalBody} showsVerticalScrollIndicator>
              <Text style={themed.modalText}>
                Coletamos apenas o necessário (e-mail, avaliações e comentários) e usamos provedores com medidas de segurança.
              </Text>
              <TouchableOpacity onPress={() => setOpenPrivacy(false)} style={themed.modalClose}>
                <Text style={themed.modalCloseText}>Fechar</Text>
              </TouchableOpacity>
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>

      <Modal visible={openTerms} animationType="slide" transparent onRequestClose={() => setOpenTerms(false)}>
        <View style={themed.modalBackdrop}>
          <SafeAreaView edges={['bottom']} style={themed.modalSheet}>
            <View style={themed.modalHeader}>
              <Feather name="file-text" size={18} color={colors.subtext} />
              <Text style={themed.modalTitle}>Termos de Serviço</Text>
              <TouchableOpacity onPress={() => setOpenTerms(false)} style={{ marginLeft: 'auto', padding: 6 }}>
                <Feather name="x" size={20} color={colors.subtext} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={themed.modalBody} showsVerticalScrollIndicator>
              <Text style={themed.modalText}>
                Ao usar o app, você concorda em não publicar conteúdo ilegal ou ofensivo. Conteúdos podem ser removidos se violarem estas regras.
              </Text>
              <TouchableOpacity onPress={() => setOpenTerms(false)} style={themed.modalClose}>
                <Text style={themed.modalCloseText}>Fechar</Text>
              </TouchableOpacity>
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}
