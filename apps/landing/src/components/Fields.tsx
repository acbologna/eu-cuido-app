import type { InputHTMLAttributes, ReactNode } from 'react';

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  label: string;
  error?: string;
  hint?: ReactNode;
  onChange: (value: string) => void;
}

export function Field({ label, error, hint, onChange, id, ...rest }: FieldProps) {
  const fid = id ?? `f-${label.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label htmlFor={fid}>{label}</label>
      <input id={fid} {...rest} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} aria-describedby={error ? `${fid}-err` : undefined} />
      {error ? (
        <span className="field-error" id={`${fid}-err`} role="alert">
          {error}
        </span>
      ) : hint ? (
        <span className="field-hint">{hint}</span>
      ) : null}
    </div>
  );
}

/** Máscara simples de celular brasileiro enquanto digita. */
export function maskPhone(value: string): string {
  let d = value.replace(/\D/g, '');
  if (d.startsWith('55') && d.length > 11) d = d.slice(2);
  d = d.slice(0, 11);
  if (d.length <= 2) return d ? `(${d}` : '';
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** Exibe um telefone E.164 salvo no formato da máscara. */
export function phoneForInput(value: string): string {
  return maskPhone(value.replace(/^\+55/, ''));
}
