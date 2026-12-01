import { EMERGENCY, FREQUENCIES, PROFILES, WEEKDAYS, planById, type Account, type CheckinConfig, type Errors, type ProfileId, type Weekday } from '@eu-cuido/core';
import { Field } from './Fields';

interface Props {
  account: Account;
  errors: Errors;
  onChange: (patch: Partial<Account>) => void;
}

function addMin(hhmm: string, min: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  if (!Number.isFinite(h)) return '--:--';
  const t = (h * 60 + m + min) % (24 * 60);
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

export function CheckinEditor({ account, errors, onChange }: Props) {
  const c = account.checkin;
  const set = (patch: Partial<CheckinConfig>) => onChange({ checkin: { ...c, ...patch }, perfil: 'personalizado' });

  const pickProfile = (p: ProfileId) => {
    if (p === 'personalizado') return onChange({ perfil: p });
    onChange({ perfil: p, checkin: structuredClone(PROFILES[p].checkin) });
  };

  const setFreq = (f: CheckinConfig['frequencia']) => {
    const horarios = f === '1x' ? [c.horarios[0] ?? '09:00'] : f === '2x' ? [c.horarios[0] ?? '09:00', c.horarios[1] ?? '19:00'] : c.horarios;
    set({ frequencia: f, horarios });
  };

  const toggleDay = (d: Weekday) => set({ dias: c.dias.includes(d) ? c.dias.filter((x) => x !== d) : ([...c.dias, d].sort() as Weekday[]) });
  const audioOk = planById(account.plano).id === 'familia-plus';
  const base = c.frequencia === 'atencao' ? 'T' : c.horarios[0] ?? '09:00';
  const rel = (min: number) => (c.frequencia === 'atencao' ? `T + ${min} min` : addMin(base, min));
  const rede = account.rede.length ? account.rede : [{ id: 'x', nome: 'Contato principal' }];

  return (
    <div className="checkin-editor">
      <fieldset>
        <legend>Comece por um perfil pronto</legend>
        <div className="profile-picker">
          {(Object.keys(PROFILES) as (keyof typeof PROFILES)[]).map((id) => (
            <button type="button" key={id} className={`profile ${account.perfil === id ? 'is-active' : ''}`} onClick={() => pickProfile(id)} aria-pressed={account.perfil === id}>
              <strong>{PROFILES[id].rotulo}</strong>
              <span className="small muted">{PROFILES[id].descricao}</span>
            </button>
          ))}
          <button type="button" className={`profile ${account.perfil === 'personalizado' ? 'is-active' : ''}`} onClick={() => pickProfile('personalizado')} aria-pressed={account.perfil === 'personalizado'}>
            <strong>Personalizado</strong>
            <span className="small muted">Ajuste cada etapa abaixo.</span>
          </button>
        </div>
      </fieldset>

      <fieldset>
        <legend>Frequência do check-in</legend>
        <div className="chips">
          {FREQUENCIES.map((f) => (
            <button type="button" key={f.id} className={`chip ${c.frequencia === f.id ? 'is-active' : ''}`} onClick={() => setFreq(f.id)} aria-pressed={c.frequencia === f.id}>
              {f.rotulo}
            </button>
          ))}
        </div>
        <p className="muted small">{FREQUENCIES.find((f) => f.id === c.frequencia)?.descricao} Na pesquisa não houve consenso sobre a frequência, por isso ela é configurável.</p>
      </fieldset>

      {c.frequencia !== 'atencao' && (
        <>
          <div className="grid-2">
            {c.horarios.map((h, i) => (
              <Field
                key={i}
                label={c.frequencia === '2x' ? (i === 0 ? 'Primeiro check-in' : 'Segundo check-in') : 'Horário do check-in'}
                type="time"
                value={h}
                onChange={(v) => set({ horarios: c.horarios.map((x, j) => (j === i ? v : x)) })}
                error={i === 0 ? errors['checkin.horarios'] : undefined}
                id={`ck-h-${i}`}
                hint={i === 0 ? 'Combine com a pessoa um horário em que ela costuma estar com o celular.' : undefined}
              />
            ))}
          </div>
          <fieldset className={`days ${errors['checkin.dias'] ? 'has-error' : ''}`}>
            <legend>Dias</legend>
            <div className="chips">
              {WEEKDAYS.map((w) => (
                <button type="button" key={w.dia} className={`chip day ${c.dias.includes(w.dia) ? 'is-active' : ''}`} onClick={() => toggleDay(w.dia)} aria-pressed={c.dias.includes(w.dia)} title={w.longo}>
                  {w.curto}
                </button>
              ))}
            </div>
            {errors['checkin.dias'] && <span className="field-error">{errors['checkin.dias']}</span>}
          </fieldset>
        </>
      )}

      <fieldset>
        <legend>Regras de escalonamento</legend>
        <div className="grid-3">
          <Field label="Tolerância até o lembrete (min)" type="number" min={5} value={String(c.toleranciaMin)} onChange={(v) => set({ toleranciaMin: Number(v) || 0 })} error={errors['checkin.toleranciaMin']} id="ck-tol" />
          <Field label="Alertar a rede após (min)" type="number" min={10} value={String(c.alertaAposMin)} onChange={(v) => set({ alertaAposMin: Number(v) || 0 })} error={errors['checkin.alertaAposMin']} id="ck-alert" hint="Contado a partir do check-in." />
          <Field label="Intervalo entre contatos (min)" type="number" min={5} value={String(c.intervaloContatosMin)} onChange={(v) => set({ intervaloContatosMin: Number(v) || 0 })} error={errors['checkin.intervaloContatosMin']} id="ck-int" />
        </div>
        <label className="switch-row">
          <input type="checkbox" checked={c.lembreteEmAudio && audioOk} disabled={!audioOk} onChange={(e) => set({ lembreteEmAudio: e.target.checked })} />
          <span>
            <strong>Lembrete em áudio</strong> <span className="muted small">{audioOk ? 'Uma voz gentil em vez de texto.' : 'Disponível no plano Família+.'}</span>
          </span>
        </label>
        <label className="field">
          <span className="label">Orientação final (SAMU {EMERGENCY.samu} / Bombeiros {EMERGENCY.bombeiros}) vai para</span>
          <select value={c.orientacaoFinal} onChange={(e) => set({ orientacaoFinal: e.target.value as CheckinConfig['orientacaoFinal'] })}>
            <option value="todos">Toda a rede de apoio</option>
            <option value="principal">Só o contato principal</option>
          </select>
        </label>
      </fieldset>

      <div className="timeline" aria-label="Como o escalonamento vai acontecer">
        <p className="preview-label">Como vai funcionar</p>
        <ol>
          <li>
            <span className="tl-time">{c.frequencia === 'atencao' ? 'T' : c.horarios.join(' / ')}</span>
            <span>
              <strong>Check-in</strong> no WhatsApp de {account.pessoa.apelido || 'quem você cuida'}, com botões "Estou bem" e "Preciso de ajuda".
            </span>
          </li>
          <li>
            <span className="tl-time">{rel(c.toleranciaMin)}</span>
            <span>
              Sem resposta: <strong>lembrete gentil</strong>
              {c.lembreteEmAudio && audioOk ? ' em áudio' : ''}.
            </span>
          </li>
          {rede.map((ct, i) => (
            <li key={ct.id}>
              <span className="tl-time">{rel(c.alertaAposMin + i * c.intervaloContatosMin)}</span>
              <span>
                Alerta para <strong>{ct.nome.split(' ')[0] || `contato ${i + 1}`}</strong>
                {i === 0 ? ' (principal)' : ''} com "Consegui falar", "Vou ligar", "Não consigo".
              </span>
            </li>
          ))}
          <li className="tl-final">
            <span className="tl-time">{rel(c.alertaAposMin + rede.length * c.intervaloContatosMin)}</span>
            <span>
              Ninguém confirmou: <strong>orientação para ligar {EMERGENCY.samu} / {EMERGENCY.bombeiros}</strong>. O Eu Cuido não aciona emergência.
            </span>
          </li>
          <li className="tl-close">
            <span className="tl-time">✓</span>
            <span>
              A qualquer momento: resposta da pessoa ou "Está tudo bem" de alguém da rede <strong>encerra o alerta</strong> e registra se foi alarme falso.
            </span>
          </li>
        </ol>
      </div>
    </div>
  );
}
