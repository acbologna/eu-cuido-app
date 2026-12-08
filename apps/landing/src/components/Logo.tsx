import logoUrl from '../../../../brand/eu-cuido-logo.svg';

/** Logo do Eu Cuido (coração com sorriso). Decorativo quando acompanhado do nome em texto. */
export function Logo({ size = 32, className = '', alt = '' }: { size?: number; className?: string; alt?: string }) {
  return <img src={logoUrl} width={size} height={Math.round((size * 184) / 200)} alt={alt} className={`logo ${className}`} />;
}
