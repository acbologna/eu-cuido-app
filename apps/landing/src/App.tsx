import { BUSINESS_PLAN, EMERGENCY, PLANS, demoAccount, formatPrice, loadAccount, onAccountChange, parseRoute, routeHash, type Account, type Route } from '@eu-cuido/core';
import { useEffect, useState } from 'react';
import { Logo } from './components/Logo';
import { RichText } from './components/RichText';
import { AccountPage } from './AccountPage';
import { BusinessPage } from './BusinessPage';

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
      ) : route.page === 'empresas' ? (
        <BusinessPage onGoHome={() => goHome()} />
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
          <Logo height={48} className="brand-logo" alt="Eu Cuido" />
        </a>
        <nav aria-label="Principal">
          <a href="#como-funciona">Como funciona</a>
          <a href="#diferenciais">Diferenciais</a>
          <a href="#planos">Planos</a>
          <a href={routeHash({ page: 'empresas' })}>Para empresas</a>
          <a href="#faq">Dúvidas</a>
        </nav>
        {account && (
          <a className="btn primary small" href={routeHash({ page: 'painel' })}>
            Meu painel
          </a>
        )}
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

        <section id="o-que-faz" className="presentation" aria-labelledby="pres-title">
          <h2 id="pres-title">O que o Eu Cuido faz por vocês</h2>
          <p className="center muted section-lead">
            Um serviço de cuidado à distância que funciona dentro do WhatsApp. Ele cuida da rotina de perguntar se está tudo bem e organiza quem deve agir quando
            a resposta não vem, para que ninguém dependa de lembrar de olhar o celular.
          </p>
          <div className="feature-grid">
            {FUNCOES.map((f) => (
              <article key={f.titulo}>
                <span className="feature-emoji" aria-hidden>
                  {f.emoji}
                </span>
                <h3>{f.titulo}</h3>
                <p>{f.texto}</p>
              </article>
            ))}
          </div>

          <div className="advantages">
            <h3>Principais vantagens</h3>
            <ul className="advantage-list">
              {VANTAGENS.map((v) => (
                <li key={v.titulo}>
                  <strong>{v.titulo}</strong> {v.texto}
                </li>
              ))}
            </ul>
          </div>

          <div className="scope-note" role="note">
            <h3>Um apoio, com limites claros</h3>
            <p>
              O Eu Cuido organiza o contato e o aviso à rede de apoio. Ele não diagnostica, não substitui o contato humano, não garante prevenção e não atende
              emergência. Também não avisa ninguém sem o consentimento da pessoa cuidada e sem regras combinadas no cadastro. Em situação crítica, a orientação é
              ligar <strong>{EMERGENCY.samu}</strong> (SAMU) ou <strong>{EMERGENCY.bombeiros}</strong> (Bombeiros).
            </p>
          </div>
        </section>

        <section className="evidence" aria-labelledby="ev-title">
          <h2 id="ev-title">Por que isso importa: os números oficiais</h2>
          <div className="stat-grid">
            {DADOS_OFICIAIS.map((d) => (
              <article key={d.valor}>
                <p className="stat">{d.valor}</p>
                <p>{d.texto}</p>
                <p className="stat-source">
                  Fonte:{' '}
                  <a href={d.url} target="_blank" rel="noreferrer">
                    {d.fonte}
                  </a>
                </p>
              </article>
            ))}
          </div>
          <p className="muted small center">
            Mais gente vivendo mais e sozinha, com risco real de queda: é nesse intervalo, entre o acontecido e alguém perceber, que o Eu Cuido atua.
          </p>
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

        <section id="planos" className="plans">
          <h2>Planos</h2>
          <p className="center muted">
            Para famílias, assinatura por pessoa cuidada. Para empresas, o plano Business: a empresa contrata e oferece o Eu Cuido aos clientes como serviço ou
            benefício, liberando pessoas cuidadoras que acompanham 1 ou mais pessoas.
          </p>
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
            <article className="plan is-business">
              <span className="badge business">Para empresas</span>
              <h3>{BUSINESS_PLAN.nome}</h3>
              <p className="price">{BUSINESS_PLAN.preco}</p>
              <p className="plan-summary">{BUSINESS_PLAN.resumo}</p>
              <ul>
                {BUSINESS_PLAN.destaques.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
              <a className="btn ghost" href={routeHash({ page: 'empresas' })}>
                Conhecer o Business
              </a>
            </article>
          </div>
          <p className="muted small center">
            Planos individuais: assinatura mensal por pessoa cuidada, com preços em teste no protótipo. Nenhuma cobrança é realizada.
          </p>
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
            <summary>Minha empresa pode oferecer o Eu Cuido aos clientes?</summary>
            <p>
              Sim, pelo plano Business, com preço a combinar. A empresa contrata e libera o serviço, pelos critérios dela, para pessoas cuidadoras que acompanham
              1 ou mais pessoas, como benefício aos clientes. Ou a própria equipe envia os check-ups. Em qualquer caso, quem é cuidado só entra se aceitar no
              WhatsApp. <a href={routeHash({ page: 'empresas' })}>Conheça o plano Business</a>.
            </p>
          </details>
          <details>
            <summary>Como meus dados são tratados?</summary>
            <p>Usamos só nomes e telefones necessários para as mensagens, com consentimento (LGPD). Você pode excluir tudo a qualquer momento no painel.</p>
          </details>
        </section>
      </main>

      <footer className="site-footer">
        <p>
          <Logo height={28} className="footer-logo" alt="Eu Cuido" /> Protótipo acadêmico, MBA FIAP · <a href="simulador/">Simulador de conversa</a>
        </p>
      </footer>
    </>
  );
}

