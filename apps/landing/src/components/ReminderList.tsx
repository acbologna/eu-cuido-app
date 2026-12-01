import { REMINDER_TYPES, WEEKDAYS, newReminder, planById, validateReminder, type Account, type Reminder, type ReminderType, type Weekday } from '@eu-cuido/core';
import { useState } from 'react';
import { Field } from './Fields';

interface Props {
  account: Account;
  onChange: (lembretes: Reminder[]) => void;
}

export function ReminderList({ account, onChange }: Props) {
  const [editing, setEditing] = useState<Reminder | null>(null);
  const [tried, setTried] = useState(false);
  const plan = planById(account.plano);
  const atLimit = account.lembretes.length >= plan.maxLembretes;

  if (editing) {
    const e = validateReminder(editing);
    const set = (p: Partial<Reminder>) => setEditing({ ...editing, ...p });
    const toggle = (d: Weekday) => set({ dias: editing.dias.includes(d) ? editing.dias.filter((x) => x !== d) : ([...editing.dias, d].sort() as Weekday[]) });
    const save = () => {
      setTried(true);
      if (Object.keys(e).length) return;
      onChange(account.lembretes.some((r) => r.id === editing.id) ? account.lembretes.map((r) => (r.id === editing.id ? editing : r)) : [...account.lembretes, editing]);
      setEditing(null);
      setTried(false);
    };
    return (
      <div className="reminder-editor card-inner">
        <div className="chips">
          {(Object.keys(REMINDER_TYPES) as ReminderType[]).map((t) => (
            <button type="button" key={t} className={`chip ${editing.tipo === t ? 'is-active' : ''}`} onClick={() => set({ tipo: t })}>
              {REMINDER_TYPES[t].emoji} {REMINDER_TYPES[t].rotulo}
            </button>
          ))}
        </div>
        <div className="grid-2">
          <Field label="Nome" value={editing.titulo} onChange={(v) => set({ titulo: v })} error={tried ? e.titulo : undefined} id="lb-t" />
          <Field label="Horário" type="time" value={editing.horario} onChange={(v) => set({ horario: v })} error={tried ? e.horario : undefined} id="lb-h" />
        </div>
        <Field label="Detalhe (opcional)" value={editing.detalhe ?? ''} onChange={(v) => set({ detalhe: v || undefined })} placeholder="Ex.: 1 comprimido em jejum" id="lb-d" />
        <div className="chips">
          {WEEKDAYS.map((w) => (
            <button type="button" key={w.dia} className={`chip day ${editing.dias.includes(w.dia) ? 'is-active' : ''}`} onClick={() => toggle(w.dia)} title={w.longo}>
              {w.curto}
            </button>
          ))}
        </div>
        {tried && e.dias && <p className="field-error">{e.dias}</p>}
        <div className="actions">
          <button type="button" className="btn ghost" onClick={() => setEditing(null)}>
            Cancelar
          </button>
          <button type="button" className="btn primary" onClick={save}>
            Salvar lembrete
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="reminders">
      {account.lembretes.length === 0 ? (
        <p className="muted small">Nenhum lembrete. Eles são opcionais: o coração do Eu Cuido é o check-in.</p>
      ) : (
        <ul className="alerts">
          {[...account.lembretes]
            .sort((a, b) => a.horario.localeCompare(b.horario))
            .map((r) => (
              <li key={r.id} className={`alert-item ${r.ativo ? '' : 'is-off'}`}>
                <span className="alert-emoji" aria-hidden>
                  {REMINDER_TYPES[r.tipo].emoji}
                </span>
                <div className="alert-main">
                  <strong>{r.titulo}</strong>
                  <span className="muted small">
                    {r.horario} · {r.dias.length === 7 ? 'todos os dias' : r.dias.map((d) => WEEKDAYS[d].curto).join(', ')}
                  </span>
                </div>
                <label className="toggle" title={r.ativo ? 'Desativar' : 'Ativar'}>
                  <input type="checkbox" checked={r.ativo} onChange={(ev) => onChange(account.lembretes.map((x) => (x.id === r.id ? { ...x, ativo: ev.target.checked } : x)))} />
                  <span className="sr-only">Ativo</span>
                </label>
                <button type="button" className="btn small ghost" onClick={() => setEditing(r)}>
                  Editar
                </button>
                <button type="button" className="btn small ghost danger" onClick={() => onChange(account.lembretes.filter((x) => x.id !== r.id))}>
                  Excluir
                </button>
              </li>
            ))}
        </ul>
      )}
      <div className="row-actions">
        {(Object.keys(REMINDER_TYPES) as ReminderType[]).map((t) => (
          <button key={t} type="button" className="chip" disabled={atLimit} onClick={() => setEditing(newReminder(t))}>
            + {REMINDER_TYPES[t].emoji} {REMINDER_TYPES[t].rotulo}
          </button>
        ))}
      </div>
      {atLimit && <p className="notice small">O plano {plan.nome} permite até {plan.maxLembretes} lembretes.</p>}
    </div>
  );
}
