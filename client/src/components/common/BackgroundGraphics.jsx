import React from 'react';

const MOTIFS = [
  // 1. Open Book (Duotone)
  {
    id: 'book-1',
    color: 'navy',
    anim: 'a',
    pos: { top: '6%', left: '5%' },
    size: 88,
    mobile: true,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" fill="currentColor" fillOpacity="0.16" />
        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" fill="currentColor" fillOpacity="0.08" />
      </svg>
    ),
  },
  // 2. Connected Knowledge Nodes
  {
    id: 'nodes-1',
    color: 'emerald',
    anim: 'orbit',
    pos: { top: '10%', right: '7%' },
    size: 96,
    mobile: true,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="6" cy="6" r="2.6" fill="currentColor" fillOpacity="0.25" />
        <circle cx="18" cy="7" r="2.6" fill="currentColor" fillOpacity="0.25" />
        <circle cx="12" cy="18" r="2.6" fill="currentColor" fillOpacity="0.25" />
        <path d="M8.5 6.8l7 .4M7.3 8.3l3.5 7.3M16.5 9.2l-3.3 6.5" />
      </svg>
    ),
  },
  // 3. Sparkles Cluster
  {
    id: 'sparkle-1',
    color: 'gold',
    anim: 'twinkle',
    pos: { top: '20%', left: '26%' },
    size: 74,
    mobile: false,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3l1.9 5L19 10l-5.1 2L12 17l-1.9-5L5 10l5.1-2z" fill="currentColor" fillOpacity="0.26" />
        <path d="M19 16l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="currentColor" fillOpacity="0.35" />
      </svg>
    ),
  },
  // 4. Graduation Cap
  {
    id: 'cap-1',
    color: 'navy',
    anim: 'b',
    pos: { top: '24%', right: '22%' },
    size: 86,
    mobile: false,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 10l-10-5-10 5 10 5 10-5z" fill="currentColor" fillOpacity="0.18" />
        <path d="M6 12v5c3 3 9 3 12 0v-5" />
        <path d="M22 10v6" />
      </svg>
    ),
  },
  // 5. Code Brackets
  {
    id: 'code-1',
    color: 'navy',
    anim: 'c',
    pos: { top: '38%', left: '10%' },
    size: 80,
    mobile: false,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="16 18 22 12 16 6" />
        <polyline points="8 6 2 12 8 18" />
        <line x1="14" y1="4" x2="10" y2="20" />
      </svg>
    ),
  },
  // 6. Document / Note
  {
    id: 'doc-1',
    color: 'emerald',
    anim: 'a',
    pos: { top: '42%', right: '6%' },
    size: 84,
    mobile: true,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" fill="currentColor" fillOpacity="0.14" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="8" y1="13" x2="16" y2="13" />
        <line x1="8" y1="17" x2="13" y2="17" />
      </svg>
    ),
  },
  // 7. Lightbulb / Idea
  {
    id: 'bulb-1',
    color: 'gold',
    anim: 'twinkle',
    pos: { top: '52%', left: '34%' },
    size: 82,
    mobile: false,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14z" fill="currentColor" fillOpacity="0.22" />
        <path d="M9 18h6" />
        <path d="M10 22h4" />
      </svg>
    ),
  },
  // 8. Network Hub
  {
    id: 'nodes-2',
    color: 'emerald',
    anim: 'orbit',
    pos: { top: '55%', right: '28%' },
    size: 92,
    mobile: false,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="2.8" fill="currentColor" fillOpacity="0.25" />
        <circle cx="5" cy="6" r="2" fill="currentColor" fillOpacity="0.18" />
        <circle cx="19" cy="6" r="2" fill="currentColor" fillOpacity="0.18" />
        <circle cx="5" cy="18" r="2" fill="currentColor" fillOpacity="0.18" />
        <circle cx="19" cy="18" r="2" fill="currentColor" fillOpacity="0.18" />
        <path d="M6.6 7.4l3.6 3.1M17.4 7.4l-3.6 3.1M6.6 16.6l3.6-3.1M17.4 16.6l-3.6-3.1" />
      </svg>
    ),
  },
  // 9. Bookmark / Library
  {
    id: 'book-2',
    color: 'navy',
    anim: 'b',
    pos: { bottom: '20%', left: '7%' },
    size: 82,
    mobile: true,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" fill="currentColor" fillOpacity="0.15" />
      </svg>
    ),
  },
  // 10. Sparkle Accent 2
  {
    id: 'sparkle-2',
    color: 'gold',
    anim: 'twinkle',
    pos: { bottom: '26%', left: '24%' },
    size: 70,
    mobile: false,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2l2.1 5.6L20 10l-5.9 2.4L12 18l-2.1-5.6L4 10l5.9-2.4z" fill="currentColor" fillOpacity="0.28" />
      </svg>
    ),
  },
  // 11. Compass / Explore
  {
    id: 'compass-1',
    color: 'emerald',
    anim: 'orbit',
    pos: { top: '34%', left: '54%' },
    size: 78,
    mobile: false,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9.5" fill="currentColor" fillOpacity="0.12" />
        <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" fill="currentColor" fillOpacity="0.26" />
      </svg>
    ),
  },
  // 12. Code Brackets 2
  {
    id: 'code-2',
    color: 'navy',
    anim: 'c',
    pos: { bottom: '12%', right: '14%' },
    size: 86,
    mobile: true,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="16 18 22 12 16 6" />
        <polyline points="8 6 2 12 8 18" />
        <line x1="14" y1="4" x2="10" y2="20" />
      </svg>
    ),
  },
  // 13. Layers / Stack
  {
    id: 'layers-1',
    color: 'emerald',
    anim: 'a',
    pos: { bottom: '10%', left: '46%' },
    size: 80,
    mobile: false,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 2 2 7 12 12 22 7 12 2" fill="currentColor" fillOpacity="0.22" />
        <polyline points="2 12 12 17 22 12" />
        <polyline points="2 17 12 22 22 17" />
      </svg>
    ),
  },
  // 14. Link / Resource
  {
    id: 'link-1',
    color: 'gold',
    anim: 'b',
    pos: { top: '8%', left: '52%' },
    size: 72,
    mobile: false,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
      </svg>
    ),
  },
  // 15. Nodes 3
  {
    id: 'nodes-3',
    color: 'navy',
    anim: 'c',
    pos: { bottom: '34%', right: '18%' },
    size: 84,
    mobile: false,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="5" r="2.4" fill="currentColor" fillOpacity="0.24" />
        <circle cx="5" cy="17" r="2.4" fill="currentColor" fillOpacity="0.24" />
        <circle cx="19" cy="17" r="2.4" fill="currentColor" fillOpacity="0.24" />
        <path d="M10.8 6.9L6.2 15.1M13.2 6.9l4.6 8.2M7.2 17h9.6" />
      </svg>
    ),
  },
  // 16. Sparkle 3
  {
    id: 'sparkle-3',
    color: 'gold',
    anim: 'twinkle',
    pos: { top: '68%', right: '42%' },
    size: 72,
    mobile: true,
    svg: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3l1.9 5L19 10l-5.1 2L12 17l-1.9-5L5 10l5.1-2z" fill="currentColor" fillOpacity="0.26" />
      </svg>
    ),
  },
];

export function BackgroundGraphics() {
  return (
    <div className="kh-bg-layer" aria-hidden="true">
      {/* Soft ambient gradient blobs */}
      <div className="kh-bg-blob kh-bg-blob-1" />
      <div className="kh-bg-blob kh-bg-blob-2" />
      <div className="kh-bg-blob kh-bg-blob-3" />

      {/* Faint constellation connecting lines */}
      <svg
        className="kh-bg-constellation kh-bg-desktop-only"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
      >
        <path
          d="M110 90 L380 210 L760 110 L1280 140 M180 390 L520 490 L980 510 L1320 410 M140 720 L680 800 L1180 760"
          fill="none"
          stroke="#003c52"
          strokeWidth="1.2"
          strokeDasharray="6 10"
        />
        <path
          d="M380 210 L520 490 L680 800 M760 110 L980 510 L1180 760"
          fill="none"
          stroke="#03704e"
          strokeWidth="1.1"
          strokeDasharray="5 12"
        />
      </svg>

      {/* Animated knowledge motifs */}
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
