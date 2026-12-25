import React, { useState, useRef, useEffect } from 'react';

const SUR_PARTICLES = [
  { id: 'curly', label: '{ }', color: '#003c52', dx: '-34px', dy: '-92px', rot: '-14deg', delay: '0ms' },
  { id: 'music1', label: '♪', color: '#fead06', dx: '-10px', dy: '-115px', rot: '10deg', delay: '90ms' },
  { id: 'code', label: '</>', color: '#03704e', dx: '18px', dy: '-102px', rot: '12deg', delay: '160ms' },
  { id: 'book', label: 'book', color: '#003c52', dx: '-46px', dy: '-68px', rot: '-18deg', delay: '220ms' },
  { id: 'music2', label: '♫', color: '#fead06', dx: '-24px', dy: '-132px', rot: '-8deg', delay: '290ms' },
  { id: 'brackets', label: '[ ]', color: '#03704e', dx: '8px', dy: '-128px', rot: '16deg', delay: '360ms' },
  { id: 'sparkle', label: '✦', color: '#fead06', dx: '-38px', dy: '-108px', rot: '22deg', delay: '430ms' },
];

export function SaraswatiWidget() {
  const [burstKey, setBurstKey] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleClick = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setBurstKey((k) => k + 1);
    setIsAnimating(true);
    timerRef.current = setTimeout(() => {
      setIsAnimating(false);
    }, 2000);
  };

  return (
    <div className="saraswati-widget-wrap">
      {isAnimating && (
        <div key={burstKey} className="saraswati-sur-stream" aria-hidden="true">
          {SUR_PARTICLES.map((p) => (
            <span
              key={p.id}
              className="saraswati-sur-particle"
              style={{
                '--sur-dx': p.dx,
                '--sur-dy': p.dy,
                '--sur-rot': p.rot,
                '--sur-delay': p.delay,
                color: p.color,
              }}
            >
              {p.label === 'book' ? (
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                  <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                </svg>
              ) : (
                p.label
              )}
            </span>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={handleClick}
        className={`saraswati-medallion${isAnimating ? ' is-playing' : ''}`}
        title="Click for Veena knowledge surs"
        aria-label="Play Veena knowledge animation"
      >
        <img
          src="/saraswati-mata.png"
          alt="Saraswati Mata playing Veena"
          loading="lazy"
          decoding="async"
          width={84}
          height={84}
        />
      </button>
    </div>
  );
}
