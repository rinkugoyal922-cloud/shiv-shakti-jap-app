import React, { useId } from 'react';
import { MalaType } from '../types';

interface MalaBeadArtProps {
  malaType: MalaType;
}

/**
 * High-craft botanical, floral, seed, spice, and sacred-nut bead illustrations
 * rendered inside each circular bead so all 13 new malas look naturally rich,
 * tactile, and unmistakably distinct at both small (30px) and large (108px) sizes.
 */
export const MalaBeadArt: React.FC<MalaBeadArtProps> = ({ malaType }) => {
  const uid = useId().replace(/:/g, '');

  switch (malaType) {
    /* 1. पीपल माला (Peepal Mala) — Heart-shaped sacred Peepal leaf with elongated drip-tip & golden veins */
    case 'peepal':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full pointer-events-none" aria-hidden="true">
          <defs>
            <radialGradient id={`pp-bg-${uid}`} cx="34%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#7cc754" />
              <stop offset="52%" stopColor="#2e7323" />
              <stop offset="100%" stopColor="#12360e" />
            </radialGradient>
            <linearGradient id={`pp-leaf-${uid}`} x1="20%" y1="12%" x2="80%" y2="90%">
              <stop offset="0%" stopColor="#a7e66b" />
              <stop offset="48%" stopColor="#469632" />
              <stop offset="100%" stopColor="#1c4f15" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="50" fill={`url(#pp-bg-${uid})`} />
          {/* Subtle wood/foliage grain rings */}
          <circle cx="50" cy="50" r="42" fill="none" stroke="#b6eb85" strokeOpacity="0.16" strokeWidth="1.2" />
          {/* Heart-shaped Peepal leaf with iconic tapered tail */}
          <path
            d="M50 16 C35 12, 18 24, 21 43 C23 58, 37 68, 46 77 C48.5 80, 50 86, 51 90 C52 84, 54 79, 57 76 C66 67, 78 57, 79 42 C81 24, 65 12, 50 16 Z"
            fill={`url(#pp-leaf-${uid})`}
            stroke="#d9f5a8"
            strokeOpacity="0.45"
            strokeWidth="1.3"
          />
          {/* Stem & luminous midrib */}
          <path d="M50 11 L50 84" stroke="#e4f8b8" strokeOpacity="0.72" strokeWidth="1.8" strokeLinecap="round" />
          {/* Delicate radiating Peepal lateral veins */}
          <g stroke="#dcf4aa" strokeOpacity="0.52" strokeWidth="1.15" strokeLinecap="round" fill="none">
            <path d="M50 30 Q37 28 28 36" />
            <path d="M50 30 Q63 28 72 36" />
            <path d="M50 43 Q35 42 26 50" />
            <path d="M50 43 Q65 42 74 50" />
            <path d="M50 56 Q38 56 32 63" />
            <path d="M50 56 Q62 56 68 63" />
            <path d="M50 67 Q43 68 39 72" />
            <path d="M50 67 Q57 68 61 72" />
          </g>
        </svg>
      );

    /* 2. बेलपत्र माला (Belpatra Mala) — Sacred Trifoliate Bael leaf (3 leaves joined at stem) */
    case 'belpatra':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full pointer-events-none" aria-hidden="true">
          <defs>
            <radialGradient id={`bp-bg-${uid}`} cx="32%" cy="26%" r="72%">
              <stop offset="0%" stopColor="#65b842" />
              <stop offset="56%" stopColor="#23641a" />
              <stop offset="100%" stopColor="#0e300b" />
            </radialGradient>
            <linearGradient id={`bp-leaf-${uid}`} x1="15%" y1="10%" x2="85%" y2="90%">
              <stop offset="0%" stopColor="#9be26a" />
              <stop offset="52%" stopColor="#3c8a28" />
              <stop offset="100%" stopColor="#194d13" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="50" fill={`url(#bp-bg-${uid})`} />
          {/* Top central Belpatra leaflet */}
          <path
            d="M50 11 C39 20, 36 37, 50 53 C64 37, 61 20, 50 11 Z"
            fill={`url(#bp-leaf-${uid})`}
            stroke="#cff2a2"
            strokeOpacity="0.5"
            strokeWidth="1.2"
          />
          {/* Left Belpatra leaflet */}
          <path
            d="M15 56 C24 44, 38 44, 49 55 C39 70, 24 72, 15 56 Z"
            fill={`url(#bp-leaf-${uid})`}
            stroke="#cff2a2"
            strokeOpacity="0.48"
            strokeWidth="1.2"
          />
          {/* Right Belpatra leaflet */}
          <path
            d="M85 56 C76 44, 62 44, 51 55 C61 70, 76 72, 85 56 Z"
            fill={`url(#bp-leaf-${uid})`}
            stroke="#cff2a2"
            strokeOpacity="0.48"
            strokeWidth="1.2"
          />
          {/* Midribs & central tri-stem */}
          <g stroke="#e6fabf" strokeOpacity="0.72" strokeWidth="1.5" strokeLinecap="round" fill="none">
            <path d="M50 17 L50 86" />
            <path d="M21 56 L50 56" />
            <path d="M79 56 L50 56" />
          </g>
          {/* Subtle fine side veins */}
          <g stroke="#d4f2a6" strokeOpacity="0.42" strokeWidth="1" strokeLinecap="round">
            <path d="M50 28 L44 33" />
            <path d="M50 28 L56 33" />
            <path d="M50 38 L43 43" />
            <path d="M50 38 L57 43" />
          </g>
          {/* Tiny auspicious chandan/dew drop at tri-junction */}
          <circle cx="50" cy="56" r="2.8" fill="#fde68a" fillOpacity="0.88" />
        </svg>
      );

    /* 3. शमीपत्र माला (Shamipatra Mala) — Delicate pinnate Shami fronds with fine paired leaflets */
    case 'shamipatra':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full pointer-events-none" aria-hidden="true">
          <defs>
            <radialGradient id={`sp-bg-${uid}`} cx="32%" cy="26%" r="72%">
              <stop offset="0%" stopColor="#8db564" />
              <stop offset="56%" stopColor="#466828" />
              <stop offset="100%" stopColor="#1e310f" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="50" fill={`url(#sp-bg-${uid})`} />
          {/* Two graceful arching Shami stems */}
          <path d="M50 85 Q42 54 33 20" stroke="#d5e8a2" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeOpacity="0.7" />
          <path d="M50 85 Q58 54 67 20" stroke="#d5e8a2" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeOpacity="0.7" />
          {/* Fine paired Shami leaflets along left & right fronds */}
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const y = 24 + i * 8.2;
            const lx = 34 + i * 2.1;
            const rx = 66 - i * 2.1;
            return (
              <g key={i} fill="#a8d171" fillOpacity="0.9" stroke="#233b11" strokeWidth="0.45">
                <ellipse cx={lx - 8} cy={y} rx="7.5" ry="2.6" transform={`rotate(-18 ${lx - 8} ${y})`} />
                <ellipse cx={lx + 7.5} cy={y + 1} rx="6.5" ry="2.4" transform={`rotate(18 ${lx + 7.5} ${y + 1})`} />
                <ellipse cx={rx + 8} cy={y} rx="7.5" ry="2.6" transform={`rotate(18 ${rx + 8} ${y})`} />
                <ellipse cx={rx - 7.5} cy={y + 1} rx="6.5" ry="2.4" transform={`rotate(-18 ${rx - 7.5} ${y + 1})`} />
              </g>
            );
          })}
          {/* Tiny golden Shami blossom accent */}
          <circle cx="50" cy="24" r="4.2" fill="#f7d154" fillOpacity="0.82" />
          <circle cx="50" cy="24" r="2" fill="#fff3b0" fillOpacity="0.9" />
        </svg>
      );

    /* 4. नीमपत्र माला (Neempatra Mala) — Serrated medicinal lancet Neem leaves */
    case 'neempatra':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full pointer-events-none" aria-hidden="true">
          <defs>
            <radialGradient id={`np-bg-${uid}`} cx="32%" cy="26%" r="74%">
              <stop offset="0%" stopColor="#58b357" />
              <stop offset="56%" stopColor="#1c6825" />
              <stop offset="100%" stopColor="#0a3212" />
            </radialGradient>
            <linearGradient id={`np-leaf-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#94e07c" />
              <stop offset="55%" stopColor="#2e8537" />
              <stop offset="100%" stopColor="#13471b" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="50" fill={`url(#np-bg-${uid})`} />
          {/* Central serrated Neem leaf */}
          <path
            d="M50 12 L46 21 L42 20 L40 29 L36 30 L37 39 L33 42 L36 51 L34 55 L40 63 L42 70 L50 78 L58 70 L60 63 L66 55 L64 51 L67 42 L63 39 L64 30 L60 29 L58 20 L54 21 Z"
            fill={`url(#np-leaf-${uid})`}
            stroke="#c6f5b0"
            strokeOpacity="0.52"
            strokeWidth="1.1"
          />
          {/* Left & Right smaller serrated Neem side leaves */}
          <path
            d="M20 35 L25 41 L21 46 L28 52 L26 58 L35 64 L44 68 L39 56 L36 47 L28 39 Z"
            fill={`url(#np-leaf-${uid})`}
            fillOpacity="0.92"
            stroke="#b5eb9e"
            strokeOpacity="0.4"
            strokeWidth="0.9"
          />
          <path
            d="M80 35 L75 41 L79 46 L72 52 L74 58 L65 64 L56 68 L61 56 L64 47 L72 39 Z"
            fill={`url(#np-leaf-${uid})`}
            fillOpacity="0.92"
            stroke="#b5eb9e"
            strokeOpacity="0.4"
            strokeWidth="0.9"
          />
          {/* Crisp central & herringbone veins */}
          <g stroke="#dcfbc8" strokeOpacity="0.68" strokeWidth="1.4" strokeLinecap="round" fill="none">
            <path d="M50 17 L50 86" />
            <path d="M50 32 L41 39 M50 32 L59 39" />
            <path d="M50 45 L40 53 M50 45 L60 53" />
            <path d="M50 58 L42 64 M50 58 L58 64" />
          </g>
        </svg>
      );

    /* 5. बड़पत्र माला (Badpatra / Banyan Mala) — Broad glossy Banyan leaf with ivory midrib & parallel veins */
    case 'badpatra':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full pointer-events-none" aria-hidden="true">
          <defs>
            <radialGradient id={`bd-bg-${uid}`} cx="32%" cy="25%" r="74%">
              <stop offset="0%" stopColor="#4c9956" />
              <stop offset="56%" stopColor="#185224" />
              <stop offset="100%" stopColor="#092910" />
            </radialGradient>
            <linearGradient id={`bd-leaf-${uid}`} x1="20%" y1="10%" x2="80%" y2="90%">
              <stop offset="0%" stopColor="#6dc472" />
              <stop offset="52%" stopColor="#266e33" />
              <stop offset="100%" stopColor="#103b19" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="50" fill={`url(#bd-bg-${uid})`} />
          {/* Broad oval leathery Banyan leaf */}
          <ellipse
            cx="50"
            cy="49"
            rx="31"
            ry="37"
            fill={`url(#bd-leaf-${uid})`}
            stroke="#bfe8ba"
            strokeOpacity="0.48"
            strokeWidth="1.5"
          />
          {/* Prominent creamy-ivory Banyan midrib */}
          <path d="M50 15 L50 88" stroke="#f0f7d4" strokeOpacity="0.82" strokeWidth="2.6" strokeLinecap="round" />
          {/* Bold curved lateral veins typical of Banyan leaf */}
          <g stroke="#e3f0be" strokeOpacity="0.58" strokeWidth="1.35" strokeLinecap="round" fill="none">
            <path d="M50 28 Q35 28 24 37" />
            <path d="M50 28 Q65 28 76 37" />
            <path d="M50 42 Q32 42 21 51" />
            <path d="M50 42 Q68 42 79 51" />
            <path d="M50 56 Q34 56 24 65" />
            <path d="M50 56 Q66 56 76 65" />
            <path d="M50 70 Q39 70 33 76" />
            <path d="M50 70 Q61 70 67 76" />
          </g>
        </svg>
      );

    /* 6. तुलसीपत्र माला (Tulsipatra Mala) — Fresh aromatic Tulsi leaves with scalloped edges & Krishna-Tulsi tint */
    case 'tulsipatra':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full pointer-events-none" aria-hidden="true">
          <defs>
            <radialGradient id={`tp-bg-${uid}`} cx="32%" cy="26%" r="74%">
              <stop offset="0%" stopColor="#6bc467" />
              <stop offset="56%" stopColor="#2a6f39" />
              <stop offset="100%" stopColor="#1b2c2d" />
            </radialGradient>
            <linearGradient id={`tp-leaf-${uid}`} x1="18%" y1="12%" x2="82%" y2="88%">
              <stop offset="0%" stopColor="#94e37f" />
              <stop offset="58%" stopColor="#358546" />
              <stop offset="100%" stopColor="#3c264a" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="50" fill={`url(#tp-bg-${uid})`} />
          {/* Paired fresh Tulsi leaves with gently wavy margins */}
          <path
            d="M49 54 C35 45, 22 33, 21 20 C35 20, 47 32, 51 49 Z"
            fill={`url(#tp-leaf-${uid})`}
            stroke="#d4f7c5"
            strokeOpacity="0.48"
            strokeWidth="1.1"
          />
          <path
            d="M51 54 C65 45, 78 33, 79 20 C65 20, 53 32, 49 49 Z"
            fill={`url(#tp-leaf-${uid})`}
            stroke="#d4f7c5"
            strokeOpacity="0.48"
            strokeWidth="1.1"
          />
          {/* Prominent center foreground Tulsi leaf */}
          <path
            d="M50 26 C37 33, 30 47, 34 61 C38 72, 45 78, 50 82 C55 78, 62 72, 66 61 C70 47, 63 33, 50 26 Z"
            fill={`url(#tp-leaf-${uid})`}
            stroke="#dffad0"
            strokeOpacity="0.6"
            strokeWidth="1.35"
          />
          {/* Subtle purple-lavender Krishna Tulsi stem & veins */}
          <g stroke="#e7fad8" strokeOpacity="0.72" strokeWidth="1.35" strokeLinecap="round" fill="none">
            <path d="M50 31 L50 87" />
            <path d="M50 45 Q42 48 38 55" />
            <path d="M50 45 Q58 48 62 55" />
            <path d="M50 58 Q42 62 39 67" />
            <path d="M50 58 Q58 62 61 67" />
          </g>
          {/* Delicate sacred Tulsi Manjari bud tip */}
          <circle cx="50" cy="18" r="3" fill="#e9c8ff" fillOpacity="0.85" />
          <circle cx="46" cy="22" r="2" fill="#d8a8ff" fillOpacity="0.72" />
          <circle cx="54" cy="22" r="2" fill="#d8a8ff" fillOpacity="0.72" />
        </svg>
      );

    /* 7. आंवलापत्र माला (Amlapatra Mala) — Luminous gooseberry-green orb with delicate feathery Amla fronds */
    case 'amlapatra':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full pointer-events-none" aria-hidden="true">
          <defs>
            <radialGradient id={`ap-bg-${uid}`} cx="32%" cy="25%" r="74%">
              <stop offset="0%" stopColor="#bce871" />
              <stop offset="52%" stopColor="#69a32e" />
              <stop offset="100%" stopColor="#2b5211" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="50" fill={`url(#ap-bg-${uid})`} />
          {/* Subtle translucent Amla fruit segments in background */}
          <g stroke="#e9fcb8" strokeOpacity="0.32" strokeWidth="1.5" fill="none">
            <path d="M50 4 Q32 50 50 96" />
            <path d="M50 4 Q68 50 50 96" />
            <path d="M50 4 Q16 50 50 96" />
            <path d="M50 4 Q84 50 50 96" />
          </g>
          {/* Central feathery Amla leaf stem */}
          <path d="M50 15 L50 86" stroke="#f2ffd1" strokeWidth="1.7" strokeLinecap="round" strokeOpacity="0.82" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const y = 22 + i * 9;
            const spread = i === 0 || i === 6 ? 12 : 17;
            return (
              <g key={i} fill="#d7f78d" fillOpacity="0.88" stroke="#2c5912" strokeWidth="0.55">
                <ellipse cx={50 - spread} cy={y} rx={spread * 0.65} ry="3.1" transform={`rotate(-14 ${50 - spread} ${y})`} />
                <ellipse cx={50 + spread} cy={y} rx={spread * 0.65} ry="3.1" transform={`rotate(14 ${50 + spread} ${y})`} />
              </g>
            );
          })}
        </svg>
      );

    /* 8. गुलाब की माला (Rose / Gulab Mala) — Lush layered velvety crimson & rose-pink petals */
    case 'gulab':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full pointer-events-none" aria-hidden="true">
          <defs>
            <radialGradient id={`gl-bg-${uid}`} cx="35%" cy="30%" r="72%">
              <stop offset="0%" stopColor="#ff85a6" />
              <stop offset="48%" stopColor="#d1194b" />
              <stop offset="100%" stopColor="#690621" />
            </radialGradient>
            <radialGradient id={`gl-petal-${uid}`} cx="40%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#ffa3bc" />
              <stop offset="55%" stopColor="#e32255" />
              <stop offset="100%" stopColor="#850a2c" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="50" fill={`url(#gl-bg-${uid})`} />
          {/* Outer ring of lush curved rose petals */}
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <ellipse
              key={`o-${deg}`}
              cx="50"
              cy="22"
              rx="22"
              ry="16"
              fill={`url(#gl-petal-${uid})`}
              stroke="#ffc2d4"
              strokeOpacity="0.42"
              strokeWidth="1"
              transform={`rotate(${deg} 50 50)`}
            />
          ))}
          {/* Middle ring of velvety rose petals */}
          {[30, 102, 174, 246, 318].map((deg) => (
            <ellipse
              key={`m-${deg}`}
              cx="50"
              cy="31"
              rx="17"
              ry="12.5"
              fill="#e82a5d"
              stroke="#ffb3c8"
              strokeOpacity="0.52"
              strokeWidth="1.1"
              transform={`rotate(${deg} 50 50)`}
            />
          ))}
          {/* Inner spiraling rose heart */}
          <path
            d="M50 36 C60 36, 65 44, 62 54 C59 63, 47 67, 39 60 C33 54, 35 42, 45 40 C53 39, 57 46, 54 52 C51 57, 45 55, 46 50 C47 47, 50 47, 51 49"
            fill="#b30c39"
            stroke="#ffd4e0"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeOpacity="0.82"
          />
          <circle cx="50" cy="50" r="4.5" fill="#7a0525" />
        </svg>
      );

    /* 9. गेंदे की माला (Marigold / Genda Mala) — Rich festive ruffled bright saffron-orange & golden marigold */
    case 'genda':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full pointer-events-none" aria-hidden="true">
          <defs>
            <radialGradient id={`gd-bg-${uid}`} cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#ffe14d" />
              <stop offset="52%" stopColor="#f58216" />
              <stop offset="100%" stopColor="#a83600" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="50" fill={`url(#gd-bg-${uid})`} />
          {/* Outer ruffled marigold floret ring (12 dense scalloped petals) */}
          {Array.from({ length: 12 }).map((_, i) => (
            <path
              key={`g1-${i}`}
              d="M42 10 Q50 3 58 10 Q60 22 50 28 Q40 22 42 10 Z"
              fill={i % 2 === 0 ? '#ff9914' : '#ffb824'}
              stroke="#b84200"
              strokeWidth="0.8"
              transform={`rotate(${i * 30} 50 50)`}
            />
          ))}
          {/* Mid ruffled marigold ring (10 warm golden-orange florets) */}
          {Array.from({ length: 10 }).map((_, i) => (
            <path
              key={`g2-${i}`}
              d="M43 19 Q50 13 57 19 Q58 31 50 36 Q42 31 43 19 Z"
              fill={i % 2 === 0 ? '#ffd038' : '#ff8c0a'}
              stroke="#c44d00"
              strokeWidth="0.75"
              transform={`rotate(${i * 36 + 15} 50 50)`}
            />
          ))}
          {/* Inner dense pom-pom marigold crown */}
          {Array.from({ length: 8 }).map((_, i) => (
            <ellipse
              key={`g3-${i}`}
              cx="50"
              cy="37"
              rx="6.2"
              ry="8.5"
              fill={i % 2 === 0 ? '#ffe55c' : '#ffa719'}
              stroke="#bd4700"
              strokeWidth="0.7"
              transform={`rotate(${i * 45} 50 50)`}
            />
          ))}
          <circle cx="50" cy="50" r="10.5" fill="#d95800" stroke="#ffe566" strokeWidth="1.6" strokeDasharray="3 2" />
          <circle cx="50" cy="50" r="5" fill="#ffcf33" />
        </svg>
      );

    /* 10. कमलगट्टा माला (Kamalgatta Mala) — Glossy dark espresso-black dried lotus seed beads */
    case 'kamalgatta':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full pointer-events-none" aria-hidden="true">
          <defs>
            <radialGradient id={`kg-bg-${uid}`} cx="30%" cy="24%" r="74%">
              <stop offset="0%" stopColor="#694c3d" />
              <stop offset="35%" stopColor="#311d16" />
              <stop offset="78%" stopColor="#170c08" />
              <stop offset="100%" stopColor="#090403" />
            </radialGradient>
            <radialGradient id={`kg-spec-${uid}`} cx="30%" cy="25%" r="36%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
              <stop offset="60%" stopColor="#c49a82" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="50" fill={`url(#kg-bg-${uid})`} />
          {/* Authentic Kamalgatta dark seed natural longitudinal grooves & matte ridges */}
          <g stroke="#785645" strokeOpacity="0.34" strokeWidth="1.2" fill="none">
            <path d="M50 5 Q30 50 50 95" />
            <path d="M50 5 Q70 50 50 95" />
            <path d="M50 5 Q18 50 50 95" />
            <path d="M50 5 Q82 50 50 95" />
            <path d="M50 5 L50 95" strokeOpacity="0.22" />
          </g>
          {/* Subtle darker crease shadows */}
          <g stroke="#050201" strokeOpacity="0.48" strokeWidth="1" fill="none">
            <path d="M48 6 Q28 50 48 94" />
            <path d="M52 6 Q72 50 52 94" />
          </g>
          {/* Characteristic lotus seed apical dimple / eye */}
          <ellipse cx="50" cy="18" rx="7" ry="4" fill="#0d0604" stroke="#6b4d3e" strokeOpacity="0.55" strokeWidth="1" />
          <ellipse cx="50" cy="83" rx="6" ry="3.5" fill="#0d0604" stroke="#5c4033" strokeOpacity="0.45" strokeWidth="0.9" />
          {/* Glossy natural seed polish reflection */}
          <circle cx="50" cy="50" r="49" fill={`url(#kg-spec-${uid})`} />
        </svg>
      );

    /* 11. लौंग की माला (Clove / Laung Mala) — Rich roasted dark brown whole clove buds with 4-point crown */
    case 'laung':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full pointer-events-none" aria-hidden="true">
          <defs>
            <radialGradient id={`lg-bg-${uid}`} cx="32%" cy="26%" r="74%">
              <stop offset="0%" stopColor="#855132" />
              <stop offset="54%" stopColor="#462211" />
              <stop offset="100%" stopColor="#1b0b04" />
            </radialGradient>
            <radialGradient id={`lg-bud-${uid}`} cx="36%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#c48a5a" />
              <stop offset="55%" stopColor="#6e3a1c" />
              <stop offset="100%" stopColor="#2e1307" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="50" fill={`url(#lg-bg-${uid})`} />
          {/* Crossed whole clove stems forming a textured spice bead */}
          <g stroke="#210d04" strokeWidth="1.2">
            {/* Background clove left */}
            <path d="M27 36 L44 82 L49 80 L36 33 Z" fill="#522813" />
            <circle cx="30" cy="31" r="8.5" fill={`url(#lg-bud-${uid})`} />
            {/* Background clove right */}
            <path d="M73 36 L56 82 L51 80 L64 33 Z" fill="#4a2310" />
            <circle cx="70" cy="31" r="8.5" fill={`url(#lg-bud-${uid})`} />
            {/* Prominent central whole clove */}
            <path d="M44 38 L47 88 L53 88 L56 38 Z" fill="#633218" />
            {/* 4-pointed clove calyx crown */}
            <path d="M37 33 L44 39 L56 39 L63 33 L58 29 L42 29 Z" fill="#3a190a" />
            {/* Round aromatic clove flower head (phool) */}
            <circle cx="50" cy="28" r="11.5" fill={`url(#lg-bud-${uid})`} />
            <path d="M42 26 Q50 32 58 26" stroke="#2c1206" strokeWidth="1.3" fill="none" />
            <path d="M50 18 L50 36" stroke="#2c1206" strokeWidth="1.1" strokeOpacity="0.65" />
          </g>
          {/* Warm spice specular highlight */}
          <ellipse cx="46" cy="24" rx="4" ry="2.5" fill="#f0c397" fillOpacity="0.52" />
        </svg>
      );

    /* 12. इलायची की माला (Cardamom / Elaichi Mala) — Ribbed sage-green whole cardamom pods */
    case 'elaichi':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full pointer-events-none" aria-hidden="true">
          <defs>
            <radialGradient id={`el-bg-${uid}`} cx="32%" cy="25%" r="74%">
              <stop offset="0%" stopColor="#cde396" />
              <stop offset="56%" stopColor="#7f9f4b" />
              <stop offset="100%" stopColor="#3d541e" />
            </radialGradient>
            <linearGradient id={`el-pod-${uid}`} x1="15%" y1="15%" x2="85%" y2="85%">
              <stop offset="0%" stopColor="#e2f2b3" />
              <stop offset="48%" stopColor="#94b55c" />
              <stop offset="100%" stopColor="#4c6927" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="50" fill={`url(#el-bg-${uid})`} />
          {/* Plump oval ribbed green cardamom pod */}
          <path
            d="M50 10 C32 18, 22 36, 23 53 C24 70, 35 83, 50 90 C65 83, 76 70, 77 53 C78 36, 68 18, 50 10 Z"
            fill={`url(#el-pod-${uid})`}
            stroke="#3d541d"
            strokeWidth="1.2"
          />
          {/* Characteristic cardamom longitudinal pale ridges & subtle grooves */}
          <g fill="none" strokeLinecap="round">
            <path d="M50 12 Q35 50 50 88" stroke="#f0f8d2" strokeOpacity="0.62" strokeWidth="1.5" />
            <path d="M50 12 Q65 50 50 88" stroke="#f0f8d2" strokeOpacity="0.52" strokeWidth="1.5" />
            <path d="M50 12 Q26 50 50 88" stroke="#466122" strokeOpacity="0.45" strokeWidth="1.15" />
            <path d="M50 12 Q74 50 50 88" stroke="#466122" strokeOpacity="0.45" strokeWidth="1.15" />
            <path d="M50 12 L50 88" stroke="#53702b" strokeOpacity="0.52" strokeWidth="1.3" />
            <path d="M50 12 Q42 50 50 88" stroke="#5e7d32" strokeOpacity="0.35" strokeWidth="0.9" />
            <path d="M50 12 Q58 50 50 88" stroke="#5e7d32" strokeOpacity="0.35" strokeWidth="0.9" />
          </g>
          {/* Pinched dry stem tips at top & bottom of cardamom pod */}
          <ellipse cx="50" cy="11.5" rx="4.5" ry="2.2" fill="#5e512e" />
          <ellipse cx="50" cy="89" rx="4" ry="2" fill="#5e512e" />
        </svg>
      );

    /* 13. सुपारी की माला (Betel Nut / Supari Mala) — Warm chestnut marbled/fibrous whole betel nut */
    case 'supari':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full pointer-events-none" aria-hidden="true">
          <defs>
            <radialGradient id={`su-bg-${uid}`} cx="32%" cy="26%" r="74%">
              <stop offset="0%" stopColor="#d1986a" />
              <stop offset="52%" stopColor="#854c29" />
              <stop offset="100%" stopColor="#3c1d0d" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="50" fill={`url(#su-bg-${uid})`} />
          {/* Authentic marbled Supari (betel nut) creamy tan & dark brown swirling fibrous veins */}
          <g fill="none" strokeLinecap="round">
            <path d="M16 32 Q34 22 48 34 T84 36" stroke="#e8c39e" strokeOpacity="0.48" strokeWidth="3.2" />
            <path d="M12 50 Q32 39 50 52 T88 50" stroke="#e5bd96" strokeOpacity="0.46" strokeWidth="3.4" />
            <path d="M16 68 Q36 58 54 70 T84 68" stroke="#deb38a" strokeOpacity="0.42" strokeWidth="3" />
            <path d="M24 20 Q46 38 30 62 T44 88" stroke="#421e0c" strokeOpacity="0.52" strokeWidth="2.4" />
            <path d="M60 14 Q48 40 68 62 T56 88" stroke="#3b1909" strokeOpacity="0.52" strokeWidth="2.4" />
            <path d="M76 26 Q62 46 78 72" stroke="#45200e" strokeOpacity="0.45" strokeWidth="2" />
            <path d="M28 42 Q42 46 38 58" stroke="#f0d3b2" strokeOpacity="0.44" strokeWidth="2" />
            <path d="M62 38 Q72 48 64 56" stroke="#f0d3b2" strokeOpacity="0.4" strokeWidth="2" />
          </g>
          {/* Characteristic flat/fibrous Supari base eye */}
          <ellipse cx="50" cy="79" rx="14" ry="7" fill="#522914" fillOpacity="0.65" stroke="#d9ae84" strokeOpacity="0.45" strokeWidth="1.2" />
          <ellipse cx="50" cy="79" rx="7" ry="3.2" fill="#2c1307" fillOpacity="0.72" />
        </svg>
      );

    /* 14. स्फटिक माला (Sphatik / Crystal Mala) — Clear, shiny, translucent faceted quartz crystal */
    case 'sphatik':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full pointer-events-none" aria-hidden="true">
          <defs>
            <radialGradient id={`sq-bg-${uid}`} cx="32%" cy="24%" r="74%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="38%" stopColor="#edf8ff" />
              <stop offset="72%" stopColor="#c2e0f5" />
              <stop offset="100%" stopColor="#7ba4c2" />
            </radialGradient>
            <linearGradient id={`sq-prism-${uid}`} x1="12%" y1="12%" x2="88%" y2="88%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.88" />
              <stop offset="38%" stopColor="#d9f4ff" stopOpacity="0.35" />
              <stop offset="68%" stopColor="#f3e8ff" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#89badb" stopOpacity="0.55" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="50" fill={`url(#sq-bg-${uid})`} />
          {/* Subtle translucent inner thread-channel refracted through clear crystal */}
          <line x1="50" y1="6" x2="50" y2="94" stroke="#9ec1db" strokeOpacity="0.28" strokeWidth="4.2" />
          {/* Faceted crystal geometry catching icy glass reflections */}
          <polygon
            points="50,8 78,24 88,52 74,80 50,92 26,80 12,52 22,24"
            fill={`url(#sq-prism-${uid})`}
            stroke="#ffffff"
            strokeOpacity="0.68"
            strokeWidth="1.1"
          />
          <polygon
            points="50,20 68,32 74,52 64,70 50,78 36,70 26,52 32,32"
            fill="#ffffff"
            fillOpacity="0.24"
            stroke="#ffffff"
            strokeOpacity="0.72"
            strokeWidth="1"
          />
          {/* Crystal facet rays */}
          <g stroke="#ffffff" strokeOpacity="0.58" strokeWidth="0.9">
            <line x1="50" y1="8" x2="50" y2="20" />
            <line x1="78" y1="24" x2="68" y2="32" />
            <line x1="88" y1="52" x2="74" y2="52" />
            <line x1="74" y1="80" x2="64" y2="70" />
            <line x1="26" y1="80" x2="36" y2="70" />
            <line x1="12" y1="52" x2="26" y2="52" />
            <line x1="22" y1="24" x2="32" y2="32" />
          </g>
          {/* Prismatic internal sparkle & crisp specular highlight */}
          <ellipse cx="34" cy="28" rx="14" ry="8" transform="rotate(-26 34 28)" fill="#ffffff" fillOpacity="0.88" />
          <circle cx="67" cy="68" r="7" fill="#e0f7ff" fillOpacity="0.52" />
          {/* Tiny star glint on crystal edge */}
          <path d="M35 20 L36.5 25.5 L42 27 L36.5 28.5 L35 34 L33.5 28.5 L28 27 L33.5 25.5 Z" fill="#ffffff" fillOpacity="0.92" />
        </svg>
      );

    /* 15. लाल चंदन माला (Lal Chandan / Red Sandalwood Mala) — Rich deep reddish-brown sandalwood grain */
    case 'lalchandan':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full pointer-events-none" aria-hidden="true">
          <defs>
            <radialGradient id={`lc-bg-${uid}`} cx="30%" cy="25%" r="74%">
              <stop offset="0%" stopColor="#c44a37" />
              <stop offset="46%" stopColor="#821f17" />
              <stop offset="82%" stopColor="#4f0f0b" />
              <stop offset="100%" stopColor="#2b0604" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="50" fill={`url(#lc-bg-${uid})`} />
          {/* Authentic fine Red Sandalwood (Rakta Chandan) wood grain lines */}
          <g fill="none" strokeLinecap="round">
            <path d="M10 34 Q36 26 62 35 T92 32" stroke="#df6d55" strokeOpacity="0.34" strokeWidth="1.9" />
            <path d="M6 48 Q38 40 66 50 T95 47" stroke="#3d0906" strokeOpacity="0.48" strokeWidth="2.1" />
            <path d="M8 62 Q40 54 68 64 T93 60" stroke="#d45e48" strokeOpacity="0.3" strokeWidth="1.8" />
            <path d="M16 22 Q44 16 78 24" stroke="#420a07" strokeOpacity="0.42" strokeWidth="1.6" />
            <path d="M16 76 Q46 69 82 77" stroke="#360704" strokeOpacity="0.46" strokeWidth="1.9" />
            <path d="M22 40 Q48 35 76 42" stroke="#f08f75" strokeOpacity="0.22" strokeWidth="1.1" />
            <path d="M20 55 Q50 51 80 57" stroke="#2c0503" strokeOpacity="0.35" strokeWidth="1.2" />
          </g>
          {/* Subtle wood pore flecks characteristic of natural sandalwood */}
          <g fill="#2b0604" fillOpacity="0.38">
            <ellipse cx="32" cy="36" rx="2.4" ry="0.7" transform="rotate(-8 32 36)" />
            <ellipse cx="64" cy="44" rx="2.8" ry="0.7" transform="rotate(6 64 44)" />
            <ellipse cx="44" cy="64" rx="2.5" ry="0.7" transform="rotate(-5 44 64)" />
            <ellipse cx="70" cy="69" rx="2.2" ry="0.65" transform="rotate(4 70 69)" />
          </g>
          {/* Warm hand-polished sandalwood satin sheen */}
          <ellipse cx="33" cy="27" rx="14" ry="8" transform="rotate(-24 33 27)" fill="#ffab94" fillOpacity="0.28" />
        </svg>
      );

    /* 16. मूंगा माला (Moonga / Red Coral Mala) — Smooth vibrant coral-red/orange polished stone */
    case 'moonga':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full pointer-events-none" aria-hidden="true">
          <defs>
            <radialGradient id={`mg-bg-${uid}`} cx="30%" cy="24%" r="74%">
              <stop offset="0%" stopColor="#ff9472" />
              <stop offset="36%" stopColor="#eb4b2a" />
              <stop offset="76%" stopColor="#b8230f" />
              <stop offset="100%" stopColor="#6b0d04" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="50" fill={`url(#mg-bg-${uid})`} />
          {/* Delicate natural organic coral striations */}
          <g fill="none" strokeLinecap="round">
            <path d="M20 18 Q42 46 28 84" stroke="#ffb79c" strokeOpacity="0.24" strokeWidth="1.6" />
            <path d="M52 10 Q64 48 50 90" stroke="#ffc4ad" strokeOpacity="0.2" strokeWidth="1.4" />
            <path d="M74 22 Q82 52 70 82" stroke="#8c1607" strokeOpacity="0.3" strokeWidth="1.4" />
          </g>
          {/* Smooth glossy coral cabochon highlight */}
          <ellipse cx="32" cy="26" rx="15" ry="8.5" transform="rotate(-28 32 26)" fill="#ffffff" fillOpacity="0.52" />
          <ellipse cx="29" cy="24" rx="7" ry="3.8" transform="rotate(-28 29 24)" fill="#ffffff" fillOpacity="0.72" />
          {/* Warm coral inner glow along lower rim */}
          <path d="M26 78 Q52 90 78 72" fill="none" stroke="#ff9978" strokeOpacity="0.34" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      );

    /* 17. काली हकीक माला (Kali Hakik / Black Agate Mala) — Glossy jet-black agate gemstone */
    case 'kalihakik':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full pointer-events-none" aria-hidden="true">
          <defs>
            <radialGradient id={`kh-bg-${uid}`} cx="28%" cy="22%" r="76%">
              <stop offset="0%" stopColor="#5a606b" />
              <stop offset="28%" stopColor="#1e2128" />
              <stop offset="68%" stopColor="#090b0f" />
              <stop offset="100%" stopColor="#000000" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="50" fill={`url(#kh-bg-${uid})`} />
          {/* Subtle natural agate mineral bands shimmering beneath jet-black surface */}
          <g fill="none" strokeLinecap="round">
            <path d="M12 58 Q48 44 88 60" stroke="#7d8799" strokeOpacity="0.22" strokeWidth="3.6" />
            <path d="M16 65 Q50 53 84 67" stroke="#a6b0c4" strokeOpacity="0.14" strokeWidth="1.8" />
            <path d="M18 46 Q46 36 82 47" stroke="#626b7a" strokeOpacity="0.18" strokeWidth="2.4" />
          </g>
          {/* Mirror-gloss polished gemstone specular reflection */}
          <ellipse cx="32" cy="25" rx="15" ry="7.8" transform="rotate(-30 32 25)" fill="#ffffff" fillOpacity="0.62" />
          <ellipse cx="28" cy="23" rx="6.5" ry="3.2" transform="rotate(-30 28 23)" fill="#ffffff" fillOpacity="0.88" />
          <circle cx="71" cy="70" r="5" fill="#9ba6bd" fillOpacity="0.2" />
        </svg>
      );

    /* 18. हल्दी माला (Haldi / Turmeric Mala) — Natural golden-yellow turmeric rhizome bead */
    case 'haldi':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full pointer-events-none" aria-hidden="true">
          <defs>
            <radialGradient id={`hl-bg-${uid}`} cx="30%" cy="25%" r="74%">
              <stop offset="0%" stopColor="#ffe55c" />
              <stop offset="46%" stopColor="#e5a610" />
              <stop offset="82%" stopColor="#a86802" />
              <stop offset="100%" stopColor="#693b00" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="50" fill={`url(#hl-bg-${uid})`} />
          {/* Authentic dried turmeric root (Haldi Gaanth) horizontal organic ring bands */}
          <g fill="none" strokeLinecap="round">
            <path d="M15 30 Q50 22 85 30" stroke="#8c5200" strokeOpacity="0.42" strokeWidth="2.1" />
            <path d="M8 46 Q50 38 92 46" stroke="#7a4500" strokeOpacity="0.46" strokeWidth="2.3" />
            <path d="M10 62 Q50 55 90 62" stroke="#854c00" strokeOpacity="0.44" strokeWidth="2.1" />
            <path d="M20 77 Q50 71 80 77" stroke="#6e3c00" strokeOpacity="0.42" strokeWidth="1.9" />
            <path d="M16 33 Q50 26 84 33" stroke="#fff294" strokeOpacity="0.42" strokeWidth="1.2" />
            <path d="M10 49 Q50 42 90 49" stroke="#fff085" strokeOpacity="0.38" strokeWidth="1.2" />
            <path d="M12 65 Q50 58 88 65" stroke="#ffe76e" strokeOpacity="0.34" strokeWidth="1.1" />
          </g>
          {/* Natural earthy turmeric root speckles */}
          <g fill="#754100" fillOpacity="0.36">
            <circle cx="34" cy="38" r="1.4" />
            <circle cx="64" cy="35" r="1.2" />
            <circle cx="48" cy="54" r="1.5" />
            <circle cx="72" cy="58" r="1.3" />
            <circle cx="30" cy="68" r="1.4" />
            <circle cx="58" cy="72" r="1.2" />
          </g>
          {/* Soft warm golden highlight */}
          <ellipse cx="33" cy="25" rx="13" ry="7.5" transform="rotate(-22 33 25)" fill="#fff8b8" fillOpacity="0.45" />
        </svg>
      );

    /* 19. वैजयंती माला (Vaijayanti Mala) — Natural glossy greyish-white pearlescent Vaijayanti seed */
    case 'vaijayanti':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full pointer-events-none" aria-hidden="true">
          <defs>
            <radialGradient id={`vj-bg-${uid}`} cx="32%" cy="25%" r="74%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="38%" stopColor="#e8edf2" />
              <stop offset="74%" stopColor="#b7c0cb" />
              <stop offset="100%" stopColor="#77818e" />
            </radialGradient>
            <linearGradient id={`vj-sheen-${uid}`} x1="15%" y1="10%" x2="85%" y2="90%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.72" />
              <stop offset="50%" stopColor="#d5dde6" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#6c7582" stopOpacity="0.4" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="50" fill={`url(#vj-bg-${uid})`} />
          {/* Characteristic smooth teardrop/ovoid porcelain Vaijayanti seed coat with fine cool-grey striations */}
          <g fill="none" strokeLinecap="round">
            <path d="M50 7 Q30 50 50 93" stroke="#9aa4b2" strokeOpacity="0.34" strokeWidth="1.2" />
            <path d="M50 7 Q70 50 50 93" stroke="#9aa4b2" strokeOpacity="0.32" strokeWidth="1.2" />
            <path d="M50 7 Q18 50 50 93" stroke="#85909e" strokeOpacity="0.25" strokeWidth="1" />
            <path d="M50 7 Q82 50 50 93" stroke="#85909e" strokeOpacity="0.25" strokeWidth="1" />
            <path d="M50 7 Q42 50 50 93" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.4" />
          </g>
          {/* Authentic dark natural Vaijayanti seed-eye dimple at apex & base */}
          <ellipse cx="50" cy="14" rx="7.5" ry="3.8" fill="#5e6670" fillOpacity="0.62" stroke="#dce3eb" strokeWidth="0.9" />
          <ellipse cx="50" cy="14" rx="3.4" ry="1.8" fill="#2d333b" fillOpacity="0.72" />
          <ellipse cx="50" cy="87" rx="6" ry="3" fill="#6d7682" fillOpacity="0.52" />
          {/* Smooth enamel-like pearlescent reflection */}
          <circle cx="50" cy="50" r="49" fill={`url(#vj-sheen-${uid})`} />
          <ellipse cx="33" cy="28" rx="14" ry="8" transform="rotate(-28 33 28)" fill="#ffffff" fillOpacity="0.82" />
        </svg>
      );

    /* 20. नवरत्न माला (Navratna Mala) — Nine sacred multi-colored gemstones in golden sacred setting */
    case 'navratna':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full pointer-events-none" aria-hidden="true">
          <defs>
            <radialGradient id={`nv-gold-${uid}`} cx="32%" cy="26%" r="74%">
              <stop offset="0%" stopColor="#ffe58f" />
              <stop offset="52%" stopColor="#cfa032" />
              <stop offset="100%" stopColor="#6e4a0c" />
            </radialGradient>
          </defs>
          {/* Rich sacred golden bead base holding all 9 Navratna gemstones */}
          <circle cx="50" cy="50" r="50" fill={`url(#nv-gold-${uid})`} />
          <circle cx="50" cy="50" r="44" fill="none" stroke="#fff0b8" strokeOpacity="0.45" strokeWidth="1.2" />
          {/* Outer 8 Navratna gemstones positioned around the central Ruby */}
          {[
            { angle: 0, fill: '#f8fafc', rim: '#cbd5e1' },     // Moti (Pearl - Moon)
            { angle: 45, fill: '#ef4444', rim: '#fca5a5' },    // Moonga (Red Coral - Mars)
            { angle: 90, fill: '#10b981', rim: '#6ee7b7' },    // Panna (Emerald - Mercury)
            { angle: 135, fill: '#facc15', rim: '#fef08a' },   // Pukhraj (Yellow Sapphire - Jupiter)
            { angle: 180, fill: '#e0f2fe', rim: '#ffffff' },   // Heera (Diamond - Venus)
            { angle: 225, fill: '#2563eb', rim: '#93c5fd' },   // Neelam (Blue Sapphire - Saturn)
            { angle: 270, fill: '#d97706', rim: '#fcd34d' },   // Gomed (Hessonite - Rahu)
            { angle: 315, fill: '#84cc16', rim: '#d9f99d' },   // Lehsunia (Cat's Eye - Ketu)
          ].map((gem) => {
            const rad = ((gem.angle - 90) * Math.PI) / 180;
            const cx = 50 + Math.cos(rad) * 28.5;
            const cy = 50 + Math.sin(rad) * 28.5;
            return (
              <g key={gem.angle}>
                <circle cx={cx} cy={cy} r="11.2" fill="#7c5310" fillOpacity="0.7" />
                <circle cx={cx} cy={cy} r="9.6" fill={gem.fill} stroke={gem.rim} strokeWidth="1.2" />
                <ellipse
                  cx={cx - 2.6}
                  cy={cy - 2.8}
                  rx="3.4"
                  ry="2"
                  transform={`rotate(-25 ${cx - 2.6} ${cy - 2.8})`}
                  fill="#ffffff"
                  fillOpacity="0.72"
                />
              </g>
            );
          })}
          {/* Center 9th Gemstone: Manikya (Ruby - Sun) */}
          <circle cx="50" cy="50" r="14.2" fill="#6b4408" fillOpacity="0.82" />
          <circle cx="50" cy="50" r="12.2" fill="#dc143c" stroke="#fda4af" strokeWidth="1.5" />
          <polygon points="50,41 58,47 55,57 45,57 42,47" fill="#ff4d6d" fillOpacity="0.45" />
          <ellipse cx="46" cy="46" rx="4.2" ry="2.4" transform="rotate(-28 46 46)" fill="#ffffff" fillOpacity="0.82" />
        </svg>
      );

    /* 21. पारद माला (Parad Mala) — Liquid-mirror shiny metallic silver Mercury/Parad bead */
    case 'parad':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full pointer-events-none" aria-hidden="true">
          <defs>
            <radialGradient id={`pd-bg-${uid}`} cx="30%" cy="24%" r="74%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="26%" stopColor="#e5eaf0" />
              <stop offset="56%" stopColor="#9aa3b0" />
              <stop offset="82%" stopColor="#4c5461" />
              <stop offset="100%" stopColor="#232830" />
            </radialGradient>
            <linearGradient id={`pd-chrome-${uid}`} x1="12%" y1="15%" x2="88%" y2="85%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.78" />
              <stop offset="32%" stopColor="#b8c2cf" stopOpacity="0.22" />
              <stop offset="55%" stopColor="#353c47" stopOpacity="0.45" />
              <stop offset="78%" stopColor="#e2e8f0" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#1e232b" stopOpacity="0.55" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="50" fill={`url(#pd-bg-${uid})`} />
          <circle cx="50" cy="50" r="49" fill={`url(#pd-chrome-${uid})`} />
          {/* Curved liquid-mercury metallic reflection horizon */}
          <path
            d="M12 58 Q48 40 88 54"
            fill="none"
            stroke="#ffffff"
            strokeOpacity="0.5"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d="M18 68 Q52 54 84 66"
            fill="none"
            stroke="#2a303b"
            strokeOpacity="0.45"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          {/* Razor-sharp liquid silver specular highlights */}
          <ellipse cx="32" cy="25" rx="16" ry="9" transform="rotate(-28 32 25)" fill="#ffffff" fillOpacity="0.92" />
          <ellipse cx="70" cy="72" rx="9" ry="4.5" transform="rotate(-24 70 72)" fill="#e2e8f0" fillOpacity="0.55" />
        </svg>
      );

    default:
      return null;
  }
};
