import {
  PERSON_CHAT,
  RESPONSIBLE_CHAT,
  advance,
  chatName,
  demoAccount,
  loadAccount,
  logToCsv,
  metrics,
  nextEventAt,
  onAccountChange,
  requestCheckin,
  respond,
  responsibleChatId,
  sendText,
  sendWeeklyReport,
  setPause,
  type Account,
  type LogType,
  type SimState,
} from '@eu-cuido/core';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Logo } from './components/Logo';
import { Phone } from './components/Phone';
import { initialState, SCENARIOS, type Scenario } from './scenarios';

const MIN = 60_000;

const LOG_LABEL: Record<LogType, string> = {
  'convite-enviado': 'Convite enviado',
  'optin-aceito': 'Convite aceito',
  'optin-recusado': 'Convite recusado',
  optout: 'Pediu para parar',
  'checkin-enviado': 'Check-in enviado',
  'checkin-pulado': 'Check-in pulado',
  'lembrete-checkin': 'Lembrete gentil',
  'checkin-respondido': 'Check-in respondido',
  'resposta-tardia': 'Resposta tardia',
  'incidente-aberto': 'Alerta aberto',
  'contato-alertado': 'Contato alertado',
  'contato-vai-ligar': 'Contato vai ligar',
  'contato-nao-consegue': 'Contato não consegue',
  'orientacao-final': 'Orientação 192/193',
  'incidente-encerrado': 'Alerta encerrado',
  'pedido-ajuda': 'Pedido de AJUDA',
  'lembrete-enviado': 'Lembrete de remédio/consulta',
  'lembrete-ok': 'Lembrete confirmado',
  'resumo-diario': 'Resumo diário',
  'relatorio-semanal': 'Relatório semanal',
  'sugestao-ajuste': 'Sugestão de ajuste',
  pausa: 'Modo pausa',
  'mensagem-livre': 'Mensagem livre',
};

function getAccount(forceDemo: boolean): Account {
  return (!forceDemo && loadAccount()) || demoAccount();
}

type View = 'pessoa' | 'rede' | 'painel';

