import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./tokens/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: {
        DEFAULT: "1rem",
        sm: "1rem",
        md: "1.5rem",
        lg: "2rem",
      },
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      screens: {
        xs: "375px",
        sm: "390px",
        md: "768px",
        lg: "1024px",
        // Store-layout breakpoints (master plan §6)
        tablet: "768px",
        desktop: "1280px",
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        surface: "hsl(var(--surface))",
        "surface-elevated": "hsl(var(--surface-elevated))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
          dark: "hsl(var(--primary-dark))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        // Zone colors — permanent category ownership
        zone: {
          overview: "var(--zone-overview)",
          form: "var(--zone-form)",
          splits: "var(--zone-splits)",
          gamelog: "var(--zone-gamelog)",
          advanced: "var(--zone-advanced)",
          props: "var(--zone-props)",
          history: "var(--zone-history)",
          roster: "var(--zone-roster)",
          schedule: "var(--zone-schedule)",
          betting: "var(--zone-betting)",
          matchup: "var(--zone-matchup)",
          teamform: "var(--zone-teamform)",
          spotlight: "var(--zone-spotlight)",
        },
        heat: {
          positive: "var(--heat-positive)",
          negative: "var(--heat-negative)",
        },
      },
      spacing: {
        "safe-top": "env(safe-area-inset-top)",
        "safe-bottom": "env(safe-area-inset-bottom)",
        // Design scale: 4 / 8 / 12 / 16 / 24 / 32 / 48
        1: "4px",
        2: "8px",
        3: "12px",
        4: "16px",
        5: "24px",
        6: "32px",
        7: "48px",
        "section": "var(--section-gap)",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        tile: "var(--radius-tile)",
        card: "var(--radius-card)",
        pill: "var(--radius-pill)",
      },
      fontSize: {
        "stat-hero": ["var(--text-stat-hero)", { lineHeight: "1.1", fontWeight: "700" }],
        "stat-tile": ["var(--text-stat-tile)", { lineHeight: "1.15", fontWeight: "700" }],
        "stat-table": ["var(--text-stat-table)", { lineHeight: "1.3", fontWeight: "600" }],
        label: ["var(--text-label)", { lineHeight: "1.3", fontWeight: "600", letterSpacing: "0.06em" }],
        section: ["var(--text-section)", { lineHeight: "1.3", fontWeight: "700", letterSpacing: "0.08em" }],
        delta: ["var(--text-delta)", { lineHeight: "1.3", fontWeight: "600" }],
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        slideUp: {
          "0%": { transform: "translateY(100%)" },
          "100%": { transform: "translateY(0)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "section-reveal": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "slide-up": "slideUp 0.3s ease-out",
        "fade-in": "fadeIn 0.2s ease-in",
        "section-reveal": "section-reveal 250ms ease-out both",
      },
      transitionDuration: {
        tile: "120ms",
        directory: "200ms",
        section: "250ms",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;
