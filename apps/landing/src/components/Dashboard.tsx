import { EMERGENCY, FREQUENCIES, exportAccountJson, formatPhone, importAccountJson, planById, type Account } from '@eu-cuido/core';
import { useRef, useState } from 'react';
import { CheckinEditor } from './CheckinEditor';
import { ReminderList } from './ReminderList';

interface Props {
  account: Account;
  onChange: (account: Account) => void;
  onEditProfile: () => void;
  onDelete: () => void;
}

function toLocalInput(iso: string) {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function Dashboard({ account, onChange, onEditProfile, onDelete }: Props) {
  const plan = planById(account.plano);
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const [editCheckin, setEditCheckin] = useState(false);
  const c = account.checkin;
  const now = Date.now();
  const pausado = account.pausa && Date.parse(account.pausa.fim) > now;

  const download = () => {
    const url = URL.createObjectURL(new Blob([exportAccountJson(account)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `eu-cuido-${account.pessoa.apelido.toLowerCase().replace(/\W+/g, '-') || 'config'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importFile = async (file: File) => {
    const parsed = importAccountJson(await file.text());
    if (!parsed) return setMsg('Arquivo inválido.');
    onChange(parsed);
    setMsg('Configuração importada.');
  };

  const setPause = (dias: number, motivo: string) => {
    const inicio = new Date();
    const fim = new Date(inicio);
    fim.setDate(fim.getDate() + dias);
    fim.setHours(23, 59, 0, 0);
    onChange({ ...account, pausa: { inicio: inicio.toISOString(), fim: fim.toISOString(), motivo } });
  };

  return (
    <div className="dashboard card">
      {account.demo && <p className="notice">Dados de demonstração. Edite à vontade ou exclua e faça um cadastro novo.</p>}
      <header className="dash-head">
        <div>
          <p className="eyebrow">Painel da pessoa de apoio</p>
          <h3>
            {account.pessoa.apelido} <span className="muted">· {account.pessoa.nome}</span>
          </h3>
          <p className="muted small">
            WhatsApp {formatPhone(account.pessoa.telefone)} · Plano {plan.nome} · {account.rede.length} contato(s) na rede
          </p>
        </div>
        <div className="dash-cta">
          <a className="btn primary" href="simulador/" target="_blank" rel="noopener">
            ▶ Testar no simulador
          </a>
        </div>
      </header>

      <div className="dash-grid">
        <div>
          <section className="panel" aria-labelledby="d-ck">
            <div className="panel-head">
              <h4 id="d-ck">Check-in e escalonamento</h4>
              <button type="button" className="btn small ghost" onClick={() => setEditCheckin(!editCheckin)}>
                {editCheckin ? 'Fechar' : 'Ajustar'}
              </button>
            </div>
            {editCheckin ? (
              <CheckinEditor account={account} errors={{}} onChange={(patch) => onChange({ ...account, ...patch })} />
            ) : (
              <ul className="facts">
                <li>
                  <span>Frequência</span>
                  <strong>
                    {FREQUENCIES.find((f) => f.id === c.frequencia)?.rotulo}
                    {c.frequencia !== 'atencao' && ` · ${c.horarios.join(' e ')}`}
                  </strong>
                </li>
                <li>
                  <span>Lembrete gentil</span>
                  <strong>após {c.toleranciaMin} min</strong>
                </li>
                <li>
                  <span>Alerta à rede</span>
                  <strong>
                    após {c.alertaAposMin} min · depois a cada {c.intervaloContatosMin} min
                  </strong>
                </li>
                <li>
                  <span>Orientação final</span>
                  <strong>
                    {EMERGENCY.samu}/{EMERGENCY.bombeiros} para {c.orientacaoFinal === 'todos' ? 'toda a rede' : 'o principal'}
                  </strong>
                </li>
                <li>
                  <span>Resumo</span>
                  <strong>{account.resumo === 'diario' && plan.resumoDiario ? 'diário às 20h' : 'só quando houver problema'} + relatório semanal</strong>
                </li>
              </ul>
            )}
          </section>

          <section className="panel" aria-labelledby="d-pause">
            <h4 id="d-pause">Modo pausa</h4>
            {pausado ? (
              <p>
                ⏸️ Pausado ({account.pausa!.motivo}) até <strong>{new Date(account.pausa!.fim).toLocaleDateString('pt-BR')}</strong>.{' '}
                <button type="button" className="btn small ghost" onClick={() => onChange({ ...account, pausa: undefined })}>
                  Retomar agora
                </button>
              </p>
            ) : (
              <>
                <p className="muted small">Viagem, internação ou um dia sem celular: pause os check-ins e evite alarmes falsos.</p>
                <div className="row-actions">
                  <button type="button" className="chip" onClick={() => setPause(0, 'dia sem celular')}>
                    Hoje
                  </button>
                  <button type="button" className="chip" onClick={() => setPause(3, 'viagem')}>
                    3 dias (viagem)
                  </button>
                  <button type="button" className="chip" onClick={() => setPause(7, 'internação')}>
                    7 dias (internação)
                  </button>
                </div>
              </>
            )}
            {account.pausa && !pausado && <p className="muted small">Última pausa terminou em {toLocalInput(account.pausa.fim)}.</p>}
          </section>

          <section className="panel" aria-labelledby="d-lb">
            <h4 id="d-lb">Lembretes</h4>
            <ReminderList account={account} onChange={(lembretes) => onChange({ ...account, lembretes })} />
          </section>
        </div>

        <aside className="panel">
          <h4>Rede de apoio (ordem do alerta)</h4>
          <ol className="contacts">
            {account.rede.map((ct, i) => (
              <li key={ct.id}>
                <span className="avatar" aria-hidden>
                  {i + 1}
                </span>
                <span>
                  <strong>
                    {ct.nome}
                    {i === 0 && <span className="tag">principal</span>}
                  </strong>
                  <span className="muted small">
                    {ct.parentesco} · {formatPhone(ct.telefone)}
                  </span>
                </span>
              </li>
            ))}
          </ol>
          <p className="muted small">
            Responsável: {account.responsavel.nome} ({account.responsavel.email})
          </p>
          <div className="stack">
            <button type="button" className="btn ghost" onClick={onEditProfile}>
              Editar cadastro completo
            </button>
            <button type="button" className="btn ghost" onClick={download}>
              Exportar configuração (JSON)
            </button>
            <button type="button" className="btn ghost" onClick={() => fileRef.current?.click()}>
              Importar configuração
            </button>
            <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} />
            <button type="button" className="btn ghost danger" onClick={onDelete}>
              Excluir cadastro e dados
            </button>
            {msg && (
              <p className="small" role="status">
                {msg}
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
