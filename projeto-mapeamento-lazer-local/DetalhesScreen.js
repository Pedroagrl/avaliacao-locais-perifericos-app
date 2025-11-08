import React, { useContext, useEffect, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, FlatList, ActivityIndicator, Platform, Linking } from 'react-native';
import { Feather, FontAwesome } from '@expo/vector-icons'; // ⬅️ FontAwesome adicionado
import { ThemeContext } from './App';
import { db, firebase, auth } from './firebaseConfig';

import MapBairro from './MapBairro';
import { fetchBairroGeometry } from './osm';

export default function DetalhesScreen({ route, navigation }) {
  const { item } = route.params || {};
  const { colors, isDark } = useContext(ThemeContext);

  const [comentarios, setComentarios] = useState([]);
  const [novoComentario, setNovoComentario] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  const [geo, setGeo] = useState(null);
  const [mapLoading, setMapLoading] = useState(false);
  const [mapError, setMapError] = useState('');

  useEffect(() => {
    if (!item?.id) return;
    const unsub = db
      .collection('avaliacoes')
      .doc(item.id)
      .collection('comentarios')
      .orderBy('createdAt', 'asc')
      .onSnapshot((snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setComentarios(list);
      });
    return () => unsub();
  }, [item?.id]);

  useEffect(() => {
    let cancel = false;
    async function run() {
      setMapError('');
      setGeo(null);
      if (!item?.bairro) return;
      try {
        setMapLoading(true);
        const g = await fetchBairroGeometry({
          bairro: item.bairro,
          cidade: 'Fortaleza',
          estado: 'Ceará',
          pais: 'Brasil',
          lang: 'pt-BR',
        });
        if (!cancel) setGeo(g);
        if (!cancel && !g) setMapError('Não encontramos o polígono deste bairro.');
      } catch {
        if (!cancel) { setMapError('Não foi possível carregar o mapa do bairro.'); setGeo(null); }
      } finally {
        if (!cancel) setMapLoading(false);
      }
    }
    run();
    return () => { cancel = true; };
  }, [item?.bairro]);

  const themed = useMemo(
    () => ({
      pageBg: { flex: 1, backgroundColor: colors.bg },
      container: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 28, paddingHorizontal: 18 },
      card: { width: '100%', maxWidth: 520, backgroundColor: colors.card, borderRadius: 22, paddingHorizontal: 20, paddingVertical: 22, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.2, shadowRadius: 10, elevation: 6 },
      headerRow: { flexDirection: 'row', alignItems: 'center' },
      avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.bg === '#121212' ? '#1e1e1e' : '#f2f4f7', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
      title: { flex: 1, color: colors.text, fontSize: 22, fontWeight: '800' },

      metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
      metaText: { color: colors.subtext, marginLeft: 6, fontWeight: '700' },

      chipRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10, marginBottom: 10, flexWrap: 'wrap' },
      chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg === '#121212' ? '#1e1e1e' : '#f5f6f7', marginRight: 10 },
      chipText: { color: colors.text, fontWeight: '600' },

      divider: { height: 1, backgroundColor: colors.border, opacity: 0.6, marginVertical: 14, borderRadius: 1 },
      sectionTitle: { color: colors.text, fontSize: 15, fontWeight: '700', marginBottom: 8 },
      descriptionBox: { backgroundColor: colors.bg === '#121212' ? '#1b1b1b' : '#f3f3f3', borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 14 },
      description: { color: colors.text, fontSize: 15, textAlign: 'left', lineHeight: 22, letterSpacing: 0.2 },

      footerRow: { marginTop: 26, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
      backBtn: { backgroundColor: colors.primary, paddingHorizontal: 28, paddingVertical: 12, borderRadius: 999, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.15, shadowOffset: { width: 0, height: 2 }, shadowRadius: 4 },
      backText: { color: '#fff', fontWeight: '800' },
      metaPub: { color: colors.subtext, fontSize: 13, marginLeft: 14, flexShrink: 1, textAlign: 'right' },

      row: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
      label: { color: colors.subtext, width: 120, fontWeight: '700' },
      value: { color: colors.text, marginLeft: 6, fontWeight: '700' },

      commentItem: { paddingVertical: 10 },
      commentAuthor: { color: colors.text, fontWeight: '700' },
      commentWhen: { color: colors.subtext, fontSize: 12, marginLeft: 6 },
      commentText: { color: colors.text, marginTop: 4, lineHeight: 20 },

      commentBox: { flexDirection: 'row', alignItems: 'flex-start', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg === '#121212' ? '#1b1b1b' : '#f3f3f3', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8 },
      commentInput: { flex: 1, color: colors.text, minHeight: 40 },
      sendBtn: { marginLeft: 8, backgroundColor: colors.primary, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 10 },
      sendText: { color: '#fff', fontWeight: '800' },

      mapBox: { height: 200, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, marginTop: 10 },
    }),
    [colors]
  );

  const capFirst = (s = '') =>
    s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : s;
  const firstNameFrom = (raw = 'Usuário') => {
    const base = raw.includes('@') ? raw.split('@')[0] : raw;
    const first = (base || '').split(' ')[0];
    return capFirst(first || 'Usuário');
  };

  const renderStars = (rating = 0, size = 22) => {
    const filled = Math.floor(Number(rating) || 0);
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {[1, 2, 3, 4, 5].map((i) => (
          <FontAwesome
            key={i}
            name={i <= filled ? 'star' : 'star-o'}
            size={size}
            color={i <= filled ? '#FFD700' : colors.subtext}
            style={{ marginHorizontal: 1 }}
          />
        ))}
      </View>
    );
  };

  const a = Number(item?.acessibilidade || item?.acc || 0);
  const s = Number(item?.seguranca || item?.sec || 0);
  const l = Number(item?.lazer || item?.laz || 0);
  const media =
    typeof item?.ratingGeral === 'number'
      ? item.ratingGeral
      : Number(((a + s + l) / ([a, s, l].filter((v) => v > 0).length || 1)).toFixed(1));

  const published = item?.createdAt && item.createdAt.toDate ? item.createdAt.toDate() : null;

  const autorFirst = firstNameFrom(
    item?.author?.firstName ||
    item?.authorFirstName ||
    item?.author?.name ||
    item?.authorName ||
    item?.author?.email ||
    item?.authorEmail ||
    'Usuário'
  );

  const handleEnviarComentario = async () => {
    setErrMsg('');
    const texto = novoComentario.trim();
    if (!texto) return;

    try {
      setEnviando(true);
      const u = auth.currentUser;
      const raw = (u?.displayName || u?.email || 'Usuário');
      const first = firstNameFrom(raw);

      await db.collection('avaliacoes').doc(item.id).collection('comentarios').add({
        texto,
        authorUid: u?.uid || null,
        authorEmail: u?.email || null,
        authorName: raw,
        authorFirstName: first,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      });

      setNovoComentario('');
    } catch (e) {
      console.log('[comentario] erro:', e);
      setErrMsg('Não foi possível enviar seu comentário.');
    } finally {
      setEnviando(false);
    }
  };

  const formatWhen = (ts) => {
    const d = ts?.toDate ? ts.toDate() : null;
    if (!d) return '';
    return d.toLocaleString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const openOSM = () => {
    if (!geo?.center) return;
    const { latitude, longitude } = geo.center;
    const url = `https://www.openstreetmap.org/#map=15/${latitude}/${longitude}`;
    Linking.openURL(url);
  };

  return (
    <ScrollView style={themed.pageBg} contentContainerStyle={themed.container} showsVerticalScrollIndicator={false}>
      <View style={themed.card}>
        <View style={themed.headerRow}>
          <View style={themed.avatar}><Feather name="map-pin" size={18} color={colors.subtext} /></View>
          <Text style={themed.title}>{item?.titulo || 'Local sem título'}</Text>
        </View>

        <View style={themed.metaRow}>
          <Feather name="user" size={14} color={colors.subtext} />
          <Text style={themed.metaText}>{autorFirst}</Text>
        </View>

        <View style={themed.chipRow}>
          {item?.bairro ? (
            <View style={themed.chip}><Text style={themed.chipText}>{item.bairro}</Text></View>
          ) : null}
        </View>

        {item?.bairro ? (
          <View style={themed.mapBox}>
            {mapLoading ? (
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card }}>
                <ActivityIndicator />
                <Text style={{ color: colors.subtext, marginTop: 8 }}>Carregando mapa…</Text>
              </View>
            ) : mapError ? (
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card, paddingHorizontal: 12 }}>
                <Text style={{ color: '#ff3b30', textAlign: 'center' }}>{mapError}</Text>
              </View>
            ) : geo ? (
              Platform.OS === 'web' ? (
                <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card, padding: 12 }}>
                  <Feather name="map" size={22} color={colors.subtext} />
                  <Text style={{ color: colors.subtext, marginTop: 8, textAlign: 'center' }}>
                    O preview Web do Snack não consegue embutir o mapa aqui.
                  </Text>
                  <TouchableOpacity
                    onPress={openOSM}
                    style={{ marginTop: 10, backgroundColor: colors.primary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 }}
                  >
                    <Text style={{ color: '#fff', fontWeight: '700' }}>Abrir no OpenStreetMap</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <MapBairro
                  polygonCoords={geo.polygonCoords}
                  bboxCoords={geo.bboxCoords}
                  center={geo.center}
                  dark={isDark}
                  backgroundColor={colors.card}
                />
              )
            ) : (
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card }}>
                <Text style={{ color: colors.subtext }}>Mapa indisponível.</Text>
              </View>
            )}
          </View>
        ) : null}

        <View style={{ marginTop: 12, marginBottom: 6, flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ color: colors.subtext, marginRight: 8, fontWeight: '700' }}>Média</Text>
          {renderStars(media, 24)}
          <Text style={{ color: colors.text, marginLeft: 8, fontWeight: '800' }}>
            {media ? media.toFixed(1) : '0.0'}
          </Text>
        </View>

        <View style={{ marginTop: 8 }}>
          <View style={themed.row}><Text style={themed.label}>Acessibilidade</Text>{renderStars(a)}<Text style={themed.value}>{a > 0 ? a.toFixed(1) : '—'}</Text></View>
          <View style={themed.row}><Text style={themed.label}>Segurança</Text>{renderStars(s)}<Text style={themed.value}>{s > 0 ? s.toFixed(1) : '—'}</Text></View>
          <View style={themed.row}><Text style={themed.label}>Lazer</Text>{renderStars(l)}<Text style={themed.value}>{l > 0 ? l.toFixed(1) : '—'}</Text></View>
        </View>

        <View style={themed.divider} />

        <Text style={themed.sectionTitle}>Sobre o local</Text>
        <View style={themed.descriptionBox}>
          <Text style={themed.description}>
            {item?.comentario?.trim()
              ? item.comentario
              : 'Sem descrição. Seja o primeiro a deixar mais detalhes sobre este local.'}
          </Text>
        </View>

        <View style={themed.divider} />

        <Text style={themed.sectionTitle}>Comentários</Text>

        <FlatList
          data={comentarios}
          keyExtractor={(c) => c.id}
          renderItem={({ item: c }) => {
            const nome = firstNameFrom(c.authorFirstName || c.authorName || 'Usuário');
            return (
              <View style={{ paddingVertical: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={themed.commentAuthor}>{nome}</Text>
                  {c.createdAt ? <Text style={themed.commentWhen}>{' '}{formatWhen(c.createdAt)}</Text> : null}
                </View>
                <Text style={themed.commentText}>{c.texto}</Text>
              </View>
            );
          }}
          ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: colors.border, opacity: 0.4 }} />}
          ListEmptyComponent={<Text style={{ color: colors.subtext }}>Nenhum comentário ainda.</Text>}
          style={{ maxHeight: 260 }}
        />

        <View style={{ marginTop: 12 }}>
          <View style={themed.commentBox}>
            <TextInput
              style={themed.commentInput}
              value={novoComentario}
              onChangeText={setNovoComentario}
              placeholder="Escreva um comentário…"
              placeholderTextColor={colors.subtext}
              multiline
            />
            <TouchableOpacity
              disabled={enviando || !novoComentario.trim()}
              onPress={handleEnviarComentario}
              style={[themed.sendBtn, { opacity: enviando || !novoComentario.trim() ? 0.6 : 1 }]}
            >
              <Text style={themed.sendText}>{enviando ? 'Enviando…' : 'Enviar'}</Text>
            </TouchableOpacity>
          </View>
          {errMsg ? <Text style={{ color: '#ff3b30', marginTop: 8 }}>{errMsg}</Text> : null}
        </View>

        <View style={themed.footerRow}>
          <TouchableOpacity style={themed.backBtn} onPress={() => navigation.goBack()}>
            <Text style={themed.backText}>Voltar</Text>
          </TouchableOpacity>
          {published ? (
            <Text style={themed.metaPub}>
              Publicado em{' '}
              {published.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
            </Text>
          ) : null}
        </View>
      </View>
    </ScrollView>
  );
}
