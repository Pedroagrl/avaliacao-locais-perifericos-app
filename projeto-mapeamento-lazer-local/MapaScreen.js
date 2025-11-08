import React, {
  useContext,
  useMemo,
  useState,
  useEffect,
  useMemo as useMemoReact,
} from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  FlatList,
  Pressable,
  ActivityIndicator,
  Linking,
  ScrollView,
  Dimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { FontAwesome } from '@expo/vector-icons';

import styles from './styles';
import { ThemeContext } from './App';
import { db } from './firebaseConfig';
import { fetchBairroGeometry } from './osm';
import BottomBar from './components/BottomBar';

const BOTTOM_BAR_HEIGHT = 64;

const normStr = (s = '') =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

const titleCase = (s = '') =>
  s
    .toLowerCase()
    .trim()
    .replace(/(^|\s)\S/g, (t) => t.toUpperCase());

export default function MapaScreen({ navigation }) {
  const { colors, isDark } = useContext(ThemeContext);
  const insets = useSafeAreaInsets();

  const [busca, setBusca] = useState('');
  const [items, setItems] = useState([]);

  const [filtroEstrelas, setFiltroEstrelas] = useState(0);
  const [sortOrder, setSortOrder] = useState('desc');      
  const [bairroFilter, setBairroFilter] = useState('todos');

  const [openFiltros, setOpenFiltros] = useState(false);

  const [bairroGeo, setBairroGeo] = useState(null);
  const [bairroLoading, setBairroLoading] = useState(false);
  const [bairroError, setBairroError] = useState('');

  const [allBairros, setAllBairros] = useState([]);

  const [abaAtiva, setAbaAtiva] = useState('Mapa');
  useFocusEffect(
    React.useCallback(() => {
      setAbaAtiva('Mapa');
    }, [])
  );

  useEffect(() => {
    const unsub = db
      .collection('avaliacoes')
      .orderBy('createdAt', 'desc')
      .onSnapshot((snap) => {
        const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setItems(data);

        const byNorm = new Map();
        data.forEach((it) => {
          const raw = (it.bairro || '').toString();
          if (!raw.trim()) return;
          const key = normStr(raw);
          if (!byNorm.has(key)) byNorm.set(key, titleCase(raw));
        });
        const list = Array.from(byNorm.values()).sort((a, b) =>
          a.localeCompare(b, 'pt-BR')
        );
        setAllBairros(list);
      });

    return () => unsub && unsub();
  }, []);

  useEffect(() => {
    let cancel = false;
    async function run() {
      setBairroError('');
      if (bairroFilter === 'todos') { setBairroGeo(null); return; }
      try {
        setBairroLoading(true);
        const geo = await fetchBairroGeometry({
          bairro: bairroFilter, cidade: 'Fortaleza', estado: 'Ceará', pais: 'Brasil', lang: 'pt-BR',
        });
        if (cancel) return;
        setBairroGeo(geo);
        if (!geo) setBairroError('Não encontramos o polígono desse bairro.');
      } catch {
        if (!cancel) { setBairroError('Não foi possível carregar o mapa do bairro.'); setBairroGeo(null); }
      } finally {
        if (!cancel) setBairroLoading(false);
      }
    }
    run();
    return () => { cancel = true; };
  }, [bairroFilter]);

  const normalizeDate = (createdAt) => {
    if (!createdAt) return null;
    if (createdAt.toDate) return createdAt.toDate();
    try { return new Date(createdAt); } catch { return null; }
  };

  const getRatingGeral = (it) => {
    if (typeof it.ratingGeral === 'number') return it.ratingGeral;
    const a = Number(it.acessibilidade ?? it.acc ?? 0);
    const s = Number(it.seguranca ?? it.sec ?? 0);
    const l = Number(it.lazer ?? it.laz ?? 0);
    const vals = [a, s, l].filter((v) => v > 0);
    if (!vals.length) return 0;
    return Number((vals.reduce((p, c) => p + c, 0) / vals.length).toFixed(1));
  };

  const firstName = (raw = 'Usuário') => {
    const base = raw?.includes('@') ? raw.split('@')[0] : raw;
    const f = (base || '').split(' ')[0] || 'Usuário';
    return f.charAt(0).toUpperCase() + f.slice(1).toLowerCase();
  };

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




  const formatDate = (d) =>
    d ? d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }) : null;

  const dadosFiltrados = useMemoReact(() => {
    const q = normStr(busca);

    let list = items
      .map((it) => ({
        ...it,
        _date: normalizeDate(it.createdAt),
        _rating: getRatingGeral(it),
        _bairroNorm: normStr(it.bairro || ''),
        _tituloNorm: normStr(it.titulo || ''),
        _comentNorm: normStr(it.comentario || ''),
      }))
      .filter((it) => {
        const matchesBusca =
          !q || it._tituloNorm.includes(q) || it._comentNorm.includes(q) || it._bairroNorm.includes(q);

        const matchesBairro =
          bairroFilter === 'todos'
            ? true
            : it._bairroNorm === normStr(bairroFilter);

        const matchesEstrelas =
          filtroEstrelas === 0 ? true : it._rating <= filtroEstrelas;

        return matchesBusca && matchesBairro && matchesEstrelas;
      });

    list.sort((a, b) => {
      const da = a._date ? a._date.getTime() : 0;
      const db = b._date ? b._date.getTime() : 0;
      return sortOrder === 'asc' ? da - db : db - da;
    });

    return list;
  }, [items, busca, bairroFilter, filtroEstrelas, sortOrder]);

  const Card = ({ item }) => {
    const d = normalizeDate(item.createdAt);
    const media = getRatingGeral(item);
    const autor = firstName(item.authorFirstName || item.authorName || item.authorEmail || 'Usuário');

    return (
      <Pressable
        onPress={() => navigation.navigate('Detalhes', { item })}
        android_ripple={{ color: 'rgba(0,0,0,0.08)' }}
        style={({ pressed }) => ({
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: 16,
          paddingHorizontal: 16,
          paddingVertical: 14,
          marginBottom: 16,
          width: '100%',

          shadowColor: '#000',
          shadowOffset: { width: 0, height: pressed ? 4 : 2 },
          shadowOpacity: pressed ? 0.25 : 0.18,
          shadowRadius: pressed ? 6 : 4,
          elevation: pressed ? 6 : 3,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        })}
      >
        <Text style={{ color: colors.text, fontWeight: '800', fontSize: 22, lineHeight: 28 }}>
          <Text role="img">📍 </Text>
          {item.titulo || 'Sem título'}
        </Text>

        {item.bairro ? (
          <View
            style={{
              alignSelf: 'flex-start',
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: isDark ? '#1e1e1e' : '#f4f4f4',
              marginTop: 10,
              marginBottom: 8,
            }}
          >
            <Text style={{ color: colors.text, fontWeight: '600', fontSize: 16 }}>
              {titleCase(item.bairro)}
            </Text>
          </View>
        ) : null}

        <Text style={{ color: colors.subtext, fontSize: 16, fontWeight: '600' }}>
          por {autor}
        </Text>

        {d ? (
          <Text style={{ color: colors.subtext, marginTop: 8, fontSize: 15 }}>
            Publicado em {formatDate(d)}
          </Text>
        ) : null}

        {item.comentario ? (
          <Text style={{ color: colors.text, marginTop: 12, fontSize: 18, lineHeight: 24 }} numberOfLines={3}>
            {item.comentario}
          </Text>
        ) : null}

        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}>
          {renderStars(media, 20)}
          <Text style={{ color: colors.text, marginLeft: 10, fontWeight: '700', fontSize: 20 }}>
            {media ? media.toFixed(1) : '0.0'}
          </Text>
        </View>
      </Pressable>
    );
  };

  const estrelasOptions = [
    { key: 0, label: 'Todos' },
    { key: 1, label: 'Até 1 estrela' },
    { key: 2, label: 'Até 2 estrelas' },
    { key: 3, label: 'Até 3 estrelas' },
    { key: 4, label: 'Até 4 estrelas' },
    { key: 5, label: 'Até 5 estrelas' },
  ];
  const ordemOptions = [
    { key: 'desc', label: 'Mais recentes' },
    { key: 'asc', label: 'Mais antigos' },
  ];

  const resumoFiltro = useMemo(() => {
    const est = estrelasOptions.find((o) => o.key === filtroEstrelas)?.label;
    const ord = ordemOptions.find((o) => o.key === sortOrder)?.label;
    const bai = bairroFilter === 'todos' ? 'Todos os bairros' : titleCase(bairroFilter);
    return `Filtros: ${est || ''} • ${ord || ''} • ${bai || ''}`;
  }, [filtroEstrelas, sortOrder, bairroFilter]);

  const openOSM = () => {
    if (!bairroGeo?.center) return;
    const { latitude, longitude } = bairroGeo.center;
    Linking.openURL(`https://www.openstreetmap.org/#map=15/${latitude}/${longitude}`);
  };

  const themed = useMemo(() => {
    return {
      pageBg: { flex: 1, backgroundColor: colors.bg },

      headerWrap: {
        paddingTop: insets.top + 6,
        paddingHorizontal: 16,
        backgroundColor: colors.bg,
      },

      searchBarOuter: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.card,
        borderRadius: 28,
        paddingHorizontal: 12,
        paddingVertical: 10,
        marginBottom: 10,
      },
      searchInput: {
        flex: 1,
        color: colors.text,
        fontSize: 16,
        marginLeft: 8,
      },

      filtroChipBar: {
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.card,
        borderRadius: 16,
        paddingHorizontal: 12,
        paddingVertical: 12,
        marginBottom: 12,
      },
      filtroChipRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
      },
      filtroIcon: { marginRight: 6 },
      filtroTextSummary: { color: colors.text, fontWeight: '700', fontSize: 16, lineHeight: 22 },

      bairroPreview: {
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 14,
        overflow: 'hidden',
        marginHorizontal: 16,
        marginBottom: 12,
        backgroundColor: colors.card,
        padding: 14,
      },

      listArea: {
        flexGrow: 1,
        paddingHorizontal: 16,
        paddingBottom: BOTTOM_BAR_HEIGHT + (insets.bottom || 0) + 220,
      },

      fab: {
        position: 'absolute',
        right: 20,
        bottom: (insets.bottom || 0) + BOTTOM_BAR_HEIGHT + 28,
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 0, // sem aro branco
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
        elevation: 10,
        zIndex: 20,
      },
      fabIconColor: '#fff',

      overlayRoot: {
        position: 'absolute',
        left: 0, right: 0, top: 0, bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.45)',
        zIndex: 9999,
        justifyContent: 'flex-end',
      },
      sheet: {
        backgroundColor: colors.card,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        maxHeight: '80%',
        borderWidth: 1,
        borderColor: colors.border,
        overflow: 'hidden',
        paddingBottom: insets.bottom || 12,
      },
      sheetHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
      },
      sheetHeaderText: { color: colors.text, fontWeight: '800', fontSize: 18, marginLeft: 8 },
      sheetCloseBtn: { marginLeft: 'auto', padding: 6 },

      sheetScroll: { paddingHorizontal: 16, paddingVertical: 16 },
      sectionTitle: { color: colors.text, fontWeight: '700', fontSize: 16, marginBottom: 8 },
      optionBtn: { paddingVertical: 10, flexDirection: 'row', alignItems: 'center' },
      optionText: { color: colors.text, fontSize: 15, flex: 1 },
      divider: { height: 1, backgroundColor: colors.border, opacity: 0.6, marginVertical: 12 },

      applyWrap: { padding: 16, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.card },
      applyBtn: { backgroundColor: colors.primary, borderRadius: 28, paddingVertical: 14, alignItems: 'center' },
      applyText: { color: '#fff', fontWeight: '700', fontSize: 16 },
    };
  }, [colors, isDark, insets.bottom, insets.top]);

  const FiltrosOverlay = () =>
    !openFiltros ? null : (
      <View style={themed.overlayRoot} pointerEvents="box-none">
        <SafeAreaView edges={['bottom']} style={themed.sheet}>
          <View style={themed.sheetHeader}>
            <Feather name="sliders" size={18} color={colors.subtext} style={{ marginRight: 4 }} />
            <Text style={themed.sheetHeaderText}>Filtros</Text>
            <TouchableOpacity onPress={() => setOpenFiltros(false)} style={themed.sheetCloseBtn}>
              <Feather name="x" size={22} color={colors.subtext} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ maxHeight: Dimensions.get('window').height * 0.6 }}
            contentContainerStyle={themed.sheetScroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator
          >
            <Text style={themed.sectionTitle}>Avaliação (média)</Text>
            {[
              { key: 0, label: 'Todos' },
              { key: 1, label: 'Até 1 estrela' },
              { key: 2, label: 'Até 2 estrelas' },
              { key: 3, label: 'Até 3 estrelas' },
              { key: 4, label: 'Até 4 estrelas' },
              { key: 5, label: 'Até 5 estrelas' },
            ].map((opt) => (
              <TouchableOpacity key={opt.key} style={themed.optionBtn} onPress={() => setFiltroEstrelas(opt.key)}>
                <Text style={themed.optionText}>{opt.label}</Text>
                {filtroEstrelas === opt.key ? <Feather name="check" size={18} color={colors.primary} /> : null}
              </TouchableOpacity>
            ))}

            <View style={themed.divider} />

            <Text style={themed.sectionTitle}>Ordem</Text>
            {[
              { key: 'desc', label: 'Mais recentes' },
              { key: 'asc', label: 'Mais antigos' },
            ].map((opt) => (
              <TouchableOpacity key={opt.key} style={themed.optionBtn} onPress={() => setSortOrder(opt.key)}>
                <Text style={themed.optionText}>{opt.label}</Text>
                {sortOrder === opt.key ? <Feather name="check" size={18} color={colors.primary} /> : null}
              </TouchableOpacity>
            ))}

            <View style={themed.divider} />

            <Text style={themed.sectionTitle}>Bairro</Text>
            <TouchableOpacity style={themed.optionBtn} onPress={() => setBairroFilter('todos')}>
              <Text style={themed.optionText}>Todos os bairros</Text>
              {bairroFilter === 'todos' ? <Feather name="check" size={18} color={colors.primary} /> : null}
            </TouchableOpacity>

            {allBairros.map((b) => (
              <TouchableOpacity key={b} style={themed.optionBtn} onPress={() => setBairroFilter(b)}>
                <Text style={themed.optionText}>{b}</Text>
                {normStr(bairroFilter) === normStr(b) ? (
                  <Feather name="check" size={18} color={colors.primary} />
                ) : null}
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={themed.applyWrap}>
            <TouchableOpacity onPress={() => setOpenFiltros(false)} style={themed.applyBtn} activeOpacity={0.9}>
              <Text style={themed.applyText}>Aplicar</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>
    );

  return (
    <View style={themed.pageBg}>
      <View style={themed.headerWrap}>
        <View style={themed.searchBarOuter}>
          <Feather name="search" size={20} color={colors.subtext} style={{ marginLeft: 4 }} />
          <TextInput
            style={themed.searchInput}
            value={busca}
            onChangeText={setBusca}
            placeholder="Buscar por título, comentário ou bairro..."
            placeholderTextColor={colors.subtext}
            returnKeyType="search"
            blurOnSubmit={false}
            onSubmitEditing={() => {}}
          />
          {busca ? (
            <TouchableOpacity onPress={() => setBusca('')}>
              <Feather name="x" size={20} color={colors.subtext} style={{ marginLeft: 8 }} />
            </TouchableOpacity>
          ) : null}
        </View>

        <TouchableOpacity activeOpacity={0.8} onPress={() => setOpenFiltros(true)} style={themed.filtroChipBar}>
          <View style={themed.filtroChipRow}>
            <Feather name="sliders" size={18} color={colors.text} style={themed.filtroIcon} />
            <Text style={themed.filtroTextSummary}>{resumoFiltro}</Text>
          </View>
        </TouchableOpacity>
      </View>

      {bairroFilter !== 'todos' ? (
        <View style={themed.bairroPreview}>
          {bairroLoading ? (
            <View style={{ alignItems: 'center', justifyContent: 'center' }}>
              <ActivityIndicator />
              <Text style={{ color: colors.subtext, marginTop: 8 }}>
                Carregando mapa de {titleCase(bairroFilter)}…
              </Text>
            </View>
          ) : bairroError ? (
            <Text style={{ color: '#ff3b30', textAlign: 'center' }}>{bairroError}</Text>
          ) : bairroGeo?.center ? (
            <View style={{ alignItems: 'center' }}>
              <Feather name="map" size={22} color={colors.subtext} />
              <Text style={{ color: colors.subtext, marginTop: 8, textAlign: 'center' }}>
                Visualize {titleCase(bairroFilter)} no OpenStreetMap.
              </Text>
              <TouchableOpacity
                onPress={openOSM}
                style={{ marginTop: 10, backgroundColor: colors.primary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 }}
              >
                <Text style={{ color: '#fff', fontWeight: '700' }}>Abrir no OpenStreetMap</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <Text style={{ color: colors.subtext, textAlign: 'center' }}>
              Não encontramos informações deste bairro.
            </Text>
          )}
        </View>
      ) : null}

      <FlatList
        data={dadosFiltrados}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <Card item={item} />}
        showsVerticalScrollIndicator
        style={{ flex: 1 }}
        contentContainerStyle={themed.listArea}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <Text style={{ color: colors.subtext, alignSelf: 'center', marginTop: 24 }}>
            Nenhum local encontrado.
          </Text>
        }
      />

      <TouchableOpacity
        activeOpacity={0.9}
        style={themed.fab}
        onPress={() => navigation.navigate('Avaliacao')}
      >
        <Feather name="plus" size={28} color={themed.fabIconColor} />
      </TouchableOpacity>

      <BottomBar active={abaAtiva} navigation={navigation} />

      <FiltrosOverlay />
    </View>
  );
}
