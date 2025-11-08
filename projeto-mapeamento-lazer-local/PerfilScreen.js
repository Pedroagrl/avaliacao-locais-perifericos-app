import React, { useContext, useMemo, useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import styles from './styles';
import { ThemeContext } from './App';
import { auth } from './firebaseConfig';
import BottomBar from './components/BottomBar';

export default function PerfilScreen({ navigation }) {
  const { colors } = useContext(ThemeContext);

  const [email, setEmail] = useState('');
  const [nome, setNome] = useState('Usuário');
  const [senha, setSenha] = useState('');
  const [confirmaSenha, setConfirmaSenha] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [okMsg, setOkMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showPass2, setShowPass2] = useState(false);

  const scrollRef = useRef(null);

  const cap = (s = '') => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

  useEffect(() => {
    const u = auth.currentUser;
    if (u) {
      setEmail(u.email || '');
      const base =
        (u.displayName?.trim() || '').split(/\s+/)[0] ||
        (u.email ? u.email.split('@')[0] : 'Usuário');
      setNome(cap(base.toLowerCase()));
    }
  }, []);

  const themed = useMemo(
    () => ({
      container: {
        flex: 1,
        backgroundColor: colors.bg,
      },
      content: {
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 100, 
      },
      text: { color: colors.text },
      input: {
        backgroundColor: colors.card,
        borderColor: colors.border,
        color: colors.text,
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 10,
      },
      botao: {
        backgroundColor: colors.primary,
        borderRadius: 26,
        paddingVertical: 12,
        alignItems: 'center',
      },
      botaoTexto: { color: '#fff', fontWeight: '700' },
      cardAvatar: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: colors.bg === '#121212' ? '#1e1e1e' : '#f2f4f7',
        alignSelf: 'center',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: colors.border,
        marginTop: 16,
        marginBottom: 10,
      },
      hello: {
        color: colors.text,
        fontSize: 22,
        fontWeight: '700',
        alignSelf: 'center',
        marginTop: 12,
        marginBottom: 6,
      },
      success: {
        color: '#00C851',
        marginTop: 10,
        alignSelf: 'flex-start',
        marginLeft: 5,
        fontWeight: '600',
      },
      error: {
        color: '#ff3b30',
        marginTop: 10,
        alignSelf: 'flex-start',
        marginLeft: 5,
        fontWeight: '600',
      },
      eyeBtn: {
        position: 'absolute',
        right: 10,
        top: 0,
        bottom: 0,
        justifyContent: 'center',
        paddingHorizontal: 6,
      },
    }),
    [colors]
  );

  const handleSalvarSenha = async () => {
    setErrMsg('');
    setOkMsg('');

    if (!senha.trim() || !confirmaSenha.trim()) {
      setErrMsg('Preencha a nova senha e a confirmação.');
      return;
    }
    if (senha !== confirmaSenha) {
      setErrMsg('As senhas não conferem.');
      return;
    }
    if (senha.length < 6) {
      setErrMsg('A senha precisa ter pelo menos 6 caracteres.');
      return;
    }

    try {
      setSalvando(true);
      const u = auth.currentUser;
      if (!u) {
        setErrMsg('Você precisa estar logado para alterar a senha.');
        return;
      }
      await u.updatePassword(senha);
      setSenha('');
      setConfirmaSenha('');
      setOkMsg('Senha trocada com sucesso!');
    } catch (e) {
      let msg = 'Não foi possível alterar a senha.';
      if (e.code === 'auth/requires-recent-login') {
        msg = 'Por segurança, faça login novamente para alterar a senha.';
      }
      setErrMsg(msg);
    } finally {
      setSalvando(false);
    }
  };

  const firstName = cap((nome || '').trim().split(/\s+/)[0].toLowerCase());

  return (
    <View style={themed.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
      >
        <ScrollView
          ref={scrollRef}
          style={{ width: '100%' }}
          contentContainerStyle={themed.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          <Text style={themed.hello}>Olá, {firstName} 👋</Text>

          <View style={themed.cardAvatar}>
            <Feather name="user" size={64} color={colors.subtext} />
          </View>

          <Text
            style={[
              themed.text,
              { alignSelf: 'flex-start', marginTop: 8, marginBottom: 6 },
            ]}
          >
            E-MAIL:
          </Text>
          <TextInput
            style={[styles.input, themed.input]}
            value={email}
            editable={false}
            placeholder="Seu e-mail"
            placeholderTextColor={colors.subtext}
          />

          <Text
            style={[
              themed.text,
              { alignSelf: 'flex-start', marginTop: 16, marginBottom: 6 },
            ]}
          >
            NOVA SENHA:
          </Text>
          <View style={{ position: 'relative', width: '100%' }}>
            <TextInput
              style={[styles.input, themed.input]}
              value={senha}
              onChangeText={(t) => {
                setSenha(t);
                if (errMsg) setErrMsg('');
              }}
              secureTextEntry={!showPass}
              placeholder="Digite sua nova senha"
              placeholderTextColor={colors.subtext}
              onFocus={() =>
                setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80)
              }
            />
            <TouchableOpacity
              onPress={() => setShowPass((v) => !v)}
              style={themed.eyeBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name={showPass ? 'eye-off' : 'eye'}
                size={18}
                color={colors.subtext}
              />
            </TouchableOpacity>
          </View>

          <Text
            style={[
              themed.text,
              { alignSelf: 'flex-start', marginTop: 16, marginBottom: 6 },
            ]}
          >
            CONFIRMAR SENHA:
          </Text>
          <View style={{ position: 'relative', width: '100%' }}>
            <TextInput
              style={[styles.input, themed.input]}
              value={confirmaSenha}
              onChangeText={(t) => {
                setConfirmaSenha(t);
                if (errMsg) setErrMsg('');
              }}
              secureTextEntry={!showPass2}
              placeholder="Confirme sua nova senha"
              placeholderTextColor={colors.subtext}
              onFocus={() =>
                setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80)
              }
            />
            <TouchableOpacity
              onPress={() => setShowPass2((v) => !v)}
              style={themed.eyeBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name={showPass2 ? 'eye-off' : 'eye'}
                size={18}
                color={colors.subtext}
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={handleSalvarSenha}
            disabled={salvando}
            style={[
              styles.botao,
              themed.botao,
              { marginTop: 20, opacity: salvando ? 0.7 : 1 },
            ]}
          >
            {salvando ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={[styles.botaoTexto, themed.botaoTexto]}>SALVAR SENHA</Text>
            )}
          </TouchableOpacity>

          {errMsg ? <Text style={themed.error}>{errMsg}</Text> : null}
          {okMsg ? <Text style={themed.success}>{okMsg}</Text> : null}
        </ScrollView>
      </KeyboardAvoidingView>

      <BottomBar active="Perfil" navigation={navigation} />
    </View>
  );
}
