/**
 * 공통 앱 헤더 컴포넌트
 *
 * [Props]
 * - title: 헤더 타이틀
 * - rightLabel: 우측 보조 텍스트 (선택)
 * - onRightPress: 우측 텍스트 탭 핸들러. 전달 시 터치 가능하게 변경 (선택)
 * - showBack: 뒤로가기 버튼 표시 여부 (기본 false)
 * - onBack: 뒤로가기 커스텀 핸들러 (미전달 시 router.back() 사용)
 */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';

import { AppColors } from '@/constants/theme';

type Props = {
  title: string;
  rightLabel?: string;
  onRightPress?: () => void;
  showBack?: boolean;
  onBack?: () => void;
};

export function AppHeader({ title, rightLabel, onRightPress, showBack = false, onBack }: Props) {
  const handleBack = () => {
    if (onBack) onBack();
    else router.back();
  };

  return (
    <View style={styles.header}>
      {/* 왼쪽: 뒤로가기 버튼 or 빈 공간 */}
      <View style={styles.side}>
        {showBack && (
          <TouchableOpacity style={styles.backBtn} onPress={handleBack} activeOpacity={0.7}>
            <Text style={styles.backArrow}>‹</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* 가운데: 타이틀 + 액센트 바 */}
      <View style={styles.titleWrap}>
        <View style={styles.accentBar} />
        <Text style={styles.title}>{title}</Text>
      </View>

      {/* 오른쪽: 보조 텍스트 or 빈 공간
          onRightPress 전달 시 TouchableOpacity로 감싸 터치 가능하게 변경 */}
      <View style={[styles.side, styles.sideRight]}>
        {rightLabel && onRightPress ? (
          <TouchableOpacity onPress={onRightPress} activeOpacity={0.7}>
            <Text style={styles.rightLabel}>{rightLabel}</Text>
          </TouchableOpacity>
        ) : rightLabel ? (
          <Text style={styles.rightLabel}>{rightLabel}</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: AppColors.border,
    backgroundColor: AppColors.white,
  },
  side: {
    width: 60,
    alignItems: 'flex-start',
  },
  sideRight: {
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
