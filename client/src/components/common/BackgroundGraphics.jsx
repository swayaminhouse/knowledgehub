import React from 'react';

const MOTIFS = [
  // Open Book
  {
    id: 'book-1',
    color: 'navy',
    anim: 'a',
    pos: { top: '8%', left: '6%' },
    size: 56,
    mobile: true,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
      </svg>
    ),
  },
  // Connected Knowledge Nodes
  {
    id: 'nodes-1',
    color: 'emerald',
    anim: 'b',
    pos: { top: '14%', right: '8%' },
    size: 64,
    mobile: true,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="6" cy="6" r="2.5" />
        <circle cx="18" cy="7" r="2.5" />
        <circle cx="12" cy="18" r="2.5" />
        <path d="M8.3 6.8l7.2.4M7.2 8.2l3.6 7.5M16.6 9.1l-3.4 6.6" />
      </svg>
    ),
  },
  // Code Brackets
  {
    id: 'code-1',
    color: 'navy',
    anim: 'c',
    pos: { top: '38%', left: '14%' },
    size: 52,
    mobile: false,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="16 18 22 12 16 6" />
        <polyline points="8 6 2 12 8 18" />
        <line x1="14" y1="4" x2="10" y2="20" />
      </svg>
    ),
  },
  // Sparkles
  {
    id: 'sparkle-1',
    color: 'gold',
    anim: 'a',
    pos: { top: '28%', right: '22%' },
    size: 46,
    mobile: false,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3l1.8 4.8L18.5 9.5l-4.7 1.7L12 16l-1.8-4.8L5.5 9.5l4.7-1.7z" />
        <path d="M19 16l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
      </svg>
    ),
  },
  // Document / Note
  {
    id: 'doc-1',
    color: 'emerald',
    anim: 'b',
    pos: { top: '58%', right: '10%' },
    size: 54,
    mobile: true,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="8" y1="13" x2="16" y2="13" />
        <line x1="8" y1="17" x2="13" y2="17" />
      </svg>
    ),
  },
  // Lightbulb / Idea
  {
    id: 'bulb-1',
    color: 'gold',
    anim: 'c',
    pos: { bottom: '18%', left: '8%' },
    size: 52,
    mobile: true,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 18h6" />
        <path d="M10 22h4" />
        <path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14" />
      </svg>
    ),
  },
  // Connected Nodes 2
  {
    id: 'nodes-2',
    color: 'navy',
    anim: 'a',
    pos: { bottom: '12%', left: '42%' },
    size: 58,
    mobile: false,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="5" r="2.2" />
        <circle cx="5" cy="17" r="2.2" />
        <circle cx="19" cy="17" r="2.2" />
        <path d="M10.8 6.9L6.2 15.1M13.2 6.9l4.6 8.2M7.2 17h9.6" />
      </svg>
    ),
  },
  // Book 2
  {
    id: 'book-2',
    color: 'emerald',
    anim: 'c',
    pos: { top: '48%', left: '46%' },
    size: 50,
    mobile: false,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      </svg>
    ),
  },
  // Code Brackets 2
  {
    id: 'code-2',
    color: 'navy',
    anim: 'b',
    pos: { bottom: '10%', right: '18%' },
    size: 48,
    mobile: false,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="16 18 22 12 16 6" />
        <polyline points="8 6 2 12 8 18" />
      </svg>
    ),
  },
  // Sparkles 2
  {
    id: 'sparkle-2',
    color: 'gold',
    anim: 'b',
    pos: { top: '72%', left: '24%' },
    size: 42,
    mobile: false,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3l1.8 4.8L18.5 9.5l-4.7 1.7L12 16l-1.8-4.8L5.5 9.5l4.7-1.7z" />
      </svg>
    ),
  },
];

export function BackgroundGraphics() {
  return (
    <div className="kh-bg-layer" aria-hidden="true">
      {MOTIFS.map((item) => (
        <div
          key={item.id}
          className={`kh-bg-item kh-bg-${item.color} kh-bg-anim-${item.anim}${
            item.mobile ? '' : ' kh-bg-desktop-only'
          }`}
          style={{
            ...item.pos,
            width: item.size,
            height: item.size,
          }}
        >
          {item.svg}
        </div>
      ))}
    </div>
  );
}
