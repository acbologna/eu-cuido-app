import {
  BUSINESS_PLAN,
  BUSINESS_SEGMENTS,
  BUSINESS_SIZES,
  EMERGENCY,
  deleteBusinessLead,
  emptyBusinessLead,
  formatCnpj,
  formatPhone,
  loadBusinessLeads,
  saveBusinessLead,
  type BusinessLead,
  type BusinessSegment,
  type BusinessSize,
  type Errors,
} from '@eu-cuido/core';
import { useState, type FormEvent } from 'react';
import { Field } from './components/Fields';

interface Props {
  onGoHome: () => void;
}

/** Máscara de telefone fixo ou celular com DDD enquanto digita. */
function maskAnyPhone(value: string): string {
  let d = value.replace(/\D/g, '');
  if (d.startsWith('55') && d.length > 11) d = d.slice(2);
  d = d.slice(0, 11);
  if (d.length <= 2) return d ? `(${d}` : '';
  const split = d.length === 11 ? 7 : 6;
  if (d.length <= split) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, split)}-${d.slice(split)}`;
}

function phoneForDisplay(e164: string): string {
  const mobile = formatPhone(e164);
  if (mobile !== e164) return mobile;
  return maskAnyPhone(e164.replace(/^\+55/, ''));
}

const segmentLabel = (id: BusinessSegment) => BUSINESS_SEGMENTS.find((s) => s.id === id)?.rotulo ?? id;

/**
 * Plano Business: apresentação para empresas e cadastro de contato comercial (CRUD local).
 * O público é a empresa contratante, que faz o papel de quem cuida dos próprios clientes.
 */
export function BusinessPage({ onGoHome }: Props) {
  const [leads, setLeads] = useState<BusinessLead[]>(() => loadBusinessLeads());
  const [form, setForm] = useState<BusinessLead>(emptyBusinessLead);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<string | null>(null);
  const editing = form.id !== '';
  const set = (patch: Partial<BusinessLead>) => setForm((f) => ({ ...f, ...patch }));

  const scrollToForm = () => document.getElementById('form-empresa')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const r = saveBusinessLead(form);
    if (!r.ok) {
      setErrors(r.errors);
      setStatus(null);
      return;
    }
    setErrors({});
    setLeads(loadBusinessLeads());
    setForm(emptyBusinessLead());
    setStatus(
      editing
        ? `Dados de ${r.lead.empresa} atualizados.`
        : `Recebemos o contato de ${r.lead.empresa}. No produto real, a equipe comercial procuraria ${r.lead.contatoNome} para combinar o preço.`,
    );
  };

  const edit = (lead: BusinessLead) => {
    setForm({ ...lead, cnpj: formatCnpj(lead.cnpj), telefone: phoneForDisplay(lead.telefone) });
    setErrors({});
    setStatus(null);
    scrollToForm();
  };

  const cancelEdit = () => {
    setForm(emptyBusinessLead());
    setErrors({});
  };

  const remove = (lead: BusinessLead) => {
    if (!window.confirm(`Excluir a solicitação de ${lead.empresa}?`)) return;
    deleteBusinessLead(lead.id);
    setLeads(loadBusinessLeads());
    if (form.id === lead.id) cancelEdit();
    setStatus(`Solicitação de ${lead.empresa} excluída.`);
  };

  return (
    <>
      <header className="site-header">
        <button type="button" className="brand brand-button" onClick={onGoHome}>
          <span className="brand-mark" aria-hidden>
            💚
          </span>{' '}
          Eu Cuido <span className="brand-tag">Business</span>
        </button>
        <button type="button" className="btn ghost small push-right" onClick={onGoHome}>
          ← Voltar ao início
        </button>
      </header>

      <main>
        <section className="business-hero">
          <p className="eyebrow">Plano {BUSINESS_PLAN.nome} · preço a combinar</p>
          <h1 className="page-title">Sua empresa cuidando de perto de quem mora sozinho.</h1>
          <p className="lead">
            No plano Business, quem cuida é a empresa contratante. Clínicas, operadoras de saúde, agências de cuidadores, residenciais e áreas de RH enviam
            check-ups pelo WhatsApp diretamente aos clientes que autorizarem, e a sua equipe recebe o alerta quando alguém não responde.
          </p>
          <button type="button" className="btn primary big" onClick={scrollToForm}>
            Quero conversar com a equipe
          </button>
        </section>

        <section className="business-how" aria-labelledby="bh-title">
          <h2 id="bh-title">Como funciona para empresas</h2>
          <ol className="steps">
            <li>
              <span className="step-icon">🏢</span>
              <h3>A empresa é a cuidadora</h3>
              <p>Sua equipe define horários, tolerância e quem é avisado: um plantão, o profissional responsável e, se o cliente quiser, a família.</p>
            </li>
            <li>
              <span className="step-icon">✅</span>
              <h3>O cliente autoriza</h3>
              <p>Cada cliente recebe um convite no WhatsApp, vê quem pode ser avisado e só passa a receber os check-ups se aceitar. Pode escrever PARAR quando quiser.</p>
            </li>
            <li>
              <span className="step-icon">💬</span>
              <h3>Check-ups em escala</h3>
              <p>Os check-ups saem com o nome da sua empresa, para todos os clientes que aceitaram, com respostas de um toque.</p>
            </li>
            <li>
              <span className="step-icon">📈</span>
              <h3>Painel e relatórios</h3>
              <p>Adesão, respostas, alertas e tempo até a primeira confirmação humana, por cliente e por equipe.</p>
            </li>
          </ol>
          <p className="muted small center">
            Como nos planos para famílias, o Eu Cuido não atende emergência: em situação crítica, a orientação é ligar {EMERGENCY.samu} (SAMU) ou{' '}
            {EMERGENCY.bombeiros} (Bombeiros).
          </p>
        </section>

        <section id="form-empresa" className="business-form-section" aria-labelledby="bf-title">
          <h2 id="bf-title">{editing ? `Editar dados de ${form.empresa || 'empresa'}` : 'Cadastro empresarial'}</h2>
          <p className="muted">
            Conte sobre a sua empresa e quem devemos procurar. O preço é combinado de acordo com o número de clientes e o tipo de acompanhamento.
          </p>

          {status && (
            <div className="notice" role="status">
              <p>{status}</p>
              <button type="button" className="btn ghost small" onClick={() => setStatus(null)} aria-label="Fechar aviso">
                ✕
              </button>
            </div>
          )}

          <form className="card" onSubmit={submit} noValidate>
            <fieldset>
              <legend>Empresa</legend>
              <div className="grid-2">
                <Field id="b-empresa" label="Nome da empresa" value={form.empresa} onChange={(v) => set({ empresa: v })} error={errors.empresa} autoComplete="organization" />
                <Field
                  id="b-cnpj"
                  label="CNPJ"
                  value={form.cnpj}
                  onChange={(v) => set({ cnpj: formatCnpj(v) })}
                  error={errors.cnpj}
                  inputMode="numeric"
                  placeholder="00.000.000/0000-00"
                />
              </div>
              <div className="grid-2">
                <div className="field">
                  <label htmlFor="b-segmento">Segmento</label>
                  <select id="b-segmento" value={form.segmento} onChange={(e) => set({ segmento: e.target.value as BusinessSegment })}>
                    {BUSINESS_SEGMENTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.rotulo}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="b-clientes">Quantos clientes pretende acompanhar</label>
                  <select id="b-clientes" value={form.clientesEstimados} onChange={(e) => set({ clientesEstimados: e.target.value as BusinessSize })}>
                    {BUSINESS_SIZES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <Field id="b-cidade" label="Cidade / UF (opcional)" value={form.cidade} onChange={(v) => set({ cidade: v })} autoComplete="address-level2" />
            </fieldset>

            <fieldset>
              <legend>Pessoa de contato</legend>
              <div className="grid-2">
                <Field id="b-nome" label="Nome" value={form.contatoNome} onChange={(v) => set({ contatoNome: v })} error={errors.contatoNome} autoComplete="name" />
                <Field id="b-cargo" label="Cargo" value={form.cargo} onChange={(v) => set({ cargo: v })} error={errors.cargo} autoComplete="organization-title" />
              </div>
              <div className="grid-2">
                <Field id="b-email" label="E-mail corporativo" type="email" value={form.email} onChange={(v) => set({ email: v })} error={errors.email} autoComplete="email" />
                <Field
                  id="b-telefone"
                  label="Telefone ou WhatsApp"
                  type="tel"
                  value={form.telefone}
                  onChange={(v) => set({ telefone: maskAnyPhone(v) })}
                  error={errors.telefone}
                  autoComplete="tel"
                  placeholder="(11) 3456-7890"
                />
              </div>
              <div className={`field ${errors.mensagem ? 'has-error' : ''}`}>
                <label htmlFor="b-mensagem">Como imagina usar o Eu Cuido? (opcional)</label>
                <textarea
                  id="b-mensagem"
                  rows={4}
                  maxLength={1000}
                  value={form.mensagem}
                  onChange={(e) => set({ mensagem: e.target.value })}
                  placeholder="Ex.: acompanhar pacientes em alta hospitalar que moram sozinhos."
                />
                {errors.mensagem && <span className="field-error">{errors.mensagem}</span>}
              </div>
            </fieldset>

            <label className={`switch-row consent ${errors.consentimentoLGPD ? 'has-error' : ''}`}>
              <input type="checkbox" checked={form.consentimentoLGPD} onChange={(e) => set({ consentimentoLGPD: e.target.checked })} />
              <span>
                Autorizo o Eu Cuido a usar estes dados para contato comercial sobre o plano Business (LGPD). Entendo que os check-ups só serão enviados aos clientes
                que derem consentimento individual no WhatsApp.
              </span>
            </label>
            {errors.consentimentoLGPD && (
              <p className="field-error" role="alert">
                {errors.consentimentoLGPD}
              </p>
            )}
            {errors.geral && (
              <p className="field-error" role="alert">
                {errors.geral}
              </p>
            )}

            <div className="row-actions">
              {editing && (
                <button type="button" className="btn ghost" onClick={cancelEdit}>
                  Cancelar edição
                </button>
              )}
              <button type="submit" className="btn primary">
                {editing ? 'Salvar alterações' : 'Enviar contato'}
              </button>
            </div>
          </form>
        </section>

        {leads.length > 0 && (
          <section className="business-leads" aria-labelledby="bl-title">
            <h2 id="bl-title">Solicitações enviadas deste navegador</h2>
            <p className="muted small">Protótipo: os dados ficam só neste navegador e ninguém é contatado de verdade.</p>
            <ul className="lead-list">
              {leads.map((l) => (
                <li key={l.id} className="lead-card">
                  <div className="lead-main">
                    <strong>{l.empresa}</strong>
                    <span className="muted small">
                      CNPJ {l.cnpj} · {segmentLabel(l.segmento)} · {l.clientesEstimados} clientes
                    </span>
                    <span className="small">
                      {l.contatoNome} ({l.cargo}) · {l.email} · {phoneForDisplay(l.telefone)}
                    </span>
                    <span className="muted small">
                      Enviado em {new Date(l.criadoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                      {l.atualizadoEm !== l.criadoEm ? ' · editado' : ''}
                    </span>
                  </div>
                  <div className="row-actions">
                    <button type="button" className="btn ghost small" onClick={() => edit(l)}>
                      Editar
                    </button>
                    <button type="button" className="btn ghost small danger" onClick={() => remove(l)}>
                      Excluir
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>

      <footer className="site-footer">
        <p>💚 Eu Cuido · Protótipo acadêmico, MBA FIAP</p>
      </footer>
    </>
  );
}
