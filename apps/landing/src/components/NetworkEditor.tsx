import { newContact, planById, toE164, type Account, type Contact, type Errors } from '@eu-cuido/core';
import { Field, maskPhone, phoneForInput } from './Fields';

interface Props {
  account: Account;
  errors: Errors;
  onChange: (rede: Contact[]) => void;
}

export function NetworkEditor({ account, errors, onChange }: Props) {
  const rede = account.rede;
  const plan = planById(account.plano);
  const set = (i: number, patch: Partial<Contact>) => onChange(rede.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  const move = (i: number, d: -1 | 1) => {
    const next = [...rede];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  const euNaRede = rede.some((c) => toE164(c.telefone) && toE164(c.telefone) === toE164(account.responsavel.telefone));

  return (
    <div className="network">
      <p className="muted small">
        A ordem define quem é chamado primeiro. O primeiro é o <strong>contato principal</strong>. Inclua quem mora perto (um vizinho, por exemplo): é quem
        consegue verificar mais rápido.
      </p>
      <ol className="network-list">
        {rede.map((c, i) => (
          <li key={c.id} className="contact-card">
            <div className="contact-order">
              <span className="order-n">{i + 1}</span>
              <button type="button" className="icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Subir">
                ▲
              </button>
              <button type="button" className="icon-btn" onClick={() => move(i, 1)} disabled={i === rede.length - 1} aria-label="Descer">
                ▼
              </button>
            </div>
            <div className="contact-fields">
              <Field label={i === 0 ? 'Nome (principal)' : 'Nome'} value={c.nome} onChange={(v) => set(i, { nome: v })} error={errors[`rede.${i}.nome`]} id={`ct-n-${i}`} />
              <Field label="WhatsApp" inputMode="tel" placeholder="(11) 98765-4321" value={phoneForInput(c.telefone)} onChange={(v) => set(i, { telefone: maskPhone(v) })} error={errors[`rede.${i}.telefone`]} id={`ct-t-${i}`} />
              <Field label="Vínculo" placeholder="Filha, vizinho..." value={c.parentesco} onChange={(v) => set(i, { parentesco: v })} error={errors[`rede.${i}.parentesco`]} id={`ct-p-${i}`} />
              <label className="switch-row compact">
                <input type="checkbox" checked={c.recebeResumo} onChange={(e) => set(i, { recebeResumo: e.target.checked })} />
                <span className="small">Recebe o resumo diário</span>
              </label>
            </div>
            <button type="button" className="icon-btn danger" onClick={() => onChange(rede.filter((_, j) => j !== i))} aria-label={`Remover ${c.nome || 'contato'}`}>
              ✕
            </button>
          </li>
        ))}
      </ol>
      {errors.rede && <p className="field-error">{errors.rede}</p>}
      {rede.length >= plan.maxContatos && <p className="notice small">O plano {plan.nome} permite até {plan.maxContatos} contatos.</p>}
      <div className="row-actions">
        <button type="button" className="btn ghost" disabled={rede.length >= plan.maxContatos} onClick={() => onChange([...rede, newContact()])}>
          + Adicionar contato
        </button>
        {!euNaRede && (
          <button
            type="button"
            className="btn ghost"
            disabled={rede.length >= plan.maxContatos}
            onClick={() => onChange([newContact({ nome: account.responsavel.nome, telefone: account.responsavel.telefone }), ...rede])}
          >
            + Eu como contato principal
          </button>
        )}
      </div>
    </div>
  );
}
