import { Audio } from 'expo-av';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Modal,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';

// ── dias da semana ────────────────────────────────────────────────────────────
const DIAS = [
  { id: 'seg', nome: 'Segunda', emoji: '🟠' },
  { id: 'ter', nome: 'Terça',   emoji: '🟡' },
  { id: 'qua', nome: 'Quarta',  emoji: '🟢' },
  { id: 'qui', nome: 'Quinta',  emoji: '🔵' },
  { id: 'sex', nome: 'Sexta',   emoji: '🟣' },
  { id: 'sab', nome: 'Sábado',  emoji: '🔴' },
  { id: 'dom', nome: 'Domingo', emoji: '⚪' },
];

// ── sugestões ─────────────────────────────────────────────────────────────────
const SUGESTOES = [
  'Supino Reto','Supino Inclin.','Crucifixo','Crossover',
  'Agachamento','Leg Press','Cadeira Ext.','Cadeira Flex.',
  'Rosca Direta','Rosca Martelo','Rosca Scott','Tríceps Corda',
  'Tríceps Testa','Puxada Alta','Remada Curvada','Remada Unilat.',
  'Desenvolvimento','Elevação Lat.','Elevação Front.','Prancha',
  'Abdominal','Oblíquo','Stiff','Hip Thrust','Afundo','Panturrilha',
];

const GRUPOS      = ['Peito','Pernas','Bíceps','Costas','Ombros','Abdômen','Tríceps','Glúteos'];
const DIFICULDADES = ['Fácil','Médio','Difícil'];
const CORES       = ['#FF6B35','#E63946','#2EC4B6','#9B5DE5','#F7B731','#26C485','#4361EE','#F72585'];
const IMAGENS     = [
  'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&q=80',
  'https://images.unsplash.com/photo-1574680096145-d05b474e2155?w=400&q=80',
  'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=400&q=80',
  'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=400&q=80',
  'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=400&q=80',
  'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=400&q=80',
];

const MOTIVACIONAIS = [
  'Seu corpo pode aguentar quase tudo. É a sua mente que você precisa convencer.',
  'A dor que você sente hoje é a força que você terá amanhã.',
  'Transforme o "eu não consigo" em "eu vou tentar".',
  'Não espere por um momento perfeito. Faça do momento a sua oportunidade.',
  'O sucesso começa com a autodisciplina. Sua jornada começa agora!',
  'Cada treino é um passo em direção à sua melhor versão.',
  'Supere seus limites, um dia de cada vez.',
  'A consistência é a chave. Mantenha o foco!',
];

// ── helpers ───────────────────────────────────────────────────────────────────
const corAleatoria  = () => CORES[Math.floor(Math.random() * CORES.length)];
const imagemAleatoria = () => IMAGENS[Math.floor(Math.random() * IMAGENS.length)];

// ── estado inicial dos treinos (vazio por dia) ────────────────────────────────
const treinosIniciais = {};
DIAS.forEach((d) => { treinosIniciais[d.id] = []; });

