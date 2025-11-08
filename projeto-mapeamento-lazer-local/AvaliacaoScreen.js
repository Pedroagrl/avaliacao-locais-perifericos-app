import React, {
  useContext,
  useMemo,
  useState,
  useMemo as useMemoReact,
  useRef,
} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Feather, FontAwesome } from '@expo/vector-icons'; // ⬅️ FontAwesome adicionado
import * as Location from 'expo-location';
import styles from './styles';
import { ThemeContext } from './App';
import { db, firebase, auth } from './firebaseConfig';
import { sendLocalNotification } from './Notifications';

const COMMENT_MAX = 500;

const existsInCatalog = (raw, catalogList) => {
  if (!raw) return false;
  const norm = raw.trim().toLowerCase();
  return catalogList.some((b) => b.trim().toLowerCase() === norm);
};

export default function AvaliacaoScreen({ navigation }) {
  const { colors } = useContext(ThemeContext);

  const scrollRef = useRef(null);

  const Bairros = useMemoReact(
    () => [
      'Antônio Bezerra', 'Barroso', 'Bela Vista',
      'Bonsucesso', 'Bom Jardim', 'Canindezinho', 'Conjunto Ceará', 'Conjunto Esperança',
      'Edson Queiroz', 'Genibaú', 'Granja Lisboa',
      'Granja Portugal', 'Henrique Jorge', 'Itaperi', 'Jangurussu', 'João XXIII', 'Mondubim',
      'Parangaba', 'Parque Genibaú', 'Parque Presidente Vargas',
      'Passaré', 'Paupina', 'Pedras', 'Pirambu',
      'Quintino Cunha', 'Serrinha', 'Siqueira', 'Vila Manuel Sátiro',
      'Vila Peri', 'Vila Velha', 'Vila União', 'Vila Pery', 'Barra do Ceará', 'Carlito Pamplona',
      'Jardim Iracema','Monte Castelo', 'Papicu', 'Parque Dois Irmãos',
      'Parquelândia', 'Pici', 'Prefeito José Walter', 'São Gerardo',
    ],
    []
  );

  const sortedBairros = useMemoReact(
    () => [...Bairros].sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [Bairros]
  );

  const [titulo, setTitulo] = useState('');
  const [bairro, setBairro] = useState('');
  const [comentario, setComentario] = useState('');
  const [ratingAcc, setRatingAcc] = useState(0);
  const [ratingSec, setRatingSec] = useState(0);
  const [ratingLaz, setRatingLaz] = useState(0);

  const [coords, setCoords] = useState(null);
  const [locLoading, setLocLoading] = useState(false);
  const [locErr, setLocErr] = useState('');

  const [saving, setSaving] = useState(false);
  const [openBairro, setOpenBairro] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [okMsg, setOkMsg] = useState('');

  const themed = useMemo(
    () => ({
      pageBg: { flex: 1, backgroundColor: colors.bg },
      header: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 10,
      },
      headerTitle: {
        color: colors.text,
        fontSize: 18,
        fontWeight: '800',
        marginLeft: 6,
      },
      label: {
        color: colors.text,
        alignSelf: 'flex-start',
        marginTop: 14,
        marginBottom: 6,
        fontWeight: '700',
      },
      input: {
        width: '100%',
        minHeight: 45,
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 10,
        backgroundColor: colors.card,
        color: colors.text,
        borderWidth: 1,
        borderColor: colors.border,
      },
      textArea: { minHeight: 110, textAlignVertical: 'top' },
      counterRow: {
        width: '100%',
        alignItems: 'flex-end',
        marginTop: 6,
      },
      counterText: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.subtext,
      },
      starRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 6,
      },
      starBtn: { padding: 4, marginRight: 6 },
      bairroSelector: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.card,
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 12,
        width: '100%',
      },
      bairroText: {
        color: bairro ? colors.text : colors.subtext,
        fontSize: 14,
      },
      saveBtn: {
        backgroundColor: colors.primary,
        paddingVertical: 12,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 18,
        width: '100%',
      },
      saveText: { color: '#fff', fontWeight: '800' },
      infoOk: {
        color: '#00C851',
        alignSelf: 'flex-start',
        marginTop: 10,
        fontWeight: '700',
      },
      infoErr: {
        color: '#ff3b30',
        alignSelf: 'flex-start',
        marginTop: 10,
        fontWeight: '700',
      },
      modalSheet: {
        backgroundColor: colors.card,
        padding: 16,
        borderTopLeftRadius: 18,
        borderTopRightRadius: 18,
        maxHeight: '70%',
      },
      modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
      },
      modalSep: {
        height: 1,
        backgroundColor: colors.border,
        opacity: 0.5,
      },
      bairroItem: { paddingVertical: 12 },
      bairroItemText: { color: colors.text },
    }),
    [colors, bairro]
  );

  const handleSelectBairro = (name) => {
    setBairro(name);
    setOpenBairro(false);
  };

  const validate = () => {
    if (!titulo.trim()) return 'Informe um título para o local.';
    if (!bairro.trim()) return 'Selecione um bairro.';
    if (!ratingAcc || !ratingSec || !ratingLaz)
      return 'Dê as três notas (Acessibilidade, Segurança e Lazer).';
    if (!comentario.trim()) return 'Adicione uma descrição do local.';
    return '';
  };

  const pegarLocalizacaoAtual = async () => {
    try {
      setLocErr('');
      setErrorMsg(''); 
      setLocLoading(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocErr('Permita acesso à localização nas configurações do sistema.');
        return;
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude, longitude } = pos.coords;
      setCoords({ lat: latitude, lng: longitude });

      const geos = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });

      if (geos && geos.length > 0) {
        const g = geos[0];
        const bairroAchado =
          g.district ||
          g.subregion ||
          g.city ||
          g.region ||
          g.name ||
          '';

        if (bairroAchado) {
          if (existsInCatalog(bairroAchado, sortedBairros)) {
            const bonito =
              bairroAchado.charAt(0).toUpperCase() +
              bairroAchado.slice(1).toLowerCase();
            setBairro(bonito);
            setErrorMsg('');
          } else {
            setErrorMsg('Bairro não encontrado, selecione manualmente.');
          }
        }
      }
    } catch (e) {
      console.log('loc error', e);
      setLocErr('Não foi possível obter a localização.');
    } finally {
      setLocLoading(false);
    }
  };

  async function checarDuplicataSemIndice({ tituloTrim, bairro, since }) {
    const snap = await db
      .collection('avaliacoes')
      .where('titulo', '==', tituloTrim)
      .limit(20)
      .get();

    if (snap.empty) return false;

    const dup = snap.docs.some((d) => {
      const data = d.data() || {};
      const sameBairro = (data.bairro || '') === bairro;
      const created = data.createdAt?.toDate
        ? data.createdAt.toDate()
        : null;
      const recent = created ? created >= since : false;
      return sameBairro && recent;
    });
    return dup;
  }

  const handleSave = async () => {
    setErrorMsg('');
    setOkMsg('');
    const err = validate();
    if (err) {
      setErrorMsg(err);
      return;
    }

    try {
      setSaving(true);

      const media =
        (Number(ratingAcc) +
          Number(ratingSec) +
          Number(ratingLaz)) /
        3;

      const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const tituloTrim = titulo.trim();

      const temDup = await checarDuplicataSemIndice({
        tituloTrim,
        bairro,
        since,
      });
      if (temDup) {
        setErrorMsg(
          'Você já publicou uma avaliação com este título neste bairro nas últimas 24h.'
        );
        setSaving(false);
        return;
      }

      const u = auth.currentUser;
      const rawAuthor = (u?.displayName || u?.email || 'Usuário').trim();
      const firstPiece = rawAuthor.includes('@')
        ? rawAuthor.split('@')[0]
        : rawAuthor;
      const firstName = firstPiece.split(' ')[0] || 'Usuário';
      const authorFirstName =
        firstName.charAt(0).toUpperCase() +
        firstName.slice(1).toLowerCase();

      await db.collection('avaliacoes').add({
        titulo: tituloTrim,
        bairro,
        comentario: comentario.trim(),
        acessibilidade: Number(ratingAcc),
        seguranca: Number(ratingSec),
        lazer: Number(ratingLaz),
        ratingGeral: Number(
          (
            (Number(ratingAcc) +
              Number(ratingSec) +
              Number(ratingLaz)) /
            3
          ).toFixed(1)
        ),
        acc: Number(ratingAcc),
        sec: Number(ratingSec),
        laz: Number(ratingLaz),
        media: Number(media.toFixed(1)),

        location: coords
          ? new firebase.firestore.GeoPoint(coords.lat, coords.lng)
          : null,

        createdAt: firebase.firestore.FieldValue.serverTimestamp(),

        authorUid: u?.uid || null,
        authorEmail: u?.email || null,
        authorName: rawAuthor,
        authorFirstName,
        author: {
          uid: u?.uid || null,
          email: u?.email || null,
          name: rawAuthor,
          firstName: authorFirstName,
        },
      });

      setOkMsg('Avaliação salva com sucesso!');
      await sendLocalNotification(
        'Avaliação publicada',
        `Obrigado por contribuir com "${tituloTrim}"!`
      );

      setTimeout(() => {
        setTitulo('');
        setBairro('');
        setComentario('');
        setRatingAcc(0);
        setRatingSec(0);
        setRatingLaz(0);
        setCoords(null);
        navigation.navigate('Mapa');
      }, 600);
    } catch (e) {
      console.log('[Avaliacao] erro ao salvar:', e);
      const pretty = e?.message || 'Erro desconhecido';
      setErrorMsg(`Não foi possível salvar. ${pretty}`);
    } finally {
      setSaving(false);
    }
  };

  const chars = comentario.length;
  const nearLimit = chars >= COMMENT_MAX;
  const counterColor = nearLimit ? '#ff3b30' : colors.subtext;

  const keyboardOffset = Platform.OS === 'ios' ? 88 : 60;

  return (
    <View style={themed.pageBg}>
      <View style={themed.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={{ padding: 6 }}
        >
          <Feather
            name="arrow-left"
            size={22}
            color={colors.text}
          />
        </TouchableOpacity>
        <Text style={themed.headerTitle}>Nova avaliação</Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={keyboardOffset}
      >
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1, width: '100%' }}
          contentContainerStyle={{
            alignItems: 'center',
            paddingHorizontal: 18,
            paddingBottom: 140, 
            paddingTop: 6,
            flexGrow: 1,
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          showsVerticalScrollIndicator={false}
        >
          <Text style={themed.label}>TÍTULO</Text>
          <TextInput
            style={themed.input}
            value={titulo}
            onChangeText={(t) => {
              setTitulo(t);
              if (errorMsg) setErrorMsg('');
            }}
            placeholder="Ex.: Praça do Conjunto Esperança"
            placeholderTextColor={colors.subtext}
            onFocus={() => {
              setTimeout(() => {
                scrollRef.current?.scrollTo({ y: 0, animated: true });
              }, 60);
            }}
          />

          <Text style={themed.label}>BAIRRO</Text>
          <TouchableOpacity
            onPress={() => setOpenBairro(true)}
            activeOpacity={0.8}
            style={themed.bairroSelector}
          >
            <Text style={themed.bairroText}>
              {bairro || 'Selecione um bairro'}
            </Text>
            <Feather
              name="chevron-down"
              size={18}
              color={colors.subtext}
            />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={pegarLocalizacaoAtual}
            activeOpacity={0.8}
            style={[themed.bairroSelector, { marginTop: 10 }]}
          >
            <Text style={themed.bairroText}>
              {coords
                ? `Lat: ${coords.lat.toFixed(4)}  Lng: ${coords.lng.toFixed(
                    4
                  )}`
                : 'Adicionar localização atual'}
            </Text>
            {locLoading ? (
              <ActivityIndicator size={16} color={colors.subtext} />
            ) : (
              <Feather
                name="map-pin"
                size={18}
                color={colors.subtext}
              />
            )}
          </TouchableOpacity>
          {locErr ? (
            <Text style={themed.infoErr}>{locErr}</Text>
          ) : null}

          <Text style={themed.label}>ACESSIBILIDADE</Text>
          <View style={themed.starRow}>
            {[1, 2, 3, 4, 5].map((i) => (
              <TouchableOpacity
                key={i}
                onPress={() => setRatingAcc(i)}
                style={themed.starBtn}
                activeOpacity={0.7}
              >
                <FontAwesome
                  name={i <= ratingAcc ? 'star' : 'star-o'}
                  size={28}
                  color={i <= ratingAcc ? '#FFD700' : colors.subtext}
                />
              </TouchableOpacity>
            ))}
          </View>

          <Text style={themed.label}>SEGURANÇA</Text>
          <View style={themed.starRow}>
            {[1, 2, 3, 4, 5].map((i) => (
              <TouchableOpacity
                key={i}
                onPress={() => setRatingSec(i)}
                style={themed.starBtn}
                activeOpacity={0.7}
              >
                <FontAwesome
                  name={i <= ratingSec ? 'star' : 'star-o'}
                  size={28}
                  color={i <= ratingSec ? '#FFD700' : colors.subtext}
                />
              </TouchableOpacity>
            ))}
          </View>

          <Text style={themed.label}>LAZER</Text>
          <View style={themed.starRow}>
            {[1, 2, 3, 4, 5].map((i) => (
              <TouchableOpacity
                key={i}
                onPress={() => setRatingLaz(i)}
                style={themed.starBtn}
                activeOpacity={0.7}
              >
                <FontAwesome
                  name={i <= ratingLaz ? 'star' : 'star-o'}
                  size={28}
                  color={i <= ratingLaz ? '#FFD700' : colors.subtext}
                />
              </TouchableOpacity>
            ))}
          </View>

          <Text style={themed.label}>DESCRIÇÃO</Text>
          <TextInput
            style={[themed.input, themed.textArea]}
            value={comentario}
            onChangeText={(t) => {
              if (t.length <= COMMENT_MAX) {
                setComentario(t);
                if (errorMsg) setErrorMsg('');
              }
            }}
            placeholder="Escreva algo sobre o local..."
            placeholderTextColor={colors.subtext}
            multiline
            maxLength={COMMENT_MAX}
            onFocus={() => {
              setTimeout(() => {
                scrollRef.current?.scrollTo({
                  y: 400,
                  animated: true,
                });
              }, 60);
            }}
          />
          <View style={themed.counterRow}>
            <Text
              style={[
                themed.counterText,
                { color: counterColor },
              ]}
            >
              {chars}/{COMMENT_MAX}
            </Text>
          </View>

          {errorMsg ? (
            <Text style={themed.infoErr}>{errorMsg}</Text>
          ) : null}
          {okMsg ? (
            <Text style={themed.infoOk}>{okMsg}</Text>
          ) : null}

          <TouchableOpacity
            onPress={handleSave}
            disabled={saving}
            style={[
              themed.saveBtn,
              { opacity: saving ? 0.7 : 1 },
            ]}
          >
            <Text style={themed.saveText}>
              {saving ? 'Salvando...' : 'SALVAR'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={openBairro}
        animationType="slide"
        transparent
        onRequestClose={() => setOpenBairro(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.35)',
            justifyContent: 'flex-end',
          }}
        >
          <View style={themed.modalSheet}>
            <View style={themed.modalHeader}>
              <Feather
                name="map-pin"
                size={18}
                color={colors.subtext}
              />
              <Text
                style={{
                  color: colors.text,
                  fontWeight: '700',
                  marginLeft: 8,
                }}
              >
                Escolher bairro
              </Text>
              <TouchableOpacity
                onPress={() => setOpenBairro(false)}
                style={{ marginLeft: 'auto', padding: 6 }}
              >
                <Feather
                  name="x"
                  size={20}
                  color={colors.subtext}
                />
              </TouchableOpacity>
            </View>

            <FlatList
              data={sortedBairros}
              keyExtractor={(n) => n}
              ItemSeparatorComponent={() => (
                <View style={themed.modalSep} />
              )}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={themed.bairroItem}
                  onPress={() => handleSelectBairro(item)}
                >
                  <Text style={themed.bairroItemText}>
                    {item}
                  </Text>
                </TouchableOpacity>
              )}
              initialNumToRender={20}
              maxToRenderPerBatch={30}
              windowSize={10}
              showsVerticalScrollIndicator
              style={{ maxHeight: 400 }}
              contentContainerStyle={{ paddingBottom: 20 }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}
