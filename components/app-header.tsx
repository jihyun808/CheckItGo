/**
 * 공통 앱 헤더 컴포넌트
 *
 * [Props]
 * - title: 헤더 타이틀 (일반 화면)
 * - logoSource: 로고 이미지 (홈 화면 — 전달 시 타이틀 대신 왼쪽에 표시)
 * - rightLabel: 우측 보조 텍스트 (선택)
 * - onRightPress: 우측 텍스트 탭 핸들러 (선택)
 * - showBack: 뒤로가기 버튼 표시 여부 (기본 false)
 * - onBack: 뒤로가기 커스텀 핸들러 (미전달 시 router.back() 사용)
 *
 * 레이아웃 전략:
 *   홈(로고 모드) : [로고 — flex:1] [오른쪽 라벨]
 *   일반 화면     : [왼쪽 flex:1] [타이틀 — 자연 너비] [오른쪽 flex:1]
 *                  → 양쪽 flex:1 이 동일하므로 타이틀이 항상 정확히 가운데
 */

import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, ImageSourcePropType } from 'react-native';
import { router } from 'expo-router';

import { AppColors } from '@/constants/theme';

type Props = {
  title?: string;
  logoSource?: ImageSourcePropType;
  rightLabel?: string;
  onRightPress?: () => void;
  showBack?: boolean;
  onBack?: () => void;
};

export function AppHeader({ title, logoSource, rightLabel, onRightPress, showBack = false, onBack }: Props) {
  const handleBack = () => {
    if (onBack) onBack();
    else router.back();
  };

  const rightContent = rightLabel ? (
    onRightPress ? (
      <TouchableOpacity onPress={onRightPress} activeOpacity={0.7}>
        <Text style={styles.rightLabel}>{rightLabel}</Text>
      </TouchableOpacity>
    ) : (
      <Text style={styles.rightLabel}>{rightLabel}</Text>
    )
  ) : null;

  // ── 홈 화면: 로고 왼쪽, 오른쪽 라벨 ──────────────────────────────
  if (logoSource) {
    return (
      <View style={styles.header}>
        <View style={styles.logoSide}>
          <Image source={logoSource} style={styles.logo} resizeMode="contain" />
        </View>
        <View style={styles.rightSide}>
          {rightContent}
        </View>
      </View>
    );
  }

  // ── 일반 화면: 왼쪽 flex:1 | 타이틀 가운데 | 오른쪽 flex:1 ──────
  return (
    <View style={styles.header}>
      <View style={styles.leftSide}>
        {showBack && (
          <TouchableOpacity style={styles.backBtn} onPress={handleBack} activeOpacity={0.7}>
            <Text style={styles.backArrow}>‹</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.titleWrap}>
        <View style={styles.accentBar} />
        <Text style={styles.title}>{title}</Text>
      </View>

      <View style={[styles.leftSide, styles.rightSide]}>
        {rightContent}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: AppColors.border,
    backgroundColor: AppColors.white,
  },
  // 홈 로고 왼쪽 영역 (flex:1 → 나머지 공간 다 차지)
  logoSide: {
    flex: 1,
    alignItems: 'flex-start',
  },
  logo: {
    height: 32,
    width: 120,
  },
  // 일반 화면 왼쪽/오른쪽 공통 (flex:1로 동일 비율 → 타이틀 정확히 가운데)
  leftSide: {
    flex: 1,
    alignItems: 'flex-start',
  },
  rightSide: {
    alignItems: 'flex-end',
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: AppColors.lavenderbg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: {
    fontSize: 24,
    color: AppColors.accent,
    lineHeight: 28,
    fontWeight: '300',
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  accentBar: {
    width: 4,
    height: 18,
    borderRadius: 2,
    backgroundColor: AppColors.accent,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: AppColors.text,
  },
  rightLabel: {
    fontSize: 12,
    color: AppColors.textSub,
    textAlign: 'right',
  },
});
