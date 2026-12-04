import { EMERGENCY, PLANS, demoAccount, formatPrice, loadAccount, onAccountChange, parseRoute, routeHash, type Account, type Route } from '@eu-cuido/core';
import { useEffect, useState } from 'react';
import { BrandAvatar, BrandMark } from './components/Brand';
import { RichText } from './components/RichText';
import { AccountPage } from './AccountPage';

export function App() {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash));
  const [account, setAccount] = useState<Account | null>(() => loadAccount());
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);

  useEffect(() => onAccountChange(() => setAccount(loadAccount())), []);

  // Ao trocar de página (landing <-> cadastro/painel), começa do topo.
  useEffect(() => {
    if (route.page !== 'inicio' || !window.location.hash) window.scrollTo({ top: 0 });
  }, [route.page]);

  const navigate = (to: Route) => {
    const hash = routeHash(to);
    if (hash) window.location.hash = hash;
    else {
      // Volta à tela inicial sem deixar "#" sobrando na URL (respeita o base path do GitHub Pages).
      window.history.pushState(null, '', window.location.pathname + window.location.search);
      setRoute(to);
    }
  };

  const goHome = (message?: string) => {
    setNotice(message ?? null);
    navigate({ page: 'inicio' });
  };

  return (
    <>
      <div className="proto-banner" role="note">
        Protótipo acadêmico (FIAP · Startup One). Nenhuma mensagem real é enviada e os dados ficam só neste navegador.
      </div>
      {route.page === 'inicio' ? (
        <Landing account={account} notice={notice} onDismissNotice={() => setNotice(null)} />
      ) : (
        <AccountPage
          route={route}
          account={account}
          onAccountChange={setAccount}
          onGoHome={goHome}
          onShowPanel={() => navigate({ page: 'painel' })}
        />
      )}
    </>
  );
}

interface LandingProps {
  account: Account | null;
  notice: string | null;
  onDismissNotice: () => void;
}

