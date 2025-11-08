import React, { useContext, useMemo, useState, useRef } from 'react';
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
import styles from './styles';
import { ThemeContext } from './App';
import { auth, db, firebase } from './firebaseConfig'; 

export default function CadastroScreen({ navigation }) {
  const { colors } = useContext(ThemeContext);

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmaSenha, setConfirmaSenha] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showPass2, setShowPass2] = useState(false);

  const scrollRef = useRef(null);

  const themed = useMemo(
    () => ({
      container: { flex: 1, backgroundColor: colors.bg },
      content: {
        paddingHorizontal: 20,
        paddingTop: 10,
        paddingBottom: 100,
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

      link: {
        color: colors.primary,
        fontWeight: '700',
      },

      botao: {
        backgroundColor: colors.primary,
        borderRadius: 28,
        paddingVertical: 14,
        marginTop: 12,
        alignItems: 'center',
      },
      botaoTexto: {
        color: '#fff',
        fontWeight: '700',
      },

      eyeBtn: {
        position: 'absolute',
        right: 10,
        top: 0,
        bottom: 0,
        justifyContent: 'center',
        paddingHorizontal: 6,
      },

      success: {
        color: '#00C851',
        alignSelf: 'flex-start',
        marginTop: 10,
        marginLeft: 6,
        fontWeight: '600',
      },
      error: {
        color: '#ff3b30',
        alignSelf: 'flex-start',
        marginTop: 10,
        marginLeft: 6,
        fontWeight: '600',
      },
    }),
    [colors]
  );

  const handleCriarConta = async () => {
    setErrorMsg('');
    setSuccessMsg('');

    const mail = email.trim();
    const nomeOk = nome.trim();

    if (!nomeOk || !mail || !senha || !confirmaSenha) {
      setErrorMsg('Preencha todos os campos!');
      return;
    }

    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail);
    if (!emailOk) {
      setErrorMsg('Informe um e-mail válido.');
      return;
    }

    if (senha.length < 6) {
      setErrorMsg('A senha precisa ter pelo menos 6 caracteres.');
      return;
    }

    if (senha !== confirmaSenha) {
      setErrorMsg('As senhas não conferem.');
      return;
    }

    try {
      setLoading(true);

      const cred = await auth.createUserWithEmailAndPassword(mail, senha);

      const nomeFormatado =
        nomeOk.charAt(0).toUpperCase() + nomeOk.slice(1).toLowerCase();

      if (cred.user) {
        await cred.user.updateProfile({ displayName: nomeFormatado });
      } else if (auth.currentUser) {
        await auth.currentUser.updateProfile({ displayName: nomeFormatado });
      }

      try {
        const u = cred.user || auth.currentUser;
        if (u) {
          const now = firebase.firestore.FieldValue.serverTimestamp();
          await db.collection('cadastros').doc(u.uid).set(
            {
              uid: u.uid,
              displayName: nomeFormatado || null,
              email: u.email || null,
              createdAt: now,
              updatedAt: now,
            },
            { merge: true }
          );
        }
      } catch (e) {
        console.log('[cadastros] falha ao salvar:', e);
      }

      navigation.reset({
        index: 0,
        routes: [{ name: 'Mapa' }],
      });
    } catch (e) {
      let msg = 'Não foi possível criar a conta.';
      if (e.code === 'auth/email-already-in-use') msg = 'Este e-mail já está cadastrado.';
      if (e.code === 'auth/invalid-email') msg = 'E-mail inválido.';
      if (e.code === 'auth/weak-password') msg = 'Senha fraca. Use 6+ caracteres.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={themed.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={themed.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          <Text style={themed.titulo}>Criar Conta</Text>

          {/* Nome */}
          <Text style={themed.label}>Nome</Text>
          <TextInput
            style={[styles.input, themed.input]}
            value={nome}
            onChangeText={(t) => {
              setNome(t);
              if (errorMsg) setErrorMsg('');
            }}
            placeholder="Seu nome"
            placeholderTextColor={colors.subtext}
            autoCapitalize="words"
            returnKeyType="next"
            onFocus={() =>
              setTimeout(
                () => scrollRef.current?.scrollTo({ y: 0, animated: true }),
                60
              )
            }
          />

          {/* E-mail */}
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
              onFocus={() =>
                setTimeout(
                  () => scrollRef.current?.scrollToEnd({ animated: true }),
                  60
                )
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

          <Text style={themed.label}>Confirmar Senha</Text>
          <View style={{ position: 'relative', width: '100%' }}>
            <TextInput
              style={[styles.input, themed.input]}
              value={confirmaSenha}
              onChangeText={(t) => {
                setConfirmaSenha(t);
                if (errorMsg) setErrorMsg('');
              }}
              secureTextEntry={!showPass2}
              placeholder="Confirme sua senha"
              placeholderTextColor={colors.subtext}
              onFocus={() =>
                setTimeout(
                  () => scrollRef.current?.scrollToEnd({ animated: true }),
                  60
                )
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
            onPress={handleCriarConta}
            style={[styles.botao, themed.botao]}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={[styles.botaoTexto, themed.botaoTexto]}>
                CRIAR CONTA
              </Text>
            )}
          </TouchableOpacity>

          {errorMsg ? <Text style={themed.error}>{errorMsg}</Text> : null}
          {successMsg ? (
            <Text style={themed.success}>{successMsg}</Text>
          ) : null}

          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text
              style={[
                styles.link,
                themed.link,
                { marginTop: 10, textAlign: 'center' },
              ]}
            >
              Voltar para Login
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
