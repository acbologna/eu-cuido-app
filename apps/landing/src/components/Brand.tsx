import simbolo from '../assets/simbolo-coral.svg';
import icone from '../assets/icone-app.svg';

/** Símbolo do Eu Cuido (coração com check, coral). Decorativo: o nome sempre aparece em texto ao lado. */
export function BrandMark({ size = 28, className = 'brand-mark' }: { size?: number; className?: string }) {
  return <img src={simbolo} width={size} height={size} alt="" aria-hidden className={className} />;
}

/** Ícone quadrado (fundo coral escuro), usado como foto de perfil no WhatsApp. */
export function BrandAvatar({ className }: { className?: string }) {
  return <img src={icone} alt="" aria-hidden className={className} />;
}