export function App() {
  const [forceDemo, setForceDemo] = useState(false);
  const [account, setAccount] = useState<Account>(() => getAccount(false));
  const [sim, setSim] = useState<SimState>(() => initialState(account));
  const [chat, setChat] = useState<string>(() => account.rede[0]?.id ?? RESPONSIBLE_CHAT);
  const [seen, setSeen] = useState<Record<string, number>>({});
  const [accountChanged, setAccountChanged] = useState(false);
  const [scenario, setScenario] = useState<{ sc: Scenario; done: number } | null>(null);
  const [autoplay, setAutoplay] = useState(false);
  const [fast, setFast] = useState(false);
  const [view, setView] = useState<View>('pessoa');
  const simRef = useRef(sim);
  simRef.current = sim;

  useEffect(() => onAccountChange(() => setAccountChanged(true)), []);

  const reset = (acc: Account = account) => {
    setAccount(acc);
    setSim(initialState(acc));
    setSeen({});
    setScenario(null);
    setAutoplay(false);
    setAccountChanged(false);
    setChat(acc.rede[0]?.id ?? RESPONSIBLE_CHAT);
  };

  // Chats da rede: contatos + pessoa de apoio quando ela não está na rede.
  const redeChats = useMemo(() => {
    const ids = account.rede.map((c) => c.id);
    if (responsibleChatId(account) === RESPONSIBLE_CHAT) ids.push(RESPONSIBLE_CHAT);
    return ids;
  }, [account]);

  useEffect(() => {
    // marca como lida a conversa aberta
    setSeen((prev) => ({ ...prev, [chat]: sim.messages.filter((m) => m.chatId === chat).length }));
  }, [chat, sim.messages]);

  // tempo acelerado: 1 s real = 1 min simulado
  useEffect(() => {
    if (!fast) return;
    const id = setInterval(() => setSim((s) => advance(s, s.now + MIN)), 1000);
    return () => clearInterval(id);
  }, [fast]);

  // reprodução automática do roteiro
  useEffect(() => {
    if (!autoplay || !scenario) return;
    const steps = scenario.sc.steps(account);
    if (scenario.done >= steps.length) {
      setAutoplay(false);
      return;
    }
    const id = setTimeout(() => runStep(), 1400);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoplay, scenario]);

  const startScenario = (sc: Scenario) => {
    setSim(initialState(account));
    setSeen({});
    setScenario({ sc, done: 0 });
    setAutoplay(false);
    setFast(false);
  };

  const runStep = () => {
    if (!scenario) return;
    const steps = scenario.sc.steps(account);
    const step = steps[scenario.done];
    if (!step) return;
    const next = step.run(simRef.current);
    setSim(next);
    setScenario({ ...scenario, done: scenario.done + 1 });
    // mostra na rede a conversa que acabou de receber mensagem
    const last = next.messages.at(-1);
    if (last && last.chatId !== PERSON_CHAT) setChat(last.chatId);
  };

  const go = (to: number) => setSim((s) => advance(s, to));
  const nextEvt = nextEventAt(sim);
  const m = metrics(sim);
  const personMsgs = sim.messages.filter((x) => x.chatId === PERSON_CHAT);
  const chatMsgs = sim.messages.filter((x) => x.chatId === chat);
  const unread = (id: string) => sim.messages.filter((x) => x.chatId === id).length - (seen[id] ?? 0);
  const paused = !!sim.account.pausa && Date.parse(sim.account.pausa.fim) > sim.now;

  const downloadCsv = () => {
    const url = URL.createObjectURL(new Blob(['﻿' + logToCsv(sim)], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `eu-cuido-teste-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const togglePause = () => {
    if (paused) return setSim((s) => setPause(s, undefined));
    const fim = new Date(sim.now);
    fim.setHours(23, 59, 0, 0);
    setSim((s) => setPause(s, { inicio: new Date(s.now).toISOString(), fim: fim.toISOString(), motivo: 'dia sem celular' }));
  };

  const contato = account.rede.find((c) => c.id === chat);
  const clock = new Date(sim.now).toLocaleString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const steps = scenario?.sc.steps(account) ?? [];

  return (
    <div className="sim">
      <header className="sim-header">
        <div>
          <a className="back-link" href="../">
            ← <Logo height={36} className="back-logo" alt="Voltar ao Eu Cuido" />
          </a>
          <h1>Simulador de conversa</h1>
          <p className="muted small">
            Interface no estilo WhatsApp para demonstrações e testes com dados mockados. Sem vínculo com o WhatsApp/Meta; nada é enviado de verdade.
          </p>
        </div>
        <div className="source">
          <span className={`pill ${account.demo ? '' : 'pill-ok'}`}>{account.demo ? 'Dados de demonstração' : 'Cadastro da landing'}</span>
          <label className="small">
            <input
              type="checkbox"
              checked={forceDemo}
              onChange={(e) => {
                setForceDemo(e.target.checked);
                reset(getAccount(e.target.checked));
              }}
            />{' '}
            Forçar dados de demonstração
          </label>
        </div>
      </header>

      {accountChanged && (
        <div className="banner">
          O cadastro foi atualizado na landing.{' '}
          <button type="button" className="btn small" onClick={() => reset(getAccount(forceDemo))}>
            Reiniciar com o novo cadastro
          </button>
        </div>
      )}

      <nav className="view-tabs" aria-label="Telas">
        {(['pessoa', 'rede', 'painel'] as View[]).map((v) => (
          <button key={v} type="button" className={view === v ? 'is-active' : ''} onClick={() => setView(v)}>
            {v === 'pessoa' ? `📱 ${account.pessoa.apelido}` : v === 'rede' ? '👨‍👩‍👧 Rede de apoio' : '🎛️ Controles'}
          </button>
        ))}
      </nav>

      <main className="sim-grid">
        <section className={`col col-pessoa ${view === 'pessoa' ? 'is-visible' : ''}`}>
          <Phone
            owner={`Celular de ${account.pessoa.apelido} (pessoa cuidada)`}
            title="Eu Cuido"
            subtitle={sim.optIn === 'aceito' ? (paused ? 'em pausa' : 'conta verificada') : sim.optIn === 'pendente' ? 'convite pendente' : 'mensagens pausadas'}
            messages={personMsgs}
            now={sim.now}
            onButton={(a, id) => setSim((s) => respond(s, a, PERSON_CHAT, { messageId: id }))}
            onSend={(t) => setSim((s) => sendText(s, t, PERSON_CHAT))}
            placeholder='Ex.: "tô bem", "AJUDA", "PARAR"'
          />
        </section>

        <section className={`col col-rede ${view === 'rede' ? 'is-visible' : ''}`}>
          <Phone
            owner={`Celular de ${chatName(account, chat)} (${contato ? `${account.rede.indexOf(contato) + 1}º da rede` : 'pessoa de apoio'})`}
            title="Eu Cuido"
            subtitle={`alertas de ${account.pessoa.apelido}`}
            messages={chatMsgs}
            now={sim.now}
            onButton={(a, id) => setSim((s) => respond(s, a, chat, { messageId: id }))}
            onSend={(t) => setSim((s) => sendText(s, t, chat))}
            tabs={
              <div className="contact-tabs" role="tablist">
                {redeChats.map((id, i) => (
                  <button key={id} type="button" role="tab" aria-selected={chat === id} className={chat === id ? 'is-active' : ''} onClick={() => setChat(id)}>
                    {id === RESPONSIBLE_CHAT ? '★' : i + 1}. {chatName(account, id).split(' ')[0]}
                    {unread(id) > 0 && chat !== id && <span className="unread">{unread(id)}</span>}
                  </button>
                ))}
              </div>
            }
          />
        </section>

        <aside className={`col col-painel ${view === 'painel' ? 'is-visible' : ''}`}>
          <div className="panel">
            <h2>Relógio simulado</h2>
            <p className="clock">{clock}</p>
            <div className="btn-row">
              <button type="button" className="btn" onClick={() => go(sim.now + 5 * MIN)}>
                +5 min
              </button>
              <button type="button" className="btn" onClick={() => go(sim.now + 15 * MIN)}>
                +15 min
              </button>
              <button type="button" className="btn" onClick={() => go(sim.now + 60 * MIN)}>
                +1 h
              </button>
              <button type="button" className="btn primary" disabled={!nextEvt} onClick={() => nextEvt && go(nextEvt)} title={nextEvt ? new Date(nextEvt).toLocaleString('pt-BR') : ''}>
                ⏭ Próximo evento{nextEvt ? ` (${new Date(nextEvt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })})` : ''}
              </button>
            </div>
            <label className="switch">
              <input type="checkbox" checked={fast} onChange={(e) => setFast(e.target.checked)} /> Tempo acelerado (1 s = 1 min)
            </label>
          </div>

          <div className="panel">
            <h2>Roteiros de demonstração</h2>
            <div className="scenario-list">
              {SCENARIOS.map((sc) => (
                <button key={sc.id} type="button" className={`scenario ${scenario?.sc.id === sc.id ? 'is-active' : ''}`} onClick={() => startScenario(sc)}>
                  <strong>{sc.titulo}</strong>
                  <span className="small muted">{sc.descricao}</span>
                </button>
              ))}
            </div>
            {scenario && (
              <div className="steps">
                <p className="small">
                  <strong>Hipótese:</strong> {scenario.sc.hipotese}
                </p>
                <ol>
                  {steps.map((st, i) => (
                    <li key={i} className={i < scenario.done ? 'done' : i === scenario.done ? 'next' : ''}>
                      {st.label}
                    </li>
                  ))}
                </ol>
                <div className="btn-row">
                  <button type="button" className="btn primary" onClick={runStep} disabled={scenario.done >= steps.length}>
                    Próximo passo
                  </button>
                  <button type="button" className="btn" onClick={() => setAutoplay(!autoplay)} disabled={scenario.done >= steps.length}>
                    {autoplay ? '⏸ Pausar' : '▶ Tocar tudo'}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="panel">
            <h2>Ações da pessoa de apoio</h2>
            <div className="btn-row">
              <button type="button" className="btn" disabled={sim.optIn !== 'aceito'} onClick={() => setSim((s) => requestCheckin(s))}>
                👋 Pedir check-in agora
              </button>
              <button type="button" className="btn" onClick={togglePause}>
                {paused ? '▶ Retomar' : '⏸ Pausar hoje'}
              </button>
              <button type="button" className="btn" onClick={() => setSim((s) => sendWeeklyReport(s))}>
                📊 Relatório semanal
              </button>
            </div>
          </div>

          <div className="panel">
            <h2>Métricas do teste</h2>
            <dl className="metrics">
              <div>
                <dt>Check-ins respondidos</dt>
                <dd>
                  {m.checkinsRespondidos}/{m.checkinsEnviados}
                </dd>
              </div>
              <div>
                <dt>Alertas à rede</dt>
                <dd>{m.incidentes}</dd>
              </div>
              <div>
                <dt>Taxa de alarme falso</dt>
                <dd>{m.taxaAlarmeFalso === null ? '–' : `${m.taxaAlarmeFalso}%`}</dd>
              </div>
              <div>
                <dt>Até 1ª resposta humana</dt>
                <dd>{m.tempoMedioConfirmacaoMin === null ? '–' : `${m.tempoMedioConfirmacaoMin} min`}</dd>
              </div>
            </dl>
            <div className="btn-row">
              <button type="button" className="btn" onClick={downloadCsv} disabled={sim.log.length === 0}>
                ⬇ Exportar log (CSV)
              </button>
              <button type="button" className="btn danger" onClick={() => reset()}>
                ↺ Reiniciar
              </button>
            </div>
          </div>

          <div className="panel">
            <h2>Linha do tempo</h2>
            {sim.log.length === 0 ? (
              <p className="muted small">Nada aconteceu ainda. Aceite o convite no celular da pessoa cuidada e avance o relógio.</p>
            ) : (
              <ol className="log">
                {[...sim.log].reverse().map((l, i) => (
                  <li key={i} className={`log-${l.tipo}`}>
                    <time>{new Date(l.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</time>
                    <span>
                      <strong>{LOG_LABEL[l.tipo]}</strong> <span className="muted">· {l.detalhe}</span>
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </aside>
      </main>
    </div>
  );
}
