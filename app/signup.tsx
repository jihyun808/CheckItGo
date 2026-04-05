/**
 * 회원가입 화면
 *
 * [현재: 데모 버전]
 * - 이메일 / 비밀번호 / 비밀번호 확인 입력
 * - 비밀번호 불일치 및 빈 칸 유효성 검사
 * - 가입 완료 → useAuth().login() 호출 후 홈으로 이동
 *
 * TODO: 실제 구현 시 교체 항목
 * - POST /api/auth/signup { email, password } 호출
 * - 이메일 중복 확인 에러 처리
 * - 성공 시 JWT 토큰 저장 → AuthContext.login() 호출
 *
 * 상세 명세: /docs/components.md
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { router } from 'expo-router';

import { AppColors } from '@/constants/theme';
import { AppHeader } from '@/components/app-header';
import { useAuth } from '@/context/auth-context';

export default function SignupScreen() {
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string; passwordConfirm?: string }>({});
  const [submitted, setSubmitted] = useState(false);

  const validate = () => {
    const next: typeof errors = {};
    if (!email.trim()) next.email = '이메일을 입력해주세요.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = '올바른 이메일 형식이 아닙니다.';
    if (!password) next.password = '비밀번호를 입력해주세요.';
    else if (password.length < 6) next.password = '비밀번호는 6자 이상이어야 합니다.';
    if (!passwordConfirm) next.passwordConfirm = '비밀번호 확인을 입력해주세요.';
    else if (password !== passwordConfirm) next.passwordConfirm = '비밀번호가 일치하지 않습니다.';
    return next;
  };

  const handleSignup = () => {
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});
    setSubmitted(true);
    // TODO: POST /api/auth/signup { email, password } 호출로 교체
    login();
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <AppHeader title="회원가입" showBack />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* 타이틀 */}
          <View style={styles.titleSection}>
            <Text style={styles.mainTitle}>책잇고 시작하기</Text>
            <Text style={styles.subTitle}>가입 후 독후 감상 기록과 AI 재추천을 이용해보세요</Text>
          </View>

          {/* 입력 폼 */}
          <View style={styles.formBox}>
            {/* 이메일 */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>이메일</Text>
              <TextInput
                style={[styles.input, errors.email ? styles.inputError : null]}
                placeholder="example@email.com"
                placeholderTextColor={AppColors.textMuted}
                value={email}
                onChangeText={(v) => { setEmail(v); setErrors((e) => ({ ...e, email: undefined })); }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="next"
              />
              {errors.email ? <Text style={styles.errorText}>{errors.email}</Text> : null}
            </View>

            {/* 비밀번호 */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>비밀번호</Text>
              <TextInput
                style={[styles.input, errors.password ? styles.inputError : null]}
                placeholder="6자 이상 입력하세요"
                placeholderTextColor={AppColors.textMuted}
                value={password}
                onChangeText={(v) => { setPassword(v); setErrors((e) => ({ ...e, password: undefined })); }}
                secureTextEntry
                returnKeyType="next"
              />
              {errors.password ? <Text style={styles.errorText}>{errors.password}</Text> : null}
            </View>

            {/* 비밀번호 확인 */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>비밀번호 확인</Text>
              <TextInput
                style={[styles.input, errors.passwordConfirm ? styles.inputError : null]}
                placeholder="비밀번호를 다시 입력하세요"
                placeholderTextColor={AppColors.textMuted}
                value={passwordConfirm}
                onChangeText={(v) => { setPasswordConfirm(v); setErrors((e) => ({ ...e, passwordConfirm: undefined })); }}
                secureTextEntry
                returnKeyType="done"
                onSubmitEditing={handleSignup}
              />
              {errors.passwordConfirm ? (
                <Text style={styles.errorText}>{errors.passwordConfirm}</Text>
              ) : null}
            </View>
          </View>

          {/* 가입 버튼 */}
          <TouchableOpacity style={styles.signupBtn} onPress={handleSignup} activeOpacity={0.85}>
            <Text style={styles.signupBtnText}>가입하기</Text>
          </TouchableOpacity>

          {/* 로그인으로 돌아가기 */}
          <View style={styles.loginRow}>
            <Text style={styles.loginRowText}>이미 계정이 있으신가요?</Text>
            <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7}>
              <Text style={styles.loginLink}>로그인</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.note}>* 데모 버전: 실제 서버 연동 없이 가입 처리됩니다</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: AppColors.white,
  },
  flex: {
    flex: 1,
  },
  content: {
    padding: 24,
    paddingBottom: 40,
    gap: 24,
  },
  titleSection: {
    gap: 6,
  },
  mainTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: AppColors.text,
  },
  subTitle: {
    fontSize: 13,
    color: AppColors.textSub,
    lineHeight: 20,
  },
  formBox: {
    gap: 16,
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: AppColors.text,
  },
  input: {
    borderWidth: 1.5,
    borderColor: AppColors.chipBorder,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: AppColors.text,
    backgroundColor: AppColors.white,
  },
  inputError: {
    borderColor: '#EF4444',
  },
  errorText: {
    fontSize: 12,
    color: '#EF4444',
  },
  signupBtn: {
    backgroundColor: AppColors.primary,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  signupBtnText: {
    color: AppColors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  loginRowText: {
    fontSize: 13,
    color: AppColors.textSub,
  },
  loginLink: {
    fontSize: 13,
    color: AppColors.accent,
    fontWeight: '600',
  },
  note: {
    fontSize: 11,
    color: AppColors.textMuted,
    textAlign: 'center',
  },
});
