import {
  BUSINESS_MODES,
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
  type BusinessMode,
  type BusinessSegment,
  type BusinessSize,
  type Errors,
} from '@eu-cuido/core';
import { useState, type FormEvent } from 'react';
import { Logo } from './components/Logo';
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
const modeLabel = (id: BusinessMode) => BUSINESS_MODES.find((m) => m.id === id)?.rotulo ?? id;

/**
 * Plano Business: apresentação para empresas e cadastro de contato comercial (CRUD local).
 * O público é a empresa contratante: ela oferece o Eu Cuido como benefício a pessoas cuidadoras, pelos critérios
 * dela, e/ou cuida diretamente dos próprios clientes.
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
          <Logo height={48} className="brand-logo" alt="Eu Cuido" /> <span className="brand-tag">Business</span>
        </button>
        <button type="button" className="btn ghost small push-right" onClick={onGoHome}>
          ← Voltar ao início
        </button>
      </header>

      <main>
        <section className="business-hero">
          <p className="eyebrow">Plano {BUSINESS_PLAN.nome} · preço a combinar</p>
          <h1 className="page-title">Ofereça o Eu Cuido a quem cuida, como serviço ou benefício da sua empresa.</h1>
          <p className="lead">
            No plano Business, a empresa contrata o Eu Cuido e decide, pelos próprios critérios, quem recebe o serviço: clientes, beneficiários,
            colaboradores ou associados que cuidam de 1 ou mais pessoas que moram sozinhas. Se preferir, a própria empresa faz o papel de cuidadora e envia os
            check-ups direto aos clientes que autorizarem.
          </p>
          <button type="button" className="btn primary big" onClick={scrollToForm}>
            Quero conversar com a equipe
          </button>
        </section>

        <section className="business-how" aria-labelledby="bh-title">
          <h2 id="bh-title">Duas formas de usar, à escolha da empresa</h2>
          <div className="mode-grid">
            <article className="mode-card">
              <span className="feature-emoji" aria-hidden>
                🎁
              </span>
              <h3>Como benefício para pessoas cuidadoras</h3>
              <ol>
                <li>A empresa contrata o plano e define quem tem direito, pelos critérios dela (por exemplo, clientes de um plano, colaboradores ou associados).</li>
                <li>Cada pessoa cuidadora liberada faz o próprio cadastro e acompanha 1 ou mais pessoas, com a rede de apoio e as regras de alerta dela.</li>
                <li>Os alertas vão para a pessoa cuidadora e a rede de apoio dela. A empresa vê adesão e uso, sem acesso às conversas.</li>
              </ol>
            </article>
            <article className="mode-card">
              <span className="feature-emoji" aria-hidden>
                🏢
              </span>
              <h3>A empresa como cuidadora</h3>
              <ol>
                <li>Sua equipe define horários, tolerância e quem é avisado: um plantão, o profissional responsável e, se o cliente quiser, a família.</li>
                <li>Os check-ups saem com o nome da sua empresa para os clientes que aceitaram, com respostas de um toque.</li>
                <li>O painel mostra adesão, respostas, alertas e tempo até a primeira confirmação humana.</li>
              </ol>
            </article>
          </div>
          <div className="scope-note" role="note">
            <h3>Nas duas formas, quem é cuidado decide</h3>
            <p>
              Cada pessoa cuidada recebe um convite no WhatsApp, vê quem pode ser avisado e só começa se aceitar. Pode escrever PARAR quando quiser. A empresa não
              ativa o serviço por ela.
            </p>
          </div>
          <p className="muted small center">
            Como nos planos para famílias, o Eu Cuido não atende emergência: em situação crítica, a orientação é ligar {EMERGENCY.samu} (SAMU) ou{' '}
            {EMERGENCY.bombeiros} (Bombeiros).
          </p>
        </section>

        <section id="form-empresa" className="business-form-section" aria-labelledby="bf-title">
          <h2 id="bf-title">{editing ? `Editar dados de ${form.empresa || 'empresa'}` : 'Cadastro empresarial'}</h2>
          <p className="muted">
            Conte sobre a sua empresa e quem devemos procurar. O preço é combinado de acordo com a forma de uso e o número de pessoas atendidas.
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
                  <label htmlFor="b-clientes">Quantas pessoas cuidadas pretende atender</label>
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
              <legend>Como a empresa quer usar o Eu Cuido</legend>
              <div className="profile-picker" role="radiogroup" aria-label="Forma de uso">
                {BUSINESS_MODES.map((m) => (
                  <label key={m.id} className={`profile ${form.modalidade === m.id ? 'is-active' : ''}`}>
                    <input type="radio" name="b-modalidade" className="sr-only" checked={form.modalidade === m.id} onChange={() => set({ modalidade: m.id })} />
                    <strong>{m.rotulo}</strong>
                    <span className="muted small">{m.descricao}</span>
                  </label>
                ))}
              </div>
              {form.modalidade !== 'direto' && (
                <div className={`field ${errors.criterioElegibilidade ? 'has-error' : ''}`}>
                  <label htmlFor="b-criterio">Quem terá direito ao benefício? (opcional)</label>
                  <textarea
                    id="b-criterio"
                    rows={3}
                    maxLength={500}
                    value={form.criterioElegibilidade}
                    onChange={(e) => set({ criterioElegibilidade: e.target.value })}
                    placeholder="Ex.: clientes do plano Sênior que cuidam de um familiar de 60+ morando sozinho, até 3 pessoas cada."
                  />
                  {errors.criterioElegibilidade ? (
                    <span className="field-error">{errors.criterioElegibilidade}</span>
                  ) : (
                    <span className="field-hint">O critério é da empresa. Cada pessoa cuidadora liberada pode acompanhar 1 ou mais pessoas.</span>
                  )}
                </div>
              )}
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
                Autorizo o Eu Cuido a usar estes dados para contato comercial sobre o plano Business (LGPD). Entendo que os check-ups só serão enviados a
                pessoas que derem consentimento individual no WhatsApp.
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
                      CNPJ {l.cnpj} · {segmentLabel(l.segmento)} · {modeLabel(l.modalidade)} · {l.clientesEstimados} pessoas cuidadas
                    </span>
                    {l.criterioElegibilidade && <span className="muted small">Critério: {l.criterioElegibilidade}</span>}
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
        <p>
          <Logo height={28} className="footer-logo" alt="Eu Cuido" /> Protótipo acadêmico, MBA FIAP</p>
      </footer>
    </>
  );
}