// ═════════════════════════════════════════════════════════════════════════════
export default function App() {
  // Lógica de dia atual e motivação
  const diasSemana = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
  const hojeId = diasSemana[new Date().getDay()];
  const [fraseMotivacional] = useState(MOTIVACIONAIS[Math.floor(Math.random() * MOTIVACIONAIS.length)]);

  // navegação
  const [tela, setTela]   = useState('home');   // home | dias | lista | treino
  const [diaAtivo, setDiaAtivo] = useState(null);

  // usuário
  const [nomeAluno, setNomeAluno] = useState('');
  const [nomeTemp,  setNomeTemp]  = useState('');

  // treinos por dia  { seg: [...], ter: [...], ... }
  const [treinos, setTreinos] = useState(treinosIniciais);

  // exercício aberto
  const [exercicioAtivo,  setExercicioAtivo]  = useState(null);
  const [treinoIniciado,  setTreinoIniciado]  = useState(false);
  const [serieAtual,      setSerieAtual]      = useState(1);

  // seleção múltipla
  const [modoSelecao,    setModoSelecao]    = useState(false);
  const [selecionados,   setSelecionados]   = useState([]);

  // modal adicionar
  const [modalVisivel,   setModalVisivel]   = useState(false);
  const [novoNome,       setNovoNome]       = useState('');
  const [novoGrupo,      setNovoGrupo]      = useState('Peito');
  const [novaSeries,     setNovaSeries]     = useState('3x10');
  const [novoDescanso,   setNovoDescanso]   = useState(60);
  const [novaDific,      setNovaDific]      = useState('Médio');
  const [sugestoesFilt,  setSugestoesFilt]  = useState([]);

  // timer
  const [timerAtivo,    setTimerAtivo]    = useState(false);
  const [timerSeg,      setTimerSeg]      = useState(0);
  const timerRef  = useRef(null);
  const soundRef  = useRef(null);

  // ── timer logic ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (timerAtivo && timerSeg > 0) {
      timerRef.current = setTimeout(() => setTimerSeg((s) => s - 1), 1000);
    } else if (timerAtivo && timerSeg === 0) {
      setTimerAtivo(false);
      tocarSom();
    }
    return () => clearTimeout(timerRef.current);
  }, [timerAtivo, timerSeg]);

  async function tocarSom() {
    try {
      await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });
      const { sound } = await Audio.Sound.createAsync(
        { uri: 'https://www.soundjay.com/buttons/sounds/beep-07a.mp3' },
        { shouldPlay: true }
      );
      soundRef.current = sound;
    } catch (_) {}
    Vibration.vibrate([0, 400, 200, 400, 200, 400]);
  }

  function iniciarTimer(seg) { clearTimeout(timerRef.current); setTimerSeg(seg); setTimerAtivo(true); }
  function pararTimer()      { clearTimeout(timerRef.current); setTimerAtivo(false); }

  // ── adicionar exercício ──────────────────────────────────────────────────────
  function adicionarExercicio() {
    if (!novoNome.trim()) { Alert.alert('Atenção', 'Digite o nome do exercício!'); return; }
    const novo = {
      id: Date.now().toString(),
      nome: novoNome.trim(),
      grupo: novoGrupo,
      series: novaSeries,
      descanso: `${novoDescanso}s`,
      descansoSeg: novoDescanso,
      imagem: imagemAleatoria(),
      descricao: `Execute ${novoNome.trim()} com foco na contração muscular e boa postura durante todo o movimento.`,
      dificuldade: novaDific,
      cor: corAleatoria(),
    };
    setTreinos((prev) => ({ ...prev, [diaAtivo]: [...prev[diaAtivo], novo] }));
    fecharModal();
  }

  function fecharModal() {
    setModalVisivel(false); setNovoNome(''); setNovoGrupo('Peito');
    setNovaSeries('3x10'); setNovoDescanso(60); setNovaDific('Médio');
    setSugestoesFilt([]);
  }

  function filtrarSugestoes(texto) {
    setNovoNome(texto);
    setSugestoesFilt(
      texto.length >= 2
        ? SUGESTOES.filter((s) => s.toLowerCase().includes(texto.toLowerCase())).slice(0, 4)
        : []
    );
  }

  // ── exclusão múltipla ────────────────────────────────────────────────────────
  function toggleSelecao(id) {
    setSelecionados((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function excluirSelecionados() {
    Alert.alert(
      'Excluir exercícios',
      `Deseja excluir ${selecionados.length} exercício(s)?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir', style: 'destructive',
          onPress: () => {
            setTreinos((prev) => ({
              ...prev,
              [diaAtivo]: prev[diaAtivo].filter((e) => !selecionados.includes(e.id)),
            }));
            setSelecionados([]);
            setModoSelecao(false);
          },
        },
      ]
    );
  }

  function cancelarSelecao() { setSelecionados([]); setModoSelecao(false); }

  // ═══════════════════════════════════════════════════════════════════════════
  // TELA HOME
  // ═══════════════════════════════════════════════════════════════════════════
  if (tela === 'home') return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#090A12" />
      <ScrollView contentContainerStyle={s.homeContainer}>
        <View style={s.logoBox}>
          <Text style={s.logoIcon}>💪</Text>
          <Text style={s.logoTitle}>FIT<Text style={s.logoAccent}>ZONE</Text></Text>
          <Text style={s.logoSub}>Seu aplicativo de treino</Text>
        </View>

        <View style={s.card}>
          <Text style={s.label}>👤  Como devemos te chamar?</Text>
          <TextInput
            style={s.input} placeholder="Digite seu nome aqui..."
            placeholderTextColor="#555" value={nomeTemp}
            onChangeText={setNomeTemp} maxLength={30}
          />
        </View>

        <View style={s.card}>
          <Text style={s.label}>🎓  Grupo 2 — Turma de App</Text>
          <View style={s.row}>
            {['Miguel','Cauã','Pedro'].map((m) => (
              <View key={m} style={s.membroTag}>
                <Text style={s.membroText}>{m}</Text>
              </View>
            ))}
          </View>
        </View>

        <TouchableOpacity
          style={[s.btnPrimario, !nomeTemp.trim() && s.btnOff]}
          onPress={() => {
            if (!nomeTemp.trim()) { Alert.alert('Atenção','Insira seu nome!'); return; }
            setNomeAluno(nomeTemp.trim()); setTela('dias');
          }}
        >
          <Text style={s.btnTxt}>ENTRAR NO APP  →</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // TELA DIAS DA SEMANA
  // ═══════════════════════════════════════════════════════════════════════════
  if (tela === 'dias') return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#090A12" />

      <View style={s.header}>
        <TouchableOpacity onPress={() => setTela('home')}>
          <Text style={s.voltar}>← Voltar</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle}>Olá, {nomeAluno}! 💪</Text>
          <Text style={s.headerSub}>{fraseMotivacional}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={s.diasContainer}>
        {DIAS.map((dia) => {
          const qtd = treinos[dia.id].length;
          const gruposDoDia = [...new Set(treinos[dia.id].map(t => t.grupo))];
          const resumoGrupos = gruposDoDia.length > 0 ? gruposDoDia.join(", ") : "Nenhum exercício";
          const isHoje = dia.id === hojeId;
          return (
            <TouchableOpacity
              key={dia.id}
              style={[s.diaCard, isHoje && s.diaCardHoje]}
              onPress={() => { setDiaAtivo(dia.id); setModoSelecao(false); setSelecionados([]); setTela('lista'); }}
              activeOpacity={0.85}
            >
              <Text style={s.diaEmoji}>{dia.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={s.diaNome}>{dia.nome}</Text>
                <Text style={s.diaQtd}>{resumoGrupos}</Text>
              </View>
              <Text style={s.diaSetinha}>›</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // TELA LISTA DO DIA
  // ═══════════════════════════════════════════════════════════════════════════
  if (tela === 'lista') {
    const diaInfo   = DIAS.find((d) => d.id === diaAtivo);
    const lista     = treinos[diaAtivo] || [];

    const DifTag = ({ nivel }) => {
      const c = { Fácil:'#26C485', Médio:'#F7B731', Difícil:'#E63946' };
      return (
        <View style={[s.difTag, { backgroundColor: c[nivel]+'30', borderColor: c[nivel] }]}>
          <Text style={[s.difTxt, { color: c[nivel] }]}>{nivel}</Text>
        </View>
      );
    };

    const renderItem = ({ item }) => {
      const sel = selecionados.includes(item.id);
      return (
        <TouchableOpacity
          style={[s.exercicioCard, sel && s.exercicioCardSel]}
          onPress={() => {
            if (modoSelecao) { toggleSelecao(item.id); return; }
            setExercicioAtivo(item); setTela('treino');
            setTreinoIniciado(false); setSerieAtual(1); pararTimer();
          }}
          onLongPress={() => { setModoSelecao(true); toggleSelecao(item.id); }}
          activeOpacity={0.88}
        >
          {modoSelecao && (
            <View style={[s.checkbox, sel && s.checkboxSel]}>
              {sel && <Text style={s.checkmark}>✓</Text>}
            </View>
          )}
          <Image source={{ uri: item.imagem }} style={s.exercicioImg} resizeMode="cover" />
          <View style={[s.exercicioBadge, { backgroundColor: item.cor }]}>
            <Text style={s.badgeTxt}>{item.grupo}</Text>
          </View>
          <View style={s.exercicioInfo}>
            <Text style={s.exercicioNome}>{item.nome}</Text>
            <View style={s.exercicioMeta}>
              <Text style={s.metaTxt}>🔁 {item.series}</Text>
              <Text style={s.metaTxt}>⏱ {item.descanso}</Text>
              <DifTag nivel={item.dificuldade} />
            </View>
          </View>
        </TouchableOpacity>
      );
    };

    return (
      <SafeAreaView style={s.safe}>
        <StatusBar barStyle="light-content" backgroundColor="#090A12" />

        <View style={s.header}>
          <TouchableOpacity onPress={() => { cancelarSelecao(); setTela('dias'); }}>
            <Text style={s.voltar}>← Dias</Text>
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={s.headerTitle}>{diaInfo?.emoji} {diaInfo?.nome}</Text>
            <Text style={s.headerSub}>{lista.length} exercício{lista.length !== 1 ? 's' : ''}</Text>
          </View>

          {modoSelecao ? (
            <View style={s.row}>
              <TouchableOpacity style={s.btnExcluir} onPress={excluirSelecionados} disabled={selecionados.length === 0}>
                <Text style={s.btnExcluirTxt}>🗑 Excluir ({selecionados.length})</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.btnCancelarSel} onPress={cancelarSelecao}>
                <Text style={s.btnCancelarSelTxt}>✕</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={s.btnAdicionar} onPress={() => setModalVisivel(true)}>
              <Text style={s.btnAdicionarTxt}>+ Novo</Text>
            </TouchableOpacity>
          )}
        </View>

        {lista.length === 0 ? (
          <View style={s.vazio}>
            <Text style={s.vazioEmoji}>🏋️</Text>
            <Text style={s.vazioTxt}>Nenhum exercício ainda</Text>
            <Text style={s.vazioSub}>Toque em "+ Novo" para adicionar</Text>
          </View>
        ) : (
          <FlatList
            data={lista}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={s.listaPad}
            showsVerticalScrollIndicator={false}
          />
        )}

        {modoSelecao && lista.length > 0 && (
          <TouchableOpacity
            style={s.btnSelecionarTodos}
            onPress={() => setSelecionados(
              selecionados.length === lista.length ? [] : lista.map((e) => e.id)
            )}
          >
            <Text style={s.btnSelecionarTodosTxt}>
              {selecionados.length === lista.length ? 'Desmarcar todos' : 'Selecionar todos'}
            </Text>
          </TouchableOpacity>
        )}

        {/* MODAL ADICIONAR */}
        <Modal visible={modalVisivel} animationType="slide" transparent>
          <View style={s.modalOverlay}>
            <ScrollView>
              <View style={s.modalBox}>
                <Text style={s.modalTitulo}>➕  Novo Exercício</Text>

                <Text style={s.modalLabel}>Nome (máx. 15 caracteres)</Text>
                <TextInput
                  style={s.input} placeholder="Ex: Supino Reto"
                  placeholderTextColor="#555" value={novoNome}
                  onChangeText={filtrarSugestoes} maxLength={15}
                />
                {sugestoesFilt.length > 0 && (
                  <View style={s.sugestoesBox}>
                    {sugestoesFilt.map((sg) => (
                      <TouchableOpacity key={sg} style={s.sugestaoItem}
                        onPress={() => { setNovoNome(sg.slice(0,15)); setSugestoesFilt([]); }}>
                        <Text style={s.sugestaoTxt}>{sg}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                <Text style={[s.modalLabel,{marginTop:12}]}>Grupo muscular</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom:12}}>
                  {GRUPOS.map((g) => (
                    <TouchableOpacity key={g} style={[s.chip, novoGrupo===g && s.chipSel]} onPress={()=>setNovoGrupo(g)}>
                      <Text style={[s.chipTxt, novoGrupo===g && s.chipTxtSel]}>{g}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <Text style={s.modalLabel}>Séries</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom:12}}>
                  {['3x8','3x10','3x12','4x8','4x10','4x12','5x5'].map((sv) => (
                    <TouchableOpacity key={sv} style={[s.chip, novaSeries===sv && s.chipSel]} onPress={()=>setNovaSeries(sv)}>
                      <Text style={[s.chipTxt, novaSeries===sv && s.chipTxtSel]}>{sv}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <Text style={s.modalLabel}>Descanso entre séries</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom:12}}>
                  {[30,45,60,90,120].map((sg) => (
                    <TouchableOpacity key={sg} style={[s.chip, novoDescanso===sg && s.chipSel]} onPress={()=>setNovoDescanso(sg)}>
                      <Text style={[s.chipTxt, novoDescanso===sg && s.chipTxtSel]}>{sg}s</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <Text style={s.modalLabel}>Dificuldade</Text>
                <View style={[s.row,{marginBottom:24,flexWrap:'wrap',gap:8}]}>
                  {DIFICULDADES.map((d) => (
                    <TouchableOpacity key={d} style={[s.chip, novaDific===d && s.chipSel]} onPress={()=>setNovaDific(d)}>
                      <Text style={[s.chipTxt, novaDific===d && s.chipTxtSel]}>{d}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={s.row}>
                  <TouchableOpacity style={[s.modalBtn, s.modalBtnSecundario]} onPress={fecharModal}>
                    <Text style={s.modalBtnSecundarioTxt}>Cancelar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[s.modalBtn, s.modalBtnPrimario]} onPress={adicionarExercicio}>
                    <Text style={s.btnTxt}>Salvar ✓</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>
          </View>
        </Modal>
      </SafeAreaView>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // TELA TREINO
  // ═══════════════════════════════════════════════════════════════════════════
  if (tela === 'treino' && exercicioAtivo) {
    const totalSeries    = parseInt(exercicioAtivo.series.split('x')[0], 10) || 3;
    const descansoSeg    = exercicioAtivo.descansoSeg || 60;
    const timerPorc      = timerSeg / descansoSeg;
    const timerCor       = timerSeg > descansoSeg * 0.5 ? '#26C485' : timerSeg > descansoSeg * 0.2 ? '#F7B731' : '#E63946';

    return (
      <SafeAreaView style={s.safe}>
        <StatusBar barStyle="light-content" backgroundColor="#090A12" />
        <ScrollView contentContainerStyle={s.treinoContainer}>

          <View style={s.heroBox}>
            <Image source={{uri:exercicioAtivo.imagem}} style={s.heroImg} resizeMode="cover" />
            <View style={s.heroOverlay} />
            <TouchableOpacity style={s.voltarHero} onPress={()=>{setTela('lista');pararTimer();}}>
              <Text style={s.voltar}>← Lista</Text>
            </TouchableOpacity>
            <View style={s.heroTexto}>
              <View style={[s.grupoBadge,{backgroundColor:exercicioAtivo.cor}]}>
                <Text style={s.badgeTxt}>{exercicioAtivo.grupo}</Text>
              </View>
              <Text style={s.heroNome}>{exercicioAtivo.nome}</Text>
            </View>
          </View>

          <View style={s.infoRow}>
            {[{icon:'🔁',label:'Séries',val:exercicioAtivo.series},{icon:'⏱',label:'Descanso',val:exercicioAtivo.descanso},{icon:'📊',label:'Nível',val:exercicioAtivo.dificuldade}].map((i)=>(
              <View key={i.label} style={s.infoCard}>
                <Text style={s.infoIcon}>{i.icon}</Text>
                <Text style={s.infoValue}>{i.val}</Text>
                <Text style={s.infoLabel}>{i.label}</Text>
              </View>
            ))}
          </View>

          <View style={[s.card,{marginHorizontal:16}]}>
            <Text style={s.label}>📋  Como executar</Text>
            <Text style={s.descricaoTxt}>{exercicioAtivo.descricao}</Text>
          </View>

          {/* TIMER */}
          <View style={[s.card,{marginHorizontal:16,marginTop:16,alignItems:'center'}]}>
            <Text style={s.label}>⏳  Timer de Descanso</Text>
            <View style={[s.timerCirc,{borderColor:timerAtivo?timerCor:'#333'}]}>
              <Text style={[s.timerNum,{color:timerAtivo?timerCor:'#555'}]}>
                {timerAtivo||timerSeg>0?timerSeg:descansoSeg}
              </Text>
              <Text style={s.timerLabel}>seg</Text>
            </View>
            {timerAtivo&&(
              <View style={s.timerBarFundo}>
                <View style={[s.timerBarFill,{width:`${Math.max(timerPorc*100,0)}%`,backgroundColor:timerCor}]}/>
              </View>
            )}
            <View style={[s.row,{gap:12}]}>
              <TouchableOpacity style={[s.timerBtn,{backgroundColor:timerAtivo?'#333':exercicioAtivo.cor}]}
                onPress={()=>timerAtivo?pararTimer():iniciarTimer(timerSeg>0?timerSeg:descansoSeg)}>
                <Text style={s.btnTxt}>{timerAtivo?'⏸ Pausar':'▶ Iniciar'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[s.timerBtn,{backgroundColor:'#2A2A2A'}]}
                onPress={()=>{pararTimer();setTimerSeg(descansoSeg);}}>
                <Text style={s.btnTxt}>↺ Reset</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* PROGRESSO */}
          {treinoIniciado&&(
            <View style={[s.card,{marginHorizontal:16,marginTop:16}]}>
              <Text style={s.label}>⚡  Progresso do treino</Text>
              <View style={[s.row,{gap:10,marginBottom:12,flexWrap:'wrap'}]}>
                {Array.from({length:totalSeries}).map((_,i)=>(
                  <View key={i} style={[s.serieDot, i<serieAtual-1&&s.serieDotFeita, i===serieAtual-1&&s.serieDotAtiva]}>
                    <Text style={s.serieDotTxt}>{i+1}</Text>
                  </View>
                ))}
              </View>
              <Text style={s.progressoTxt}>
                {serieAtual<=totalSeries?`Série ${serieAtual} de ${totalSeries}`:'✅  Treino concluído!'}
              </Text>
            </View>
          )}

          {/* BOTÕES */}
          {!treinoIniciado?(
            <TouchableOpacity style={[s.btnPrimario,{marginHorizontal:16,marginTop:16,backgroundColor:exercicioAtivo.cor}]}
              onPress={()=>setTreinoIniciado(true)}>
              <Text style={s.btnTxt}>▶  INICIAR TREINO</Text>
            </TouchableOpacity>
          ):serieAtual<=totalSeries?(
            <TouchableOpacity style={[s.btnPrimario,{marginHorizontal:16,marginTop:16,backgroundColor:exercicioAtivo.cor}]}
              onPress={()=>{setSerieAtual((sv)=>sv+1);if(serieAtual<totalSeries)iniciarTimer(descansoSeg);}}>
              <Text style={s.btnTxt}>✓  COMPLETAR SÉRIE {serieAtual}</Text>
            </TouchableOpacity>
          ):(
            <TouchableOpacity style={[s.btnPrimario,{marginHorizontal:16,marginTop:16,backgroundColor:'#26C485'}]}
              onPress={()=>{setTela('lista');setTreinoIniciado(false);setSerieAtual(1);pararTimer();}}>
              <Text style={s.btnTxt}>🎉  VER OUTROS EXERCÍCIOS</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return null;
}

// ── estilos ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#090A12' },

  // HOME
  homeContainer: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 42,
    paddingBottom: 32,
    gap: 18,
    justifyContent: 'center',
    backgroundColor: '#090A12',
  },
  logoBox: {
    alignItems: 'center',
    marginBottom: 12,
    paddingVertical: 22,
    paddingHorizontal: 18,
    borderRadius: 28,
    backgroundColor: '#111522',
    borderWidth: 1,
    borderColor: '#232A3D',
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 10,
  },
  logoIcon: {
    fontSize: 58,
    marginBottom: 10,
  },
  logoTitle: {
    fontSize: 44,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 5,
  },
  logoAccent: { color: '#FF7A3D' },
  logoSub: {
    fontSize: 13,
    color: '#98A2B3',
    marginTop: 8,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    fontWeight: '700',
  },

  // COMUNS
  card: {
    backgroundColor: '#121826',
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: '#253044',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 7,
  },
  label: {
    fontSize: 12,
    fontWeight: '900',
    color: '#CBD5E1',
    marginBottom: 12,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: '#0B1020',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2B354A',
    color: '#FFFFFF',
    fontSize: 16,
    paddingHorizontal: 17,
    paddingVertical: 15,
    fontWeight: '600',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  membroTag: {
    backgroundColor: '#FF6B351C',
    borderRadius: 999,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#FF8A55',
  },
  membroText: { color: '#FFB088', fontWeight: '900', fontSize: 14 },
  btnPrimario: {
    backgroundColor: '#FF6B35',
    borderRadius: 18,
    paddingVertical: 18,
    alignItems: 'center',
    marginTop: 6,
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  btnOff: { opacity: 0.42 },
  btnTxt: { color: '#FFFFFF', fontWeight: '900', fontSize: 15, letterSpacing: 1.1 },

  // HEADER
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 16,
    backgroundColor: '#0C111D',
    borderBottomWidth: 1,
    borderBottomColor: '#20283A',
  },
  voltar: { color: '#FF8A55', fontWeight: '900', fontSize: 14 },
  headerTitle: { fontSize: 20, fontWeight: '900', color: '#FFFFFF', letterSpacing: 0.2 },
  headerSub: { fontSize: 14, color: '#B0BCCF', marginTop: 4, fontWeight: '600' },

  // DIAS
  diasContainer: {
    padding: 18,
    paddingBottom: 28,
    gap: 14,
  },
  diaCard: {
    backgroundColor: '#121826',
    borderRadius: 22,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#263146',
    minHeight: 88,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 6,
  },
  diaCardHoje: {
    borderColor: '#FF8A55',
    borderWidth: 2,
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  diaEmoji: {
    fontSize: 28,
    marginRight: 15,
    width: 50,
    height: 50,
    borderRadius: 25,
    textAlign: 'center',
    textAlignVertical: 'center',
    backgroundColor: '#060910',
    overflow: 'hidden',
    lineHeight: 50,
  },
  diaNome: { fontSize: 19, fontWeight: '900', color: '#FFFFFF' },
  diaQtd: { fontSize: 12, color: '#7D89A0', marginTop: 4, fontWeight: '600' },
  diaSetinha: { fontSize: 24, color: '#556677', fontWeight: '900' },

  // LISTA
  btnAdicionar: {
    backgroundColor: '#FF6B35',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 5,
  },
  btnAdicionarTxt: { color: '#FFFFFF', fontWeight: '900', fontSize: 14 },
  btnExcluir: {
    backgroundColor: '#E6394624',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: '#FF6370',
  },
  btnExcluirTxt: { color: '#FF7A85', fontWeight: '900', fontSize: 12 },
  btnCancelarSel: {
    backgroundColor: '#20283A',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  btnCancelarSelTxt: { color: '#E2E8F0', fontWeight: '900', fontSize: 14 },
  btnSelecionarTodos: {
    margin: 16,
    backgroundColor: '#172033',
    borderRadius: 18,
    paddingVertical: 15,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2B354A',
  },
  btnSelecionarTodosTxt: { color: '#FFFFFF', fontWeight: '900', fontSize: 14 },
  listaPad: { padding: 18, gap: 18, paddingBottom: 28 },
  exercicioCard: {
    backgroundColor: '#121826',
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#263146',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.24,
    shadowRadius: 18,
    elevation: 8,
  },
  exercicioCardSel: { borderColor: '#FF8A55', borderWidth: 2, transform: [{ scale: 0.99 }] },
  exercicioImg: { width: '100%', height: 190, backgroundColor: '#0B1020' },
  exercicioBadge: {
    position: 'absolute',
    top: 14,
    right: 14,
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: '#FFFFFF55',
  },
  badgeTxt: { color: '#FFFFFF', fontWeight: '900', fontSize: 11, letterSpacing: 0.7, textTransform: 'uppercase' },
  exercicioInfo: { padding: 18 },
  exercicioNome: { fontSize: 21, fontWeight: '900', color: '#FFFFFF', marginBottom: 12, letterSpacing: 0.2 },
  exercicioMeta: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  metaTxt: {
    color: '#D1D5DB',
    fontSize: 13,
    fontWeight: '800',
    backgroundColor: '#0B1020',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  difTag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1 },
  difTxt: { fontSize: 12, fontWeight: '900' },
  checkbox: {
    position: 'absolute',
    top: 12,
    left: 12,
    zIndex: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: '#94A3B8',
    backgroundColor: '#0B1020',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSel: { backgroundColor: '#FF6B35', borderColor: '#FFB088' },
  checkmark: { color: '#FFFFFF', fontWeight: '900', fontSize: 16 },
  vazio: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, paddingTop: 86 },
  vazioEmoji: { fontSize: 66, marginBottom: 16, opacity: 0.9 },
  vazioTxt: { fontSize: 22, fontWeight: '900', color: '#CBD5E1', textAlign: 'center' },
  vazioSub: { fontSize: 14, color: '#7D89A0', marginTop: 8, textAlign: 'center', fontWeight: '600' },

  // MODAL
  modalOverlay: { flex: 1, backgroundColor: 'rgba(3, 6, 18, 0.88)', justifyContent: 'flex-end' },
  modalBox: {
    backgroundColor: '#111827',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 24,
    paddingBottom: 48,
    borderWidth: 1,
    borderColor: '#263146',
  },
  modalTitulo: { fontSize: 23, fontWeight: '900', color: '#FFFFFF', marginBottom: 22, letterSpacing: 0.2 },
  modalLabel: {
    fontSize: 12,
    fontWeight: '900',
    color: '#CBD5E1',
    marginBottom: 9,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  modalBtn: { flex: 1, borderRadius: 17, paddingVertical: 16, alignItems: 'center' },
  modalBtnSecundario: { backgroundColor: '#20283A', borderWidth: 1, borderColor: '#334155' },
  modalBtnSecundarioTxt: { color: '#CBD5E1', fontWeight: '900', fontSize: 15 },
  modalBtnPrimario: {
    backgroundColor: '#FF6B35',
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  sugestoesBox: {
    backgroundColor: '#0B1020',
    borderRadius: 16,
    marginTop: 6,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#2B354A',
    overflow: 'hidden',
  },
  sugestaoItem: { paddingHorizontal: 16, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: '#20283A' },
  sugestaoTxt: { color: '#F8FAFC', fontSize: 14, fontWeight: '700' },
  chip: {
    backgroundColor: '#20283A',
    borderRadius: 999,
    paddingHorizontal: 15,
    paddingVertical: 9,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  chipSel: { backgroundColor: '#FF6B3524', borderColor: '#FF8A55' },
  chipTxt: { color: '#CBD5E1', fontWeight: '800', fontSize: 13 },
  chipTxtSel: { color: '#FFB088' },

  // TREINO / TIMER
  treinoContainer: { paddingBottom: 44, backgroundColor: '#090A12' },
  heroBox: {
    height: 305,
    position: 'relative',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#0B1020',
  },
  heroImg: { width: '100%', height: '100%' },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(5, 8, 18, 0.58)' },
  voltarHero: {
    position: 'absolute',
    top: 18,
    left: 16,
    backgroundColor: 'rgba(9, 10, 18, 0.74)',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#FFFFFF22',
  },
  heroTexto: { position: 'absolute', bottom: 24, left: 20, right: 20 },
  grupoBadge: {
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
    alignSelf: 'flex-start',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#FFFFFF55',
  },
  heroNome: { fontSize: 33, fontWeight: '900', color: '#FFFFFF', letterSpacing: 0.3, lineHeight: 39 },
  infoRow: { flexDirection: 'row', marginHorizontal: 16, marginTop: 18, marginBottom: 16, gap: 10 },
  infoCard: {
    flex: 1,
    backgroundColor: '#121826',
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#263146',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 5,
  },
  infoIcon: { fontSize: 24, marginBottom: 6 },
  infoValue: { fontSize: 15, fontWeight: '900', color: '#FFFFFF', textAlign: 'center' },
  infoLabel: { fontSize: 11, color: '#8B98AA', marginTop: 3, fontWeight: '800', textTransform: 'uppercase' },
  descricaoTxt: { color: '#D7DEE9', fontSize: 15, lineHeight: 23, fontWeight: '500' },
  timerCirc: {
    width: 138,
    height: 138,
    borderRadius: 69,
    borderWidth: 5,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 14,
    backgroundColor: '#0B1020',
  },
  timerNum: { fontSize: 46, fontWeight: '900' },
  timerLabel: { fontSize: 13, color: '#8B98AA', marginTop: -4, fontWeight: '800' },
  timerBarFundo: { width: '100%', height: 8, backgroundColor: '#20283A', borderRadius: 999, marginBottom: 18, overflow: 'hidden' },
  timerBarFill: { height: '100%', borderRadius: 999 },
  timerBtn: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 4,
  },
  serieDot: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#20283A',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#334155',
  },
  serieDotTxt: { color: '#FFFFFF', fontWeight: '900', fontSize: 16 },
  serieDotFeita: { backgroundColor: '#26C485', borderColor: '#5EEAD4' },
  serieDotAtiva: { borderColor: '#FF8A55', borderWidth: 2, backgroundColor: '#FF6B3524' },
  progressoTxt: { color: '#CBD5E1', fontSize: 14, fontWeight: '800', textAlign: 'center' },
});
