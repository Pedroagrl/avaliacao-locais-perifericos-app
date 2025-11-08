import React, { useContext, useMemo, useState } from 'react';
import { View, Text, FlatList, ActivityIndicator, Pressable } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { InteractionManager } from 'react-native';
import { ThemeContext } from './App';
import { auth, db } from './firebaseConfig';
import { FontAwesome } from '@expo/vector-icons';


export default function MinhasAvaliacoesScreen({ navigation }) {
  const { colors } = useContext(ThemeContext);

  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [tapGuard, setTapGuard] = useState(true); 

  useFocusEffect(
    React.useCallback(() => {
      setTapGuard(true);
      InteractionManager.runAfterInteractions(() => {
        requestAnimationFrame(() => setTimeout(() => setTapGuard(false), 140));
      });
      return () => setTapGuard(true);
    }, [])
  );

  const toDate = (ts) => (ts?.toDate ? ts.toDate() : (ts ? new Date(ts) : null));
  const sortByCreatedDesc = (arr) =>
    [...arr].sort((a, b) => {
      const ta = toDate(a.createdAt)?.getTime?.() || 0;
      const tb = toDate(b.createdAt)?.getTime?.() || 0;
      return tb - ta;
    });
  const mergeById = (prev, incoming) => {
    const map = new Map();
    [...prev, ...incoming].forEach((doc) => map.set(doc.id, doc));
    return sortByCreatedDesc([...map.values()]);
  };

  const themed = useMemo(
    () => ({
      page: { flex: 1, backgroundColor: colors.bg },
      card: { backgroundColor: colors.card, borderColor: colors.border },
      text: { color: colors.text },
      sub: { color: colors.subtext },
    }),
    [colors]
  );

const renderStars = (rating = 0, size = 16) => {
  const filled = Math.floor(Number(rating) || 0);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {[1,2,3,4,5].map((i) => (
        <FontAwesome
          key={i}
          name={i <= filled ? "star" : "star-o"}
          size={size}
          color={i <= filled ? "#FFD700" : "#C0C0C0"}
          style={{ marginRight: 2 }}
        />
      ))}
    </View>
  );
};


  const averageFrom = (it) => {
    const a = Number(it.acessibilidade ?? it.acc ?? 0);
    const s = Number(it.seguranca ?? it.sec ?? 0);
    const l = Number(it.lazer ?? it.laz ?? 0);
    if (typeof it.ratingGeral === 'number') return it.ratingGeral;
    const vals = [a, s, l].filter((v) => v > 0);
    if (!vals.length) return 0;
    return Number((vals.reduce((p, c) => p + c, 0) / vals.length).toFixed(1));
  };

  useFocusEffect(
    React.useCallback(() => {
      setLoading(true);
      setErr('');
      setList([]);

      const u = auth.currentUser;
      if (!u) { setLoading(false); return () => {}; }

      const email = u.email || null;

      const unsubs = [];
      const handleSnap = (snap) => {
        const batch = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setList((prev) => mergeById(prev, batch));
      };
      const handleErr = (e) => setErr(e?.message || 'Erro ao carregar suas avaliações');

      try {
        unsubs.push(
          db.collection('avaliacoes')
            .where('authorUid', '==', u.uid)
            .onSnapshot(handleSnap, handleErr)
        );
      } catch (_) {}

      try {
        unsubs.push(
          db.collection('avaliacoes')
            .where('author.uid', '==', u.uid)
            .onSnapshot(handleSnap, handleErr)
        );
      } catch (_) {}

      if (email) {
        try {
          unsubs.push(
            db.collection('avaliacoes')
              .where('author.email', '==', email)
              .onSnapshot(handleSnap, handleErr)
          );
        } catch (_) {}
      }

      if (email) {
        try {
          unsubs.push(
            db.collection('avaliacoes')
              .where('authorEmail', '==', email)
              .onSnapshot(handleSnap, handleErr)
          );
        } catch (_) {}
      }

      const t = setTimeout(() => setLoading(false), 450);
      return () => { unsubs.forEach((fn) => fn && fn()); clearTimeout(t); };
    }, [])
  );

  const Item = ({ item }) => {
    const d = toDate(item.createdAt);
    const media = averageFrom(item);
    return (
      <Pressable
        disabled={tapGuard}
        onPress={() => { if (!tapGuard) navigation.navigate('Detalhes', { item }); }}
        android_ripple={{ color: 'rgba(0,0,0,0.06)' }}
        style={({ pressed }) => ({
          backgroundColor: themed.card.backgroundColor,
          borderColor: themed.card.borderColor,
          borderWidth: 1,
          borderRadius: 16,
          paddingHorizontal: 16,
          paddingVertical: 14,
          marginHorizontal: 16,
          marginBottom: 12,
          elevation: pressed ? 6 : 3,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: pressed ? 4 : 2 },
          shadowOpacity: pressed ? 0.25 : 0.18,
          shadowRadius: pressed ? 6 : 4,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        })}
      >
        <Text style={{ color: themed.text.color, fontWeight: '800', fontSize: 18 }}>
          {item.titulo || 'Sem título'}
        </Text>

        {item.bairro ? (
          <Text
            style={{
              alignSelf: 'flex-start',
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.bg === '#121212' ? '#1e1e1e' : '#f4f4f4',
              color: themed.text.color,
              marginTop: 6,
            }}
          >
            {item.bairro}
          </Text>
        ) : null}

        {d ? (
          <Text style={{ color: themed.sub.color, fontSize: 12, marginTop: 6 }}>
            Publicado em {d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
          </Text>
        ) : null}

        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
          {renderStars(media, 16)}
          <Text style={{ color: themed.text.color, marginLeft: 6, fontWeight: '700' }}>
            {media ? media.toFixed(1) : '0.0'}
          </Text>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={themed.page}>
      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator />
          {err ? <Text style={{ color: '#ff3b30', marginTop: 8 }}>{err}</Text> : null}
        </View>
      ) : (
        <FlatList
          data={list}
          keyExtractor={(it) => it.id}
          renderItem={({ item }) => <Item item={item} />}
          contentContainerStyle={{ paddingVertical: 12, paddingBottom: 24 }}
          ListEmptyComponent={
            <Text style={{ color: colors.subtext, alignSelf: 'center', marginTop: 24 }}>
              Você ainda não publicou avaliações.
            </Text>
          }
          showsVerticalScrollIndicator
          keyboardShouldPersistTaps="handled"
        />
      )}
    </View>
  );
}
