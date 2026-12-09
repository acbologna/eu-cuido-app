import logoEscuroUrl from '../../../../brand/eu-cuido-logo-escuro.svg';
import logoUrl from '../../../../brand/eu-cuido-logo.svg';
import simboloEscuroUrl from '../../../../brand/eu-cuido-simbolo-escuro.svg';
import simboloUrl from '../../../../brand/eu-cuido-simbolo.svg';

interface LogoProps {
  /** Altura em px. */
  height?: number;
  /** "horizontal": símbolo + nome; "simbolo": só as pessoas formando o coração com a casa. */
  variant?: 'horizontal' | 'simbolo';
  /** "auto" troca para a versão clara quando o sistema está em modo escuro; "claro" mantém a versão para fundo claro. */
  theme?: 'auto' | 'claro';
  className?: string;
  alt?: string;
}

const RATIO = { horizontal: 746 / 200, simbolo: 1 };

/** Logo do Eu Cuido: duas pessoas formando um coração com uma casa no meio. */
export function Logo({ height = 32, variant = 'horizontal', theme = 'auto', className = '', alt = '' }: LogoProps) {
  const src = variant === 'horizontal' ? logoUrl : simboloUrl;
  const dark = variant === 'horizontal' ? logoEscuroUrl : simboloEscuroUrl;
  const img = <img src={src} height={height} width={Math.round(height * RATIO[variant])} alt={alt} className={`logo ${className}`} />;
  if (theme === 'claro') return img;
  return (
    <picture>
      <source srcSet={dark} media="(prefers-color-scheme: dark)" />
      {img}
    </picture>
  );
}
