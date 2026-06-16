import type { Config } from 'tailwindcss';

/**
 * MUTFAK designsysteem — "espresso" basis met terracotta / amber / goud accenten.
 * Warm-oosters maar strak. Alle kleur-tokens hier; componenten verwijzen ernaar.
 */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Espresso basis (donker) — oplopend van bijna-zwart naar warm bruin
        espresso: {
          950: '#140d09',
          900: '#1c130d',
          850: '#241811',
          800: '#2d1f16',
          700: '#3b2a1e',
          600: '#4d3829',
          500: '#624835',
        },
        // Terracotta — primaire actie-accent
        terracotta: {
          50: '#fbf1ec',
          100: '#f6ddd0',
          200: '#eab69e',
          300: '#df8f6c',
          400: '#d47a52',
          500: '#c9683f',
          600: '#b0512c',
          700: '#8f3f23',
          800: '#6e311d',
          900: '#4f2417',
        },
        // Amber — secundair accent / "deze week"
        amber: {
          50: '#fdf6e9',
          100: '#f9e7c2',
          200: '#f2cd84',
          300: '#eab647',
          400: '#e0a019',
          500: '#c8870e',
          600: '#a36c0c',
          700: '#7c520c',
          800: '#573a0b',
          900: '#3a2708',
        },
        // Goud — subtiel premium accent, randen / highlights
        gold: {
          300: '#e8cd8a',
          400: '#d9b35e',
          500: '#c69a3e',
        },
        // Neutralen, warm getint (geen koud grijs)
        sand: {
          50: '#faf6f1',
          100: '#f1e9df',
          200: '#e3d4c3',
          300: '#cdb59c',
          400: '#b08f73',
          500: '#8f6f55',
        },
        // Semantisch
        urgent: '#d6452f', // Dringend
        success: '#5a8f5a',
        info: '#5a7d8f',
      },
      fontFamily: {
        // Display: karaktervolle maar leesbare sans (Bricolage Grotesque)
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        // Body: helder en hoog leesbaar van afstand (Inter)
        body: ['Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        // Kiosk-vriendelijke schaal: leesbaar op 1-2 meter
        'kiosk-sm': ['1.05rem', { lineHeight: '1.5rem' }],
        'kiosk-base': ['1.25rem', { lineHeight: '1.8rem' }],
        'kiosk-lg': ['1.6rem', { lineHeight: '2rem' }],
        'kiosk-xl': ['2.2rem', { lineHeight: '2.5rem' }],
      },
      borderRadius: {
        xl: '1rem',
        '2xl': '1.4rem',
        '3xl': '2rem',
      },
      boxShadow: {
        // Diepte via warme schaduwen i.p.v. plat grijs
        card: '0 1px 2px rgba(0,0,0,0.4), 0 8px 24px -12px rgba(0,0,0,0.55)',
        raised: '0 2px 4px rgba(0,0,0,0.45), 0 18px 40px -20px rgba(0,0,0,0.6)',
        glow: '0 0 0 1px rgba(198,154,62,0.18), 0 8px 30px -10px rgba(201,104,63,0.35)',
        inset: 'inset 0 1px 0 rgba(255,255,255,0.04)',
      },
      backgroundImage: {
        'espresso-grain':
          'radial-gradient(1200px 600px at 15% -10%, rgba(201,104,63,0.10), transparent 60%), radial-gradient(900px 500px at 100% 0%, rgba(224,160,25,0.08), transparent 55%)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-urgent': {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(214,69,47,0.0)' },
          '50%': { boxShadow: '0 0 0 6px rgba(214,69,47,0.12)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.25s ease-out',
        'pulse-urgent': 'pulse-urgent 2.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;
