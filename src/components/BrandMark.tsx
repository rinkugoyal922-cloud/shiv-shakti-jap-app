import React from 'react';

export const BrandMalaEmblem: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <img
    src="/pwa-192x192.png"
    alt="शिव शक्ति जप"
    width={size}
    height={size}
    className="shrink-0 rounded-xl object-cover border shadow-xs"
    style={{
      width: size,
      height: size,
      borderColor: 'rgba(212, 160, 62, 0.55)',
    }}
  />
);

export const MeritCoinIcon: React.FC<{ size?: number }> = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true" className="shrink-0">
    <circle cx="14" cy="14" r="12.5" fill="url(#goldCoinGrad)" stroke="#C87E11" strokeWidth="1.5" />
    <circle cx="14" cy="14" r="9.5" stroke="#FFF4C2" strokeWidth="0.8" strokeOpacity="0.7" />
    <text
      x="14"
      y="18.2"
      textAnchor="middle"
      fill="#A81E0B"
      fontSize="13"
      fontWeight="700"
      fontFamily="Noto Serif Devanagari, serif"
    >
      ॐ
    </text>
    <defs>
      <radialGradient id="goldCoinGrad" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#FFE98A" />
        <stop offset="60%" stopColor="#F5B427" />
        <stop offset="100%" stopColor="#D48412" />
      </radialGradient>
    </defs>
  </svg>
);

export const MandalaBackground: React.FC = () => {
  const petals = Array.from({ length: 16 }, (_, i) => i * 22.5);
  const innerPetals = Array.from({ length: 12 }, (_, i) => i * 30);

  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      aria-hidden="true"
    >
      {/* Large subtle mandala centered behind the mala & right region */}
      <svg
        viewBox="0 0 500 500"
        className="absolute -right-24 top-1/2 -translate-y-1/2 w-[520px] h-[520px] sm:w-[680px] sm:h-[680px]"
        style={{ color: 'var(--mandala-color)', opacity: 'var(--mandala-opacity)' }}
        fill="none"
      >
        <circle cx="250" cy="250" r="230" stroke="currentColor" strokeWidth="1.2" strokeDasharray="4 6" />
        <circle cx="250" cy="250" r="198" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="250" cy="250" r="142" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="250" cy="250" r="88" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="250" cy="250" r="42" stroke="currentColor" strokeWidth="1.2" />

        {petals.map((deg) => (
          <g key={`outer-${deg}`} transform={`rotate(${deg} 250 250)`}>
            <path
              d="M250 52 C272 95 272 128 250 158 C228 128 228 95 250 52 Z"
              stroke="currentColor"
              strokeWidth="1.3"
            />
            <circle cx="250" cy="34" r="4.5" stroke="currentColor" strokeWidth="1.2" />
          </g>
        ))}

        {innerPetals.map((deg) => (
          <g key={`inner-${deg}`} transform={`rotate(${deg} 250 250)`}>
            <path
              d="M250 108 C268 140 268 175 250 206 C232 175 232 140 250 108 Z"
              stroke="currentColor"
              strokeWidth="1.2"
            />
          </g>
        ))}
      </svg>

      {/* Secondary soft mandala near bottom-left for balanced symmetry */}
      <svg
        viewBox="0 0 300 300"
        className="absolute -left-24 -bottom-16 w-[300px] h-[300px] opacity-60"
        style={{ color: 'var(--mandala-color)', opacity: 'calc(var(--mandala-opacity) * 0.7)' }}
        fill="none"
      >
        <circle cx="150" cy="150" r="130" stroke="currentColor" strokeWidth="1" strokeDasharray="3 5" />
        <circle cx="150" cy="150" r="95" stroke="currentColor" strokeWidth="1.2" />
        {innerPetals.map((deg) => (
          <g key={`bl-${deg}`} transform={`rotate(${deg} 150 150)`}>
            <path
              d="M150 25 C168 62 168 95 150 125 C132 95 132 62 150 25 Z"
              stroke="currentColor"
              strokeWidth="1"
            />
          </g>
        ))}
      </svg>
    </div>
  );
};
