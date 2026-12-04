import { clearAccount, demoAccount, emptyAccount, formatPrice, planById, saveAccount, type Account, type Route } from '@eu-cuido/core';
import { useState } from 'react';
import { BrandMark } from './components/Brand';
import { Dashboard } from './components/Dashboard';
import { Signup } from './components/Signup';

interface Props {
  route: Exclude<Route, { page: 'inicio' }>;
  account: Account | null;
  onAccountChange: (account: Account | null) => void;
  /** Volta à tela inicial, opcionalmente com um aviso no topo. */
  onGoHome: (notice?: string) => void;
  onShowPanel: () => void;
}

/**
 * Página própria de cadastro e configuração dos alertas (e do painel, para quem já tem cadastro).
 * Abre a partir da escolha de um plano na landing; ao concluir ou desistir, volta à tela inicial.
 */
export function AccountPage({ route, account, onAccountChange, onGoHome, onShowPanel }: Props) {
  const [editing, setEditing] = useState(false);
  const plano = route.page === 'cadastro' ? route.plano : undefined;
  // Quem já tem cadastro vê o painel; quem não tem e abre o painel cai no cadastro.
  const showPanel = account !== null;

  const persist = (acc: Account) => {
    saveAccount(acc);
    onAccountChange(acc);
  };

  const giveUp = () => {
    if (!window.confirm('Desistir do cadastro? O que você preencheu até aqui não será salvo.')) return;
    onGoHome();
  };

  const complete = (acc: Account) => {
    persist(acc);
    onGoHome(`Cadastro concluído! O convite foi enviado para ${acc.pessoa.apelido || acc.pessoa.nome}, e o Eu Cuido só começa depois que ela aceitar.`);
  };

  const loadDemo = () => {
    persist(demoAccount());
    onShowPanel();
  };

  const remove = () => {
    if (!window.confirm('Excluir o cadastro e todos os dados deste navegador?')) return;
    clearAccount();
    onAccountChange(null);
    onGoHome('Cadastro e dados excluídos deste navegador.');
  };

  const plan = plano ? planById(plano) : null;
  const leave = showPanel && !editing ? () => onGoHome() : giveUp;

  return (
    <>
      <header className="site-header">
        <button type="button" className="brand brand-button" onClick={leave}>
          <BrandMark />
          <span className="brand-name">Eu Cuido</span>
        </button>
        <button type="button" className="btn ghost small push-right" onClick={leave}>
          ← Voltar ao início
        </button>
      </header>

      <main>
        <section id="cadastro" className="signup-section">
          <div className="section-head">
            <div>
              <h1 className="page-title">{showPanel ? 'Painel' : 'Cadastro e configuração dos alertas'}</h1>
              {!showPanel && plan && (
                <p className="muted small">
                  Plano escolhido: <strong>{plan.nome}</strong> ({formatPrice(plan.precoMensal)}/mês). Dá para trocar na última etapa.
                </p>
              )}
            </div>
            {!showPanel && (
              <button type="button" className="btn ghost small" onClick={loadDemo}>
                Preencher com dados de exemplo
              </button>
            )}
          </div>
          {showPanel && account && !editing ? (
            <Dashboard account={account} onChange={persist} onEditProfile={() => setEditing(true)} onDelete={remove} />
          ) : showPanel && account ? (
            <Signup
              key={`edit-${account.id}`}
              initial={account}
              onCancel={() => setEditing(false)}
              onComplete={(acc) => {
                persist(acc);
                setEditing(false);
              }}
            />
          ) : (
            <Signup key={`new-${plano ?? 'sem-plano'}`} initial={{ ...emptyAccount(), ...(plano ? { plano } : {}) }} onCancel={giveUp} cancelLabel="Desistir" onComplete={complete} />
          )}
        </section>
      </main>

      <footer className="site-footer">
        <p>
          <BrandMark size={18} className="footer-mark" /> Eu Cuido · Protótipo acadêmico, MBA FIAP
        </p>
      </footer>
    </>
  );
}
