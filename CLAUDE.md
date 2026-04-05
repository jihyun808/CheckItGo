# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install          # Install dependencies
npm start            # Start Expo dev server (opens QR code for Expo Go)
npm run ios          # Start with iOS simulator
npm run android      # Start with Android emulator
npm run web          # Start web version
npm run lint         # Run ESLint via expo lint
npm run reset-project  # Move starter code to app-example/, reset app/ to blank
```

There is no test runner configured in this project.

## Architecture

**CheckItGo** is an Expo + React Native app using **expo-router** for file-based routing.

### Routing
- `app/_layout.tsx` — Root layout: wraps everything in `ThemeProvider`, registers the `(tabs)` group and a `modal` screen on the Stack
- `app/(tabs)/_layout.tsx` — Tab bar layout with two tabs: Home and Explore
- New screens go in `app/` or `app/(tabs)/`; expo-router infers routes from file paths

### Theming
- `constants/theme.ts` exports `Colors` (light/dark palettes) and `Fonts` (platform-aware font stacks)
- `hooks/use-theme-color.ts` — utility hook to pick the right color for the current scheme; accepts per-component overrides via `{ light, dark }` props
- `hooks/use-color-scheme.ts` — thin wrapper around React Native's color scheme detection (has a `.web.ts` variant for web)
- `components/themed-text.tsx` and `components/themed-view.tsx` — pre-wired components that consume `useThemeColor`

### Path alias
`@/` maps to the repo root (configured in `tsconfig.json`), so imports look like `@/components/...`, `@/hooks/...`, `@/constants/...`.

### Platform-specific files
expo-router / Metro resolves `.ios.tsx` before `.tsx` on iOS. Use this convention for any iOS-specific component variants (example: `components/ui/icon-symbol.ios.tsx`).
