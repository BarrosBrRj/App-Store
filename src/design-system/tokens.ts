/**
 * Design System Tokens
 * Mobile-First, Accessible, High-Contrast Digital Marketplace Tokens
 */

export const tokens = {
  colors: {
    bg: {
      primary: '#090d16',      // Deep slate/indigo obsidian
      secondary: '#0f172a',    // Card & surfaces
      tertiary: '#1e293b',     // Elevated / hover surfaces
      subtle: '#334155',       // Borders & dividers
    },
    text: {
      primary: '#f8fafc',      // 98% brightness high readability
      secondary: '#94a3b8',    // Muted labels & captions
      tertiary: '#64748b',     // Subtle timestamps / hints
      inverse: '#090d16',      // Text on light badges
    },
    brand: {
      blue: '#3b82f6',
      indigo: '#6366f1',
      violet: '#8b5cf6',
      emerald: '#10b981',      // Success / free / revenue creator
      amber: '#f59e0b',        // Warning / rating stars
      rose: '#f43f5e',         // Heart / favorite
    },
  },
  radius: {
    sm: '0.375rem', // 6px
    md: '0.5rem',   // 8px
    lg: '0.75rem',  // 12px
    xl: '1rem',     // 16px
    full: '9999px',
  },
  animation: {
    fast: '150ms ease-out',
    normal: '250ms ease-out',
    spring: { type: 'spring', stiffness: 400, damping: 30 },
  },
} as const;
