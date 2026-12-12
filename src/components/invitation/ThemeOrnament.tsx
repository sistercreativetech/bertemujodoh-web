import React from 'react';
import type { InvitationTheme } from '@/lib/themes';

interface Props {
  theme: InvitationTheme;
  accent: string;
  /** 'cover' renders denser decoration; 'page' is subtle behind content */
  variant?: 'cover' | 'page';
}

const seeded = (i: number, salt: number) => {
  const x = Math.sin(i * 9301 + salt * 49297) * 233280;
  return x - Math.floor(x);
};

export const ThemeParticles: React.FC<{ chars: string[]; count?: number; rise?: boolean }> = ({
  chars,
  count = 14,
  rise = false,
}) => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
    {Array.from({ length: count }).map((_, i) => (
      <span
        key={i}
        className={`inv-particle ${rise ? 'rise' : ''}`}
        style={{
          left: `${Math.round(seeded(i, 1) * 100)}%`,
          fontSize: `${10 + Math.round(seeded(i, 2) * 14)}px`,
          animationDuration: `${9 + seeded(i, 3) * 10}s`,
          animationDelay: `${-seeded(i, 4) * 15}s`,
          opacity: 0.8,
        }}
      >
        {chars[i % chars.length]}
      </span>
    ))}
  </div>
);

export const ThemeOrnament: React.FC<Props> = ({ theme, accent, variant = 'page' }) => {
  const strong = variant === 'cover';
  const op = strong ? 0.35 : 0.14;

  const particles =
    theme.particles && theme.particles.length > 0 ? (
      <ThemeParticles chars={theme.particles} count={strong ? 16 : 10} rise={theme.ornament === 'bubbles'} />
    ) : null;

  let decoration: React.ReactNode = null;
  switch (theme.ornament) {
    case 'waves':
      decoration = (
        <svg className="absolute bottom-0 left-0 w-full" viewBox="0 0 1440 220" preserveAspectRatio="none" style={{ height: strong ? 140 : 90 }}>
          <path fill={accent} fillOpacity={op} d="M0,96L60,112C120,128,240,160,360,160C480,160,600,128,720,106.7C840,85,960,75,1080,85.3C1200,96,1320,128,1380,144L1440,160L1440,220L0,220Z" />
          <path fill={accent} fillOpacity={op * 1.6} d="M0,160L80,154.7C160,149,320,139,480,149.3C640,160,800,192,960,192C1120,192,1280,160,1360,144L1440,128L1440,220L0,220Z" />
        </svg>
      );
      break;
    case 'mountains':
      decoration = (
        <svg className="absolute bottom-0 left-0 w-full" viewBox="0 0 1440 260" preserveAspectRatio="none" style={{ height: strong ? 170 : 100 }}>
          <polygon fill={accent} fillOpacity={op} points="0,260 0,170 220,60 420,190 640,40 900,200 1120,80 1440,210 1440,260" />
          <polygon fill={accent} fillOpacity={op * 1.8} points="0,260 0,220 300,130 560,230 820,140 1100,240 1300,170 1440,230 1440,260" />
        </svg>
      );
      break;
    case 'arch':
      decoration = (
        <>
          <svg className="absolute bottom-0 left-1/2 -translate-x-1/2" viewBox="0 0 400 200" style={{ width: strong ? 420 : 300, opacity: op * 2 }}>
            <g fill={accent}>
              <rect x="40" y="70" width="14" height="130" />
              <polygon points="40,70 47,40 54,70" />
              <rect x="346" y="70" width="14" height="130" />
              <polygon points="346,70 353,40 360,70" />
              <path d="M110,200 L110,130 Q200,30 290,130 L290,200 Z" />
              <rect x="196" y="40" width="8" height="30" />
              <circle cx="200" cy="36" r="6" />
            </g>
          </svg>
          <div
            className="absolute inset-x-6 top-6 h-24 rounded-t-full border-t-2 border-x-2"
            style={{ borderColor: accent, opacity: op * 1.6 }}
          />
        </>
      );
      break;
    case 'film':
      decoration = (
        <>
          {['left-0', 'right-0'].map((side) => (
            <div
              key={side}
              className={`absolute top-0 bottom-0 ${side} w-5`}
              style={{
                background: `repeating-linear-gradient(to bottom, transparent 0 8px, ${accent} 8px 18px)`,
                opacity: op * 1.4,
              }}
            />
          ))}
        </>
      );
      break;
    case 'batik':
      decoration = (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `radial-gradient(circle at 25% 25%, ${accent} 2px, transparent 3px), radial-gradient(circle at 75% 75%, ${accent} 2px, transparent 3px), repeating-linear-gradient(45deg, transparent 0 14px, ${accent}22 14px 15px), repeating-linear-gradient(-45deg, transparent 0 14px, ${accent}22 14px 15px)`,
            backgroundSize: '30px 30px, 30px 30px, auto, auto',
            opacity: op * 1.3,
          }}
        />
      );
      break;
    case 'speed':
      decoration = (
        <div
          className="absolute inset-0"
          style={{
            background: `repeating-conic-gradient(from 0deg at 50% 40%, ${accent}33 0deg 2deg, transparent 2deg 9deg)`,
            opacity: strong ? 0.6 : 0.25,
          }}
        />
      );
      break;
    case 'books':
      decoration = (
        <div className="absolute bottom-0 inset-x-0 flex items-end justify-center gap-[3px] px-4" style={{ opacity: op * 2 }}>
          {Array.from({ length: 22 }).map((_, i) => (
            <div
              key={i}
              style={{
                width: 8 + Math.round(seeded(i, 7) * 10),
                height: 30 + Math.round(seeded(i, 8) * (strong ? 50 : 30)),
                background: accent,
                opacity: 0.5 + seeded(i, 9) * 0.5,
                borderRadius: 2,
              }}
            />
          ))}
        </div>
      );
      break;
    case 'olive':
      decoration = (
        <>
          {[
            'top-3 left-3',
            'bottom-3 right-3 rotate-180',
          ].map((pos) => (
            <svg key={pos} className={`absolute ${pos}`} width={strong ? 110 : 80} height={strong ? 110 : 80} viewBox="0 0 100 100" style={{ opacity: op * 2.2 }}>
              <path d="M5,95 Q40,60 95,5" stroke={accent} strokeWidth="2.5" fill="none" />
              {[15, 30, 45, 60, 75].map((t, i) => (
                <ellipse key={i} cx={t} cy={100 - t - 6} rx="9" ry="4" fill={accent} transform={`rotate(-40 ${t} ${100 - t - 6})`} />
              ))}
            </svg>
          ))}
          <div className="absolute top-0 inset-x-0 h-1.5 flex">
            <div className="flex-1 bg-black" />
            <div className="flex-1 bg-white" />
            <div className="flex-1" style={{ background: '#14864A' }} />
            <div className="flex-1" style={{ background: '#CE1126' }} />
          </div>
        </>
      );
      break;
    default:
      decoration = null;
  }

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden>
      {decoration}
      {particles}
    </div>
  );
};
