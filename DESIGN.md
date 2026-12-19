# EcoSave Design System (`DESIGN.md`)

Extracted from Google Stitch Project `7470123635265987050` for **EcoSave** (Android-first React Native + Expo Router + Tamagui).

## 1. Color Palette (`src/core/theme/colors.ts`)
- **Primary (Emerald Green):** `#10b981` (`colors.primary`)
- **Primary Dark (Deep Forest):** `#006c49` (`colors.primaryDark`)
- **Primary Soft (Mint Tint):** `#ecfdf5` (`colors.primarySoft`)
- **Screen Background:** `#f9f9ff` (`colors.background`)
- **Card / Surface:** `#ffffff` (`colors.surface`)
- **Muted Surface:** `#f3f4f6` (`colors.surfaceMuted`)
- **Border:** `#e5e7eb` (`colors.border`)
- **Text Primary:** `#111827` (`colors.text`)
- **Text Secondary:** `#6b7280` (`colors.textMuted`)
- **Semantic:** Success `#10b981`, Warning `#f59e0b` (`#fffbeb`), Error `#ef4444` (`#fef2f2`), Info / Community 0đ `#2563eb` (`#eff6ff`).

## 2. Typography
- **Font Family:** `Plus Jakarta Sans` (mapped via Expo/Tamagui typography scale).
- **Hierarchy:** `h1` (48/56, 700), `h2` (32/40, 700), `subhead` (18/24, 600), `body` (16/24, 400), `caption` (12/16, 500).
- **Strict RN Rule:** Never nest `<Text>`/`<AppText>` inside another `<Text>`/`<AppText>`. All short badges, pills, and tab labels enforce `numberOfLines={1}`.

## 3. Spacing & Radii
- **Spacing:** `xs: 4`, `sm: 8`, `md: 16`, `lg: 24`, `xl: 32`.
- **Border Radius:** `8px` (`radius.md`) for buttons/inputs/chips; `12px–16px` (`radius.lg`–`radius.xl`) for cards and sheets; `999px` (`radius.pill`) for filter pills and status badges.

## 4. Layout & Mobile Component Standards (`D01–D25`, `E01–E05`)
- **Safe Areas:** Every screen uses `SafeAreaView` (`react-native-safe-area-context`); fixed bottom CTA bars apply `useSafeAreaInsets().bottom`.
- **Horizontal Scrollbars:** Every `ScrollView horizontal` locks an explicit `height` (`36–44px`) with `contentContainerStyle={{ alignItems: 'center' }}` to avoid Flexbox stretching on Android.
- **Module D Patterns:** 10-step progress wizard (`D01–D10`), listing management & request approval cards (`D11–D14`), checkout stepper with live hold countdown (`D15–D18`), high-contrast QR pickup card (`D20`), safe Android route map (`D21`), dark scanner viewfinder (`D22–D23`), 1–5 star review sheet (`D25`).
- **Module E Patterns:** Impact hero banner (`E01`), EcoPoints & rank progress bar (`E02`), voucher redemption cards with saved codes (`E03`), Merchant Mode live switches & KPI tiles (`E04`), reminder & security settings (`E05`).
