import type { ChatMessage, QuickReplyAction } from '@eu-cuido/core';
import { Fragment, useEffect, useRef, useState } from 'react';
import { Logo } from './Logo';
import { RichText } from './RichText';

interface Props {
  /** Dono do celular (ex.: "Celular de Dona Maria"). */
  owner: string;
  /** Contato exibido no topo da conversa. */
  title: string;
  subtitle: string;
  messages: ChatMessage[];
  now: number;
  onButton: (action: QuickReplyAction, messageId: string) => void;
  onSend: (text: string) => void;
  placeholder?: string;
  disabled?: boolean;
  tabs?: React.ReactNode;
}

const time = (t: number) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const dayKey = (t: number) => new Date(t).toDateString();

function dayLabel(t: number, now: number): string {
  const d = new Date(t);
  const n = new Date(now);
  const diff = Math.round((new Date(n.toDateString()).getTime() - new Date(d.toDateString()).getTime()) / 86_400_000);
  if (diff === 0) return 'HOJE';
  if (diff === 1) return 'ONTEM';
  return d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' }).toUpperCase();
}

export function Phone({ owner, title, subtitle, messages, now, onButton, onSend, placeholder = 'Mensagem', disabled, tabs }: Props) {
  const [text, setText] = useState('');
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages.length]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text);
    setText('');
  };

  return (
    <div className="phone" aria-label={owner}>
      <p className="phone-owner">{owner}</p>
      {tabs}
      <div className="device">
        <div className="statusbar">
          <span>{time(now)}</span>
          <span aria-hidden>📶 🔋</span>
        </div>
        <header className="chat-header">
          <span className="back" aria-hidden>
            ←
          </span>
          <span className="chat-avatar" aria-hidden>
            <Logo height={28} variant="simbolo" theme="claro" />
          </span>
          <span className="chat-title">
            <strong>
              {title} <span className="verified" title="Conta comercial verificada">✔</span>
            </strong>
            <small>{subtitle}</small>
          </span>
          <span className="chat-icons" aria-hidden>
            📹 📞 ⋮
          </span>
        </header>

        <div className="chat-body" ref={bodyRef} role="log" aria-live="polite">
          <div className="e2e">🔒 Simulação. Nenhuma mensagem real é enviada.</div>
          {messages.map((m, i) => {
            const newDay = i === 0 || dayKey(messages[i - 1].at) !== dayKey(m.at);
            return (
              <Fragment key={m.id}>
                {newDay && <div className="day-sep">{dayLabel(m.at, now)}</div>}
                <div className={`msg ${m.from === 'user' ? 'out' : 'in'}`}>
                  <div className="msg-bubble">
                    {m.audioSeconds ? (
                      <div className="audio">
                        <span className="play">▶</span>
                        <span className="wave" aria-hidden>
                          {Array.from({ length: 28 }, (_, k) => (
                            <i key={k} style={{ height: `${6 + ((k * 37) % 14)}px` }} />
                          ))}
                        </span>
                        <span className="dur">0:{String(m.audioSeconds).padStart(2, '0')}</span>
                        <span className="sr-only">Áudio: {m.text}</span>
                      </div>
                    ) : (
                      <RichText text={m.text} />
                    )}
                    <span className="meta">
                      {time(m.at)}
                      {m.from === 'user' && <span className="ticks"> ✓✓</span>}
                    </span>
                  </div>
                  {m.buttons && m.buttons.length > 0 && (
                    <div className="msg-buttons">
                      {m.buttons.map((b) => (
                        <button type="button" key={b.action} disabled={m.buttonsUsed || disabled} onClick={() => onButton(b.action, m.id)}>
                          {b.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </Fragment>
            );
          })}
        </div>

        <form className="composer" onSubmit={submit}>
          <span className="emoji" aria-hidden>
            🙂
          </span>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label={`Escrever como ${owner}`} disabled={disabled} />
          <button type="submit" className="send" aria-label="Enviar" disabled={disabled}>
            ➤
          </button>
        </form>
      </div>
    </div>
  );
}