function Landing({ account, notice, onDismissNotice }: LandingProps) {
  return (
    <>
      <header className="site-header">
        <a href="#top" className="brand">
          <BrandMark />
          <span className="brand-name">Eu Cuido</span>
        </a>
        <nav aria-label="Principal">
          <a href="#como-funciona">Como funciona</a>
          <a href="#diferenciais">Diferenciais</a>
          <a href="#planos">Planos</a>
          <a href="#faq">Dúvidas</a>
        </nav>
        <a className="btn primary small" href={account ? routeHash({ page: 'painel' }) : '#planos'}>
          {account ? 'Meu painel' : 'Começar'}
        </a>
      </header>
      {notice && (
        <div className="notice" role="status">
          <p>{notice}</p>
          <span className="notice-actions">
            {account && (
              <a className="btn ghost small" href={routeHash({ page: 'painel' })}>
                Ver meu painel
              </a>
            )}
            <button type="button" className="btn ghost small" onClick={onDismissNotice} aria-label="Fechar aviso">
              ✕
            </button>
          </span>
        </div>
      )}

      <main id="top">
        <section className="hero">
          <div className="hero-text">
            <p className="eyebrow">Check-in diário pelo WhatsApp para quem mora sozinho</p>
            <h1>Transforme o silêncio em um alerta organizado.</h1>
            <p className="lead">
              O Eu Cuido pergunta "está tudo bem?" no WhatsApp de quem você cuida, no horário que vocês combinarem. Se não houver resposta, lembra com
              gentileza e, se o silêncio continuar, avisa a rede de apoio em ordem, com contexto. Sem aplicativo novo e sem equipamento.
            </p>
            <div className="hero-cta">
              <a className="btn primary big" href="#planos">
                Escolher um plano
              </a>
              <a className="btn ghost big" href="simulador/">
                Ver a demonstração
              </a>
            </div>
            <p className="muted small">Para filhos e familiares que não conseguem acompanhar de perto um familiar de 60+ que mora sozinho.</p>
          </div>
          <HeroPhone />
        </section>

        <section className="evidence" aria-labelledby="ev-title">
          <h2 id="ev-title">O que ouvimos de quem cuida</h2>
          <div className="stat-grid">
            <article>
              <p className="stat">19 de 26</p>
              <p>já tiveram medo de que algo tivesse acontecido porque o familiar ficou sem responder.</p>
            </article>
            <article>
              <p className="stat">9 de 26</p>
              <p>já demoraram a descobrir que o familiar precisava de ajuda.</p>
            </article>
            <article>
              <p className="stat">21 de 26</p>
              <p>já usam o WhatsApp para saber se o familiar está bem. O canal já existe; falta a regra.</p>
            </article>
            <article>
              <p className="stat">22 de 26</p>
              <p>querem ser avisados quando o familiar pede ajuda; 19 de 26 valorizam a confirmação diária.</p>
            </article>
          </div>
          <p className="muted small center">Pesquisa exploratória com 26 pessoas de apoio, agosto/2026. Amostra pequena, por isso mostramos "n de N".</p>
        </section>

        <section id="como-funciona" className="how">
          <h2>Como funciona</h2>
          <ol className="steps">
            <li>
              <span className="step-icon">📝</span>
              <h3>Você configura no site</h3>
              <p>Cadastra quem você cuida, a rede de apoio em ordem e as regras: horário, tolerância e tempo até alertar.</p>
            </li>
            <li>
              <span className="step-icon">🤝</span>
              <h3>Ela aceita o convite</h3>
              <p>A pessoa cuidada recebe um convite no WhatsApp, vê quem pode ser avisado e só começa se aceitar. Pode parar quando quiser.</p>
            </li>
            <li>
              <span className="step-icon">💬</span>
              <h3>Check-in com um toque</h3>
              <p>"Estou bem" ou "Preciso de ajuda". Ou só escrever AJUDA, a qualquer hora, e a rede recebe na hora.</p>
            </li>
            <li>
              <span className="step-icon">🔔</span>
              <h3>Silêncio vira ação</h3>
              <p>Sem resposta: lembrete gentil, depois o contato principal, depois o próximo. Alguém confirma e o alerta é encerrado.</p>
            </li>
          </ol>

          <div className="escalation-demo">
            <h3>O escalonamento, passo a passo</h3>
            <ol className="timeline static">
              <li>
                <span className="tl-time">09:00</span>
                <span>Check-in enviado no horário escolhido.</span>
              </li>
              <li>
                <span className="tl-time">09:30</span>
                <span>Sem resposta: lembrete gentil (texto ou áudio).</span>
              </li>
              <li>
                <span className="tl-time">10:00</span>
                <span>Alerta ao contato principal, com botões "Consegui falar", "Vou ligar" e "Não consigo".</span>
              </li>
              <li>
                <span className="tl-time">10:20</span>
                <span>Sem confirmação: próximo contato da rede (um vizinho, outro familiar), com o contexto.</span>
              </li>
              <li className="tl-final">
                <span className="tl-time">depois</span>
                <span>
                  Ninguém confirmou: orientação a todos para ligar {EMERGENCY.samu} (SAMU) ou {EMERGENCY.bombeiros} (Bombeiros).
                </span>
              </li>
              <li className="tl-close">
                <span className="tl-time">✓</span>
                <span>Qualquer pessoa marca "Está tudo bem" e o incidente é encerrado e registrado como alarme falso ou real.</span>
              </li>
            </ol>
            <p className="muted small">Tempos de exemplo. Você ajusta cada etapa.</p>
          </div>
        </section>

        <section className="antifatigue">
          <h2>Feito para não virar alarme falso</h2>
          <div className="feature-grid">
            <article>
              <span className="feature-emoji">⏳</span>
              <h3>Janela de tolerância</h3>
              <p>Cada pessoa tem seu ritmo. Você define quanto esperar antes do lembrete e do alerta.</p>
            </article>
            <article>
              <span className="feature-emoji">↩️</span>
              <h3>Resposta tardia cancela</h3>
              <p>Se ela responder no meio da escalada, todos que foram avisados recebem "está tudo bem".</p>
            </article>
            <article>
              <span className="feature-emoji">⏸️</span>
              <h3>Modo pausa</h3>
              <p>Viagem, internação ou dia sem celular: pause os check-ins com um clique.</p>
            </article>
            <article>
              <span className="feature-emoji">📊</span>
              <h3>Relatório semanal</h3>
              <p>Quantos alertas houve e quantos foram falsos. Dois falsos seguidos? Sugerimos ajustar horário ou tolerância.</p>
            </article>
          </div>
        </section>

        <section id="diferenciais" className="compare">
          <h2>Por que não só o grupo da família?</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Alternativa</th>
                  <th scope="col">O que faz bem</th>
                  <th scope="col">Onde falha</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">"Bom dia" no grupo da família</th>
                  <td>Grátis, já existe.</td>
                  <td>Depende de alguém lembrar de olhar e de agir. O silêncio não vira alerta.</td>
                </tr>
                <tr>
                  <th scope="row">Teleassistência com botão</th>
                  <td>Central humana 24 h.</td>
                  <td>Exige equipamento e que a pessoa acione o botão.</td>
                </tr>
                <tr>
                  <th scope="row">Relógios e câmeras</th>
                  <td>Detecção automática.</td>
                  <td>Equipamento caro; câmeras invadem a privacidade.</td>
                </tr>
                <tr className="is-us">
                  <th scope="row">Eu Cuido</th>
                  <td>Escalonamento configurável, em cadeia, com contexto e fechamento do incidente. No WhatsApp que ela já usa.</td>
                  <td>Não detecta queda em tempo real nem tem central 24 h. Complementa, não substitui.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="limits">
          <h2>O que o Eu Cuido não faz</h2>
          <p>
            Não diagnostica, não substitui contato humano, não garante prevenção, não atende emergência e não aciona terceiros sem consentimento e regras claras.
            Em situação crítica, orientamos ligar <strong>{EMERGENCY.samu}</strong> (SAMU) ou <strong>{EMERGENCY.bombeiros}</strong> (Bombeiros).
          </p>
        </section>

        <section id="planos" className="plans">
          <h2>Planos</h2>
          <p className="center muted">Assinatura mensal por pessoa cuidada.</p>
          <div className="plan-grid">
            {PLANS.map((p) => (
              <article key={p.id} className={`plan ${p.id === 'familia' ? 'is-featured' : ''}`}>
                {p.id === 'familia' && <span className="badge">Recomendado</span>}
                <h3>{p.nome}</h3>
                <p className="price">
                  {formatPrice(p.precoMensal)}
                  <small>/mês</small>
                </p>
                <ul>
                  {p.destaques.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
                <a className={`btn ${p.id === 'familia' ? 'primary' : 'ghost'}`} href={routeHash({ page: 'cadastro', plano: p.id })}>
                  Escolher {p.nome}
                </a>
              </article>
            ))}
          </div>
          <p className="muted small center">Preços em teste no protótipo. Nenhuma cobrança é realizada.</p>
        </section>

        <section id="faq" className="faq">
          <h2>Dúvidas frequentes</h2>
          <details>
            <summary>A pessoa cuidada precisa instalar alguma coisa?</summary>
            <p>Não. Tudo acontece no WhatsApp que ela já usa. A resposta é um toque em um botão ou uma palavra como "estou bem".</p>
          </details>
          <details>
            <summary>E se ela não quiser ser "monitorada"?</summary>
            <p>
              O Eu Cuido só começa depois que ela aceita o convite. Ela vê quem pode ser avisado, escolhe o horário com você e pode escrever PARAR a qualquer
              momento. O tom é de cuidado, não de controle.
            </p>
          </details>
          <details>
            <summary>Como evitar golpes com o nome do Eu Cuido?</summary>
            <p>As mensagens saem de um número verificado. Na primeira mensagem orientamos a pessoa a só confiar neste número e nos contatos informados no cadastro.</p>
          </details>
          <details>
            <summary>E se outra pessoa responder pelo celular dela?</summary>
            <p>É um risco real que estamos testando. As perguntas variam a cada dia, e a pessoa de apoio vê o histórico de respostas.</p>
          </details>
          <details>
            <summary>Como meus dados são tratados?</summary>
            <p>Usamos só nomes e telefones necessários para as mensagens, com consentimento (LGPD). Você pode excluir tudo a qualquer momento no painel.</p>
          </details>
        </section>
      </main>

      <footer className="site-footer">
        <p>
          <BrandMark size={18} className="footer-mark" /> Eu Cuido · Protótipo acadêmico, MBA FIAP · <a href="simulador/">Simulador de conversa</a>
        </p>
      </footer>
    </>
  );
}

function HeroPhone() {
  const nome = demoAccount().pessoa.apelido;
  return (
    <div className="hero-phone" aria-hidden>
      <div className="hp-header">
        <BrandAvatar className="hp-avatar" />
        <span>
          <strong>Eu Cuido</strong>
          <small>conta verificada</small>
        </span>
      </div>
      <div className="hp-body">
        <div className="bubble in">
          <RichText text={`Bom dia, ${nome}! Passando para saber: está tudo bem por aí?`} />
          <span className="time">09:00</span>
        </div>
        <div className="mini-buttons">
          <span>😊 Estou bem</span>
          <span>🆘 Preciso de ajuda</span>
        </div>
        <div className="bubble out">
          😊 Estou bem<span className="time">09:04 ✓✓</span>
        </div>
        <div className="bubble in">
          <RichText text={`Que bom, ${nome}! Obrigado por responder. Tenha um ótimo dia. ☀️`} />
          <span className="time">09:04</span>
        </div>
      </div>
    </div>
  );
}