const FUNCOES = [
  {
    emoji: '💬',
    titulo: 'Check-in diário pelo WhatsApp',
    texto: 'No horário combinado, uma mensagem gentil pergunta se está tudo bem. A resposta é um toque: "Estou bem" ou "Preciso de ajuda".',
  },
  {
    emoji: '🔔',
    titulo: 'Alerta em ordem para a rede de apoio',
    texto: 'Sem resposta, vem um lembrete. Se o silêncio continuar, o contato principal é avisado com contexto, depois o próximo, até alguém confirmar.',
  },
  {
    emoji: '🆘',
    titulo: 'Pedido de ajuda a qualquer hora',
    texto: 'Basta escrever AJUDA. A rede recebe na hora, com orientação para ligar 192 ou 193 se for grave.',
  },
  {
    emoji: '💊',
    titulo: 'Lembretes de remédio e consulta',
    texto: 'Avisos simples nos horários que você cadastrar, para apoiar a rotina sem complicar.',
  },
  {
    emoji: '📊',
    titulo: 'Painel e relatório para a família',
    texto: 'Histórico de respostas, resumo diário e relatório semanal com quantos alertas houve e quantos foram falsos.',
  },
  {
    emoji: '⏸️',
    titulo: 'Pausa e ajustes quando precisar',
    texto: 'Viagem ou internação? Pause os check-ins. Horário e tolerância se ajustam ao ritmo de cada pessoa.',
  },
];

const VANTAGENS = [
  { titulo: 'Sem aplicativo novo e sem equipamento.', texto: 'Funciona no WhatsApp que a pessoa já usa, sem relógio, câmera ou botão.' },
  { titulo: 'O silêncio vira ação.', texto: 'Ninguém precisa lembrar de olhar o grupo da família: a regra de quem avisar, e quando, já está combinada.' },
  { titulo: 'Respeita a autonomia.', texto: 'Só começa depois que a pessoa cuidada aceita, ela vê quem pode ser avisado e pode escrever PARAR quando quiser.' },
  { titulo: 'Feito para não virar alarme falso.', texto: 'Tolerância configurável, resposta tardia que cancela o alerta e incidente encerrado com registro.' },
  { titulo: 'Assinatura mensal simples.', texto: 'Sem compra de equipamento nem instalação. Empresas também podem oferecer o serviço aos clientes como benefício.' },
];

/** Dados públicos sobre envelhecimento, moradia sozinha e quedas (consultados em dezembro/2026). */
const DADOS_OFICIAIS = [
  {
    valor: '32,1 milhões',
    texto: 'de brasileiros têm 60 anos ou mais, 15,8% da população.',
    fonte: 'IBGE, Censo 2022 (via Agência Gov/MDHC)',
    url: 'https://agenciagov.ebc.com.br/noticias/202310/brasileiros-com-60-anos-ou-mais-superam-32-milhoes-de-pessoas-mdhc-reforca-importancia-do-cuidado-e-respeito-com-essa-faixa-etaria',
  },
  {
    valor: '5,7 milhões',
    texto: 'de pessoas com 60 anos ou mais moram sozinhas no Brasil. Elas são o maior grupo entre quem vive só.',
    fonte: 'IBGE, Censo 2022, divulgado em out/2024',
    url: 'https://istoe.com.br/mais-idosos-vivem-sozinhos-no-brasil-revela-censo-do-ibge',
  },
  {
    valor: '20,9%',
    texto: 'das pessoas com 60 anos ou mais caíram pelo menos uma vez no último ano; 39% delas caíram mais de uma vez.',
    fonte: 'ELSI-Brasil, Ministério da Saúde/Fiocruz (via Agência Gov)',
    url: 'https://agenciagov.ebc.com.br/noticias/202606/saude-lanca-cartilha-de-prevencao-de-quedas-em-pessoas-idosas',
  },
  {
    valor: '9.592',
    texto: 'mortes de idosos por quedas em 2022, quase o dobro das 4.816 registradas em 2013.',
    fonte: 'Ministério da Saúde (via BBC/Correio Braziliense)',
    url: 'https://www.correiobraziliense.com.br/mundo/2024/01/6778654-por-que-mortes-de-idosos-por-quedas-quase-dobraram-em-10-anos-no-brasil.html',
  },
];

function HeroPhone() {
  const nome = demoAccount().pessoa.apelido;
  return (
    <div className="hero-phone" aria-hidden>
      <div className="hp-header">
        <span className="hp-avatar">
          <Logo height={26} variant="simbolo" theme="claro" />
        </span>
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
