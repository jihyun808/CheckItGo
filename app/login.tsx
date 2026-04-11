/**
 * 로그인 화면
 *
 * POST /api/auth/login { email, password } → { accessToken, user }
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
import { login as apiLogin } from '@/services/api';

export default function LoginScreen() {
  const { loginWithToken } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setError('이메일과 비밀번호를 입력해주세요.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await apiLogin(email.trim(), password);
      loginWithToken(res.accessToken);
      router.back();
    } catch (err: any) {
      const msg = err.message;
      if (msg === 'INVALID_CREDENTIALS') {
        setError('이메일 또는 비밀번호가 올바르지 않습니다.');
      } else {
        setError('로그인 중 오류가 발생했습니다.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <AppHeader title="로그인" showBack />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.descBox}>
            <Text style={styles.descTitle}>로그인하면 더 많은 기능을 이용할 수 있어요</Text>
            <Text style={styles.descItem}>• 독후 감상 기록</Text>
            <Text style={styles.descItem}>• 이력 기반 AI 재추천</Text>
          </View>

          <View style={styles.formBox}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>이메일</Text>
              <TextInput
                style={styles.input}
                placeholder="example@email.com"
                placeholderTextColor={AppColors.textMuted}
                value={email}
                onChangeText={(v) => { setEmail(v); setError(''); }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="next"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>비밀번호</Text>
              <TextInput
                style={styles.input}
                placeholder="비밀번호를 입력하세요"
                placeholderTextColor={AppColors.textMuted}
                value={password}
                onChangeText={(v) => { setPassword(v); setError(''); }}
                secureTextEntry
                returnKeyType="done"
                onSubmitEditing={handleLogin}
              />
            </View>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}
          </View>

          <View style={styles.btnGroup}>
            <TouchableOpacity
              style={[styles.loginBtn, loading && styles.loginBtnDisabled]}
              onPress={handleLogin}
              activeOpacity={0.85}
              disabled={loading}
            >
              <Text style={styles.loginBtnText}>
                {loading ? '로그인 중...' : '로그인'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.signupBtn}
              onPress={() => router.push('/signup')}
              activeOpacity={0.7}
            >
              <Text style={styles.signupBtnText}>회원가입</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: AppColors.white },
  flex: { flex: 1 },
  content: { padding: 24, paddingBottom: 40, gap: 20 },
  descBox: {
    backgroundColor: AppColors.lavenderbg, borderRadius: 14, padding: 20, gap: 6,
  },
  descTitle: { fontSize: 15, fontWeight: '700', color: AppColors.text, marginBottom: 2 },
  descItem: { fontSize: 13, color: AppColors.textSub, lineHeight: 20 },
  formBox: { gap: 14 },
  inputGroup: { gap: 6 },
  inputLabel: { fontSize: 13, fontWeight: '600', color: AppColors.text },
  input: {
    borderWidth: 1.5, borderColor: AppColors.chipBorder, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 14,
    color: AppColors.text, backgroundColor: AppColors.white,
  },
  errorText: { fontSize: 12, color: '#EF4444', marginTop: -4 },
  btnGroup: { gap: 10 },
  loginBtn: {
    backgroundColor: AppColors.primary, borderRadius: 14,
    paddingVertical: 15, alignItems: 'center',
  },
  loginBtnDisabled: { backgroundColor: AppColors.chipBorder },
  loginBtnText: { color: AppColors.white, fontSize: 16, fontWeight: '700' },
  signupBtn: {
    borderRadius: 14, paddingVertical: 15, alignItems: 'center',
    borderWidth: 1.5, borderColor: AppColors.chipBorder,
  },
  signupBtnText: { color: AppColors.textSub, fontSize: 15, fontWeight: '600' },
});
