import React, { useState, useRef, useEffect } from 'react';

const FULLSCREEN_PARTICLES = [
  { id: 'p1', type: 'code', label: '{ }', color: '#003c52', dx: '-18vw', dy: '-26vh', rot: '-18deg', delay: '0ms', size: 22 },
  { id: 'p2', type: 'music', label: '♪', color: '#fead06', dx: '-32vw', dy: '-42vh', rot: '16deg', delay: '40ms', size: 26 },
  { id: 'p3', type: 'code', label: '</>', color: '#03704e', dx: '-54vw', dy: '-22vh', rot: '-12deg', delay: '70ms', size: 20 },
  { id: 'p4', type: 'sparkle', label: '✦', color: '#fead06', dx: '-24vw', dy: '-62vh', rot: '45deg', delay: '90ms', size: 22 },
  { id: 'p5', type: 'orb', color: '#fead06', dx: '-42vw', dy: '-58vh', rot: '0deg', delay: '110ms', size: 14 },
  { id: 'p6', type: 'book', color: '#003c52', dx: '-68vw', dy: '-38vh', rot: '-15deg', delay: '130ms', size: 22 },
  { id: 'p7', type: 'music', label: '♫', color: '#fead06', dx: '-14vw', dy: '-74vh', rot: '14deg', delay: '150ms', size: 26 },
  { id: 'p8', type: 'code', label: '[ ]', color: '#03704e', dx: '-78vw', dy: '-66vh', rot: '20deg', delay: '170ms', size: 22 },
  { id: 'p9', type: 'sparkle', label: '✦', color: '#fead06', dx: '-58vw', dy: '-78vh', rot: '-35deg', delay: '190ms', size: 24 },
  { id: 'p10', type: 'orb', color: '#03704e', dx: '-84vw', dy: '-24vh', rot: '0deg', delay: '210ms', size: 16 },
  { id: 'p11', type: 'code', label: '( )', color: '#003c52', dx: '-38vw', dy: '-82vh', rot: '-22deg', delay: '230ms', size: 20 },
  { id: 'p12', type: 'sparkle', label: '✦', color: '#fead06', dx: '-86vw', dy: '-52vh', rot: '60deg', delay: '250ms', size: 20 },
  { id: 'p13', type: 'book', color: '#03704e', dx: '-46vw', dy: '-28vh', rot: '12deg', delay: '270ms', size: 22 },
  { id: 'p14', type: 'music', label: '♪', color: '#fead06', dx: '-72vw', dy: '-84vh', rot: '-16deg', delay: '290ms', size: 24 },
  { id: 'p15', type: 'orb', color: '#fead06', dx: '-28vw', dy: '-48vh', rot: '0deg', delay: '310ms', size: 12 },
  { id: 'p16', type: 'code', label: '{ }', color: '#03704e', dx: '-90vw', dy: '-78vh', rot: '26deg', delay: '330ms', size: 24 },
  { id: 'p17', type: 'sparkle', label: '✦', color: '#fead06', dx: '-12vw', dy: '-44vh', rot: '30deg', delay: '350ms', size: 18 },
  { id: 'p18', type: 'code', label: '</>', color: '#003c52', dx: '-64vw', dy: '-56vh', rot: '-14deg', delay: '370ms', size: 22 },
  { id: 'p19', type: 'orb', color: '#03704e', dx: '-50vw', dy: '-86vh', rot: '0deg', delay: '390ms', size: 14 },
  { id: 'p20', type: 'music', label: '♫', color: '#fead06', dx: '-82vw', dy: '-14vh', rot: '18deg', delay: '410ms', size: 24 },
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
    <>
      {isAnimating && (
        <div key={burstKey} className="saraswati-fullscreen-burst" aria-hidden="true">
          <div className="saraswati-light-wave" />
          {FULLSCREEN_PARTICLES.map((p) => (
            <span
              key={p.id}
              className={`saraswati-sur-particle${
                p.type === 'orb' ? ' saraswati-light-orb' : ''
              }${p.type === 'sparkle' ? ' saraswati-sparkle-glow' : ''}`}
              style={{
                '--sur-dx': p.dx,
                '--sur-dy': p.dy,
                '--sur-rot': p.rot,
                '--sur-delay': p.delay,
                color: p.color,
                fontSize: `${p.size}px`,
                width: p.type === 'orb' ? `${p.size}px` : undefined,
                height: p.type === 'orb' ? `${p.size}px` : undefined,
              }}
            >
              {p.type === 'book' && (
                <svg
                  width={p.size}
                  height={p.size}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                  <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                </svg>
              )}
              {p.type !== 'book' && p.type !== 'orb' && p.label}
            </span>
          ))}
        </div>
      )}

      <div className="saraswati-widget-wrap">
        <button
          type="button"
          onClick={handleClick}
          className={`saraswati-medallion${isAnimating ? ' is-playing' : ''}`}
          title="Click for Veena knowledge surs"
          aria-label="Play Veena knowledge animation"
        >
          <img
            src="/saraswati-mata.jpg"
            alt="Saraswati Mata playing Veena"
            loading="lazy"
            decoding="async"
            width={56}
            height={56}
          />
        </button>
      </div>
    </>
  );
}
