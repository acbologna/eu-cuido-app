import {
  PLANS,
  formatPrice,
  hasErrors,
  toE164,
  validateAccount,
  validateCheckin,
  validateContact,
  validatePerson,
  validateResponsible,
  type Account,
  type Errors,
} from '@eu-cuido/core';
import { useState } from 'react';
import { CheckinEditor } from './CheckinEditor';
import { Field, maskPhone, phoneForInput } from './Fields';
import { NetworkEditor } from './NetworkEditor';
import { ReminderList } from './ReminderList';

const STEPS = ['Você', 'Quem você cuida', 'Rede de apoio', 'Check-in e alertas', 'Lembretes', 'Plano'] as const;

interface Props {
  initial: Account;
  onComplete: (account: Account) => void;
  onCancel?: () => void;
  /** Texto do botão de saída na primeira etapa. */
  cancelLabel?: string;
}

const prefixed = (p: string, e: Errors): Errors => Object.fromEntries(Object.entries(e).map(([k, v]) => [`${p}.${k}`, v]));

export function Signup({ initial, onComplete, onCancel, cancelLabel = 'Cancelar' }: Props) {
  const [acc, setAcc] = useState<Account>(initial);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const update = (patch: Partial<Account>) => setAcc((prev) => ({ ...prev, ...patch }));

  const stepErrors = (n: number): Errors => {
    switch (n) {
      case 0:
        return validateResponsible(acc.responsavel);
      case 1:
        return prefixed('pessoa', validatePerson(acc.pessoa));
      case 2: {
        const e: Errors = {};
        acc.rede.forEach((c, i) => Object.assign(e, prefixed(`rede.${i}`, validateContact(c))));
        if (acc.rede.length === 0) e.rede = 'Cadastre pelo menos um contato. Ele recebe o alerta se não houver resposta.';
        return e;
      }
      case 3:
        return prefixed('checkin', validateCheckin(acc.checkin));
      case 4:
        return {};
      default:
        return validateAccount(acc);
    }
  };

  const go = (n: number) => {
    setStep(n);
    setErrors({});
    document.getElementById('cadastro')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const next = () => {
    const e = stepErrors(step);
    setErrors(e);
    if (hasErrors(e)) return;
    if (step < STEPS.length - 1) go(step + 1);
    else onComplete(normalize(acc));
  };

  const apelido = acc.pessoa.apelido || 'a pessoa';

  return (
    <div className="signup card">
      <ol className="stepper" aria-label="Etapas do cadastro">
        {STEPS.map((s, i) => (
          <li key={s} className={i === step ? 'is-current' : i < step ? 'is-done' : ''} aria-current={i === step ? 'step' : undefined}>
            <button type="button" onClick={() => i < step && go(i)} disabled={i > step}>
              <span className="step-n">{i < step ? '✓' : i + 1}</span>
              <span className="step-label">{s}</span>
            </button>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <section aria-labelledby="st0">
          <h3 id="st0">Seus dados</h3>
          <p className="muted">Você é a pessoa de apoio: assina, configura e acompanha.</p>
          <Field label="Seu nome" autoComplete="name" value={acc.responsavel.nome} onChange={(v) => update({ responsavel: { ...acc.responsavel, nome: v } })} error={errors.nome} />
          <div className="grid-2">
            <Field label="E-mail" type="email" autoComplete="email" value={acc.responsavel.email} onChange={(v) => update({ responsavel: { ...acc.responsavel, email: v } })} error={errors.email} />
            <Field
              label="Seu WhatsApp"
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="(11) 98765-4321"
              value={phoneForInput(acc.responsavel.telefone)}
              onChange={(v) => update({ responsavel: { ...acc.responsavel, telefone: maskPhone(v) } })}
              error={errors.telefone}
            />
          </div>
        </section>
      )}

      {step === 1 && (
        <section aria-labelledby="st1">
          <h3 id="st1">Quem mora sozinho e vai receber o check-in</h3>
          <div className="grid-2">
            <Field label="Nome completo" value={acc.pessoa.nome} onChange={(v) => update({ pessoa: { ...acc.pessoa, nome: v } })} error={errors['pessoa.nome']} />
            <Field label="Como gosta de ser chamada" placeholder="Ex.: Dona Maria, Seu José" value={acc.pessoa.apelido} onChange={(v) => update({ pessoa: { ...acc.pessoa, apelido: v } })} error={errors['pessoa.apelido']} />
          </div>
          <div className="grid-2">
            <Field
              label="WhatsApp dela(e)"
              inputMode="tel"
              placeholder="(31) 91234-5678"
              value={phoneForInput(acc.pessoa.telefone)}
              onChange={(v) => update({ pessoa: { ...acc.pessoa, telefone: maskPhone(v) } })}
              error={errors['pessoa.telefone']}
            />
            <Field
              label="Idade (opcional)"
              type="number"
              min={0}
              max={120}
              value={acc.pessoa.idade?.toString() ?? ''}
              onChange={(v) => update({ pessoa: { ...acc.pessoa, idade: v ? Number(v) : undefined } })}
              error={errors['pessoa.idade']}
            />
          </div>
          <div className="tip">
            <strong>Antes de ativar, converse com {apelido}.</strong> Na nossa pesquisa, a maior resistência esperada é achar "desnecessário", não gostar de
            tecnologia ou de se sentir monitorada. Sugestão de conversa: <em>"não é vigilância, é cuidado"</em>. Ela vai receber um convite no WhatsApp e só
            começa se aceitar. Pode parar quando quiser.
            <label className="switch-row compact">
              <input type="checkbox" checked={acc.conversouComPessoa} onChange={(e) => update({ conversouComPessoa: e.target.checked })} />
              <span className="small">Já conversei com {apelido} sobre o Eu Cuido</span>
            </label>
          </div>
        </section>
      )}

      {step === 2 && (
        <section aria-labelledby="st2">
          <h3 id="st2">Rede de apoio</h3>
          <NetworkEditor account={acc} errors={errors} onChange={(rede) => update({ rede })} />
        </section>
      )}

      {step === 3 && (
        <section aria-labelledby="st3">
          <h3 id="st3">Check-in e regras de alerta</h3>
          <CheckinEditor account={acc} errors={errors} onChange={update} />
        </section>
      )}

      {step === 4 && (
        <section aria-labelledby="st4">
          <h3 id="st4">Lembretes de remédio e consulta (opcional)</h3>
          <ReminderList account={acc} onChange={(lembretes) => update({ lembretes })} />
        </section>
      )}

      {step === 5 && (
        <section aria-labelledby="st5">
          <h3 id="st5">Plano e confirmação</h3>
          <div className="plan-picker">
            {PLANS.map((p) => (
              <label key={p.id} className={`plan-option ${acc.plano === p.id ? 'is-active' : ''}`}>
                <input type="radio" name="plano" value={p.id} checked={acc.plano === p.id} onChange={() => update({ plano: p.id })} />
                <strong>{p.nome}</strong>
                <span>{formatPrice(p.precoMensal)}/mês</span>
                <span className="muted small">
                  até {p.maxContatos} contatos · {p.resumoDiario ? 'resumo diário' : 'relatório semanal'}
                </span>
              </label>
            ))}
          </div>
          <p className="muted small">Protótipo: nenhuma cobrança é feita. Os preços estão em teste.</p>
          {errors.plano && <p className="field-error">{errors.plano}</p>}

          <fieldset>
            <legend>Resumo para a família</legend>
            <div className="chips">
              <button type="button" className={`chip ${acc.resumo === 'diario' ? 'is-active' : ''}`} onClick={() => update({ resumo: 'diario' })}>
                Resumo diário (20h)
              </button>
              <button type="button" className={`chip ${acc.resumo === 'so-problemas' ? 'is-active' : ''}`} onClick={() => update({ resumo: 'so-problemas' })}>
                Só quando houver problema
              </button>
            </div>
          </fieldset>

          <div className="review">
            <p>
              <strong>{acc.pessoa.apelido}</strong> vai receber um convite no WhatsApp {phoneForInput(acc.pessoa.telefone)}.{' '}
              {acc.checkin.frequencia === 'atencao' ? 'Sem check-in diário (só em atenção).' : `Depois do aceite, check-in às ${acc.checkin.horarios.join(' e ')}.`} Sem resposta, avisamos{' '}
              <strong>{acc.rede.map((c) => c.nome.split(' ')[0]).join(' → ')}</strong>, nessa ordem.
            </p>
          </div>

          <label className={`consent ${errors.consentimentoLGPD ? 'has-error' : ''}`}>
            <input type="checkbox" checked={acc.consentimentoLGPD} onChange={(e) => update({ consentimentoLGPD: e.target.checked })} />
            <span>
              Tenho autorização de {apelido} e dos contatos da rede para usar nomes e telefones no envio das mensagens, conforme a LGPD. Entendo que o Eu Cuido
              não diagnostica, não substitui contato humano e não atende emergências.
            </span>
          </label>
          {errors.consentimentoLGPD && <p className="field-error">{errors.consentimentoLGPD}</p>}
        </section>
      )}

      <div className="wizard-actions">
        {step > 0 ? (
          <button type="button" className="btn ghost" onClick={() => go(step - 1)}>
            ← Voltar
          </button>
        ) : onCancel ? (
          <button type="button" className="btn ghost" onClick={onCancel}>
            {cancelLabel}
          </button>
        ) : (
          <span />
        )}
        <button type="button" className="btn primary" onClick={next}>
          {step === STEPS.length - 1 ? 'Concluir e enviar convite' : step === 4 && acc.lembretes.length === 0 ? 'Pular →' : 'Continuar →'}
        </button>
      </div>
    </div>
  );
}

function normalize(acc: Account): Account {
  return {
    ...acc,
    responsavel: { nome: acc.responsavel.nome.trim(), email: acc.responsavel.email.trim(), telefone: toE164(acc.responsavel.telefone) },
    pessoa: { ...acc.pessoa, nome: acc.pessoa.nome.trim(), apelido: acc.pessoa.apelido.trim(), telefone: toE164(acc.pessoa.telefone) },
    rede: acc.rede.map((c) => ({ ...c, nome: c.nome.trim(), parentesco: c.parentesco.trim(), telefone: toE164(c.telefone) })),
    demo: false,
  };
}
