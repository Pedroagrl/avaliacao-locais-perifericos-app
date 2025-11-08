import React, { useContext, useMemo, useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRoute, useNavigation } from '@react-navigation/native';
import styles from './styles';
import { ThemeContext } from './App';
import { auth } from './firebaseConfig';

export default function LoginScreen() {
  const { colors } = useContext(ThemeContext);
  const navigation = useNavigation();
  const route = useRoute();

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const scrollRef = useRef(null);

  useEffect(() => {
    const flash = route?.params?.flashSuccess;
    if (flash) {
      setSuccessMsg(flash);
      navigation.setParams({ flashSuccess: undefined });
    }
  }, [route?.params?.flashSuccess, navigation]);

  const themed = useMemo(
    () => ({
      root: { flex: 1, backgroundColor: colors.bg },
      contentWrap: {
        flexGrow: 1,
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 100,
        justifyContent: 'flex-start',
      },
      titulo: {
        color: colors.text,
        fontSize: 22,
        fontWeight: '800',
        alignSelf: 'center',
        marginBottom: 10,
      },
      label: {
        color: colors.text,
        alignSelf: 'flex-start',
        marginTop: 8,
        marginBottom: 6,
        fontWeight: '700',
      },
      input: {
        backgroundColor: colors.card,
        color: colors.text,
        borderWidth: 1,
        borderColor: colors.border,
        elevation: 2,
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 12,
      },
      link: { color: colors.primary, fontWeight: '700' },
      botao: {
        backgroundColor: colors.primary,
        borderRadius: 28,
        paddingVertical: 14,
        marginTop: 10,
        alignItems: 'center',
      },
      botaoTexto: { color: '#fff', fontWeight: '700' },
      eyeBtn: {
        position: 'absolute',
        right: 10,
        top: 0,
        bottom: 0,
        justifyContent: 'center',
        paddingHorizontal: 6,
      },
      msgErro: {
        color: '#ff3b30',
        alignSelf: 'flex-start',
        marginTop: 10,
        marginLeft: 6,
        fontWeight: '600',
      },
      msgSucesso: {
        color: '#00C851',
        alignSelf: 'flex-start',
        marginTop: 10,
        marginLeft: 6,
        fontWeight: '600',
      },
    }),
    [colors]
  );

  const handleLogin = async () => {
    setErrorMsg('');
    const mail = email.trim();
    if (!mail || !senha) {
      setErrorMsg('Preencha todos os campos!');
      return;
    }
    try {
      setLoading(true);

      const methods = await auth.fetchSignInMethodsForEmail(mail);
      if (!methods || methods.length === 0) {
        setErrorMsg('Este e-mail não está cadastrado. Informe um e-mail cadastrado.');
        return;
      }

      await auth.signInWithEmailAndPassword(mail, senha);

      navigation.reset({ index: 0, routes: [{ name: 'Mapa' }] });
    } catch (error) {
      let msg = 'E-mail ou senha inválidos.';
      if (error.code === 'auth/invalid-email') msg = 'Informe um e-mail válido.';
      if (error.code === 'auth/user-not-found') msg = 'Este e-mail não está cadastrado. Informe um e-mail cadastrado.';
      if (error.code === 'auth/wrong-password') msg = 'Senha incorreta.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    const mail = email.trim();
    if (!mail) {
      setErrorMsg('Informe um e-mail válido para redefinir a senha.');
      return;
    }
    try {
      const methods = await auth.fetchSignInMethodsForEmail(mail);
      if (!methods || methods.length === 0) {
        setErrorMsg('Este e-mail não está cadastrado. Informe um e-mail cadastrado.');
        return;
      }
      await auth.sendPasswordResetEmail(mail);
      setSuccessMsg('Enviamos um link para redefinir sua senha.');
    } catch (e) {
      let msg = 'Não foi possível enviar o e-mail de redefinição.';
      if (e.code === 'auth/invalid-email') msg = 'E-mail inválido.';
      if (e.code === 'auth/user-not-found') msg = 'Este e-mail não está cadastrado. Informe um e-mail cadastrado.';
      setErrorMsg(msg);
    }
  };

  return (
    <View style={themed.root}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={themed.contentWrap}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          <Text style={themed.titulo}>Entrar</Text>

          <Text style={themed.label}>E-mail</Text>
          <TextInput
            style={[styles.input, themed.input]}
            value={email}
            onChangeText={(t) => {
              setEmail(t);
              if (errorMsg) setErrorMsg('');
            }}
            placeholder="Digite seu e-mail"
            placeholderTextColor={colors.subtext}
            autoCapitalize="none"
            keyboardType="email-address"
            returnKeyType="next"
            onFocus={() => {
              setTimeout(() => {
                scrollRef.current?.scrollTo({ y: 0, animated: true });
              }, 60);
            }}
          />

          <Text style={themed.label}>Senha</Text>
          <View style={{ position: 'relative', width: '100%' }}>
            <TextInput
              style={[styles.input, themed.input]}
              value={senha}
              onChangeText={(t) => {
                setSenha(t);
                if (errorMsg) setErrorMsg('');
              }}
              secureTextEntry={!showPass}
              placeholder="Digite sua senha"
              placeholderTextColor={colors.subtext}
              onFocus={() => {
                setTimeout(() => {
                  scrollRef.current?.scrollToEnd({ animated: true });
                }, 60);
              }}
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

          <TouchableOpacity
            onPress={handleForgotPassword}
            style={{
              alignSelf: 'flex-end',
              marginTop: -10,
              marginRight: 4,
            }}
          >
            <Text style={[styles.link, themed.link]}>
              Esqueceu sua senha?
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleLogin}
            style={[styles.botao, themed.botao]}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={[styles.botaoTexto, themed.botaoTexto]}>
                ENTRAR
              </Text>
            )}
          </TouchableOpacity>

          {errorMsg ? (
            <Text style={themed.msgErro}>{errorMsg}</Text>
          ) : null}

          {!errorMsg && !!successMsg ? (
            <Text style={themed.msgSucesso}>{successMsg}</Text>
          ) : null}

          <TouchableOpacity
            onPress={() => navigation.navigate('Cadastro')}
            style={{ marginTop: 20 }}
          >
            <Text
              style={[
                styles.link,
                themed.link,
                { textAlign: 'center' },
              ]}
            >
              Criar conta
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
