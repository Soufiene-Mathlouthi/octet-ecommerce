// Illustrations produit (pas d'image en base) et icônes d'interface, en SVG inline
type P = { className?: string };

export const ProductIcon = ({ category, className }: { category?: string; className?: string }) => {
  if (category === 'Tablette') {
    return (
      <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
        <rect x="30" y="14" width="60" height="92" rx="9" fill="#111827" />
        <rect x="35" y="21" width="50" height="76" rx="3" fill="url(#gt)" />
        <circle cx="60" cy="101" r="2" fill="#475569" />
        <defs><linearGradient id="gt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#E0A100" /><stop offset="1" stopColor="#C55221" /></linearGradient></defs>
      </svg>
    );
  }
  if (category === 'Fourniture') {
    return (
      <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
        <rect x="8" y="52" width="76" height="34" rx="5" fill="#111827" />
        {[0, 1, 2].map(r => [0, 1, 2, 3, 4, 5, 6].map(c => (
          <rect key={`${r}-${c}`} x={13 + c * 10} y={57 + r * 8} width="7" height="5" rx="1" fill={r === 2 && c > 1 && c < 5 ? '#334155' : '#475569'} />
        )))}
        <rect x="92" y="50" width="22" height="36" rx="11" fill="#C55221" />
        <line x1="103" y1="52" x2="103" y2="64" stroke="#F6EEDC" strokeWidth="2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <rect x="14" y="20" width="92" height="60" rx="5" fill="#111827" />
      <rect x="19" y="25" width="82" height="50" rx="2" fill="url(#gp)" />
      <path d="M50 80h20l4 14H46z" fill="#334155" />
      <rect x="36" y="94" width="48" height="5" rx="2.5" fill="#111827" />
      <defs><linearGradient id="gp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#E0A100" /><stop offset="1" stopColor="#C55221" /></linearGradient></defs>
    </svg>
  );
};

export const CartIcon = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="9" cy="20" r="1.4" /><circle cx="18" cy="20" r="1.4" />
    <path d="M2 3h3l2.6 12.4a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.5L22 7H6" />
  </svg>
);

export const SearchIcon = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
  </svg>
);

export const UserIcon = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" />
  </svg>
);

export const BoxIcon = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
    <path d="M21 8 12 3 3 8v8l9 5 9-5z" /><path d="m3 8 9 5 9-5M12 13v8" />
  </svg>
);

export const ShieldIcon = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
    <path d="M12 3 4 6v6c0 5 3.4 8.3 8 9 4.6-.7 8-4 8-9V6z" /><path d="m9 12 2 2 4-4" strokeLinecap="round" />
  </svg>
);

export const TruckIcon = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
    <path d="M2 6h12v10H2zM14 10h4l3 3v3h-7z" /><circle cx="6" cy="18" r="2" /><circle cx="17" cy="18" r="2" />
  </svg>
);

export const HeadsetIcon = ({ className }: P) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M4 14v-2a8 8 0 0 1 16 0v2" /><rect x="3" y="14" width="4" height="6" rx="1.5" /><rect x="17" y="14" width="4" height="6" rx="1.5" />
  </svg>
);
