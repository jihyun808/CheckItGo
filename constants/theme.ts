import { Platform } from 'react-native';

// 책잇고 디자인 시스템 컬러
export const AppColors = {
  primary: '#3D35B5',       // 메인 버튼, 주요 액션
  accent: '#6B5CE7',        // 감정 칩 선택 상태, AI 추천 텍스트
  lavenderbg: '#EDEAFF',    // AI 추천 이유 박스, 태그 칩 배경
  screenBg: '#F7F7F9',      // 스크린 배경
  cardBg: '#FFFFFF',        // 카드 배경
  text: '#1A1A1A',          // 본문 텍스트
  textSub: '#888888',       // 보조 텍스트 (저자, 거리 등)
  textMuted: '#AAAAAA',     // 데모 라벨 등 희미한 텍스트
  border: '#F0F0F0',        // 구분선, 카드 테두리
  chipBorder: '#DDDDDD',    // 감정 칩 기본 테두리
  badgeGreen: '#22C55E',    // 대출 가능 배지
  badgeOrange: '#F97316',   // 대출 중 배지
  white: '#FFFFFF',
};

const tintColorLight = '#0a7ea4';
const tintColorDark = '#fff';

export const Colors = {
  light: {
    text: '#11181C',
    background: '#fff',
    tint: tintColorLight,
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: tintColorDark,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: tintColorDark,
  },
};

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
