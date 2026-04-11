/**
 * 화면 4 · 도착 + 독서 타이머
 *
 * GET /api/bike-return (bike일 때), POST /api/review (로그인 시)
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';

import { useAuth } from '@/context/auth-context';
import { fetchBikeReturn, submitReview, BikeReturn } from '@/services/api';

import { AppColors } from '@/constants/theme';
import { AppHeader } from '@/components/app-header';

const FOCUS_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60).toString().padStart(2, '0');
  const s = (sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export default function ArrivedScreen() {
  const { isLoggedIn } = useAuth();

  const { libraryName, libraryLat, libraryLng, seats, closingTime, bookTitle, bookIsbn, transportMode } =
    useLocalSearchParams<{
      libraryName: string;
      libraryLat: string;
      libraryLng: string;
      seats: string;
      closingTime: string;
      bookTitle: string;
      bookIsbn: string;
      transportMode: string;
    }>();

  const isBike = transportMode === 'bike';

  // 타이머
  const [isRunning, setIsRunning] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [seconds, setSeconds] = useState(FOCUS_SECONDS);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // 리뷰
  const [reviewText, setReviewText] = useState('');
  const [reviewSent, setReviewSent] = useState(false);

  // 자전거 반납소
  const [bikeReturn, setBikeReturn] = useState<BikeReturn | null>(null);

  // 자전거 반납소 조회
  useEffect(() => {
    if (isBike && libraryLat && libraryLng) {
      fetchBikeReturn(Number(libraryLat), Number(libraryLng))
        .then(setBikeReturn)
        .catch(() => {});
    }
  }, [isBike, libraryLat, libraryLng]);

  // 타이머 tick
  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setSeconds((prev) => {
          if (prev <= 1) {
            setIsBreak((b) => !b);
            return isBreak ? FOCUS_SECONDS : BREAK_SECONDS;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, isBreak]);

  const handleToggleTimer = () => setIsRunning((r) => !r);
  const handleResetTimer = () => {
    setIsRunning(false);
    setIsBreak(false);
    setSeconds(FOCUS_SECONDS);
  };

  const handleSendReview = async () => {
    if (!reviewText.trim() || !bookIsbn) return;
    try {
      await submitReview(bookIsbn, reviewText.trim());
      setReviewSent(true);
    } catch {
      setReviewSent(true);
    }
  };

  const timerColor = isBreak ? '#16A34A' : AppColors.primary;

  return (
    <SafeAreaView style={styles.safe}>
      <AppHeader title="도착! 독서 모드" showBack />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.arrivalCard}>
          <Text style={styles.arrivalTitle}>{libraryName ?? '도서관'} 도착!</Text>
          <Text style={styles.arrivalSub}>
            열람실 — 현재 <Text style={styles.arrivalSeats}>{seats ?? '-'}석</Text> 여유
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{seats ?? '-'}</Text>
            <Text style={styles.statLabel}>잔여 좌석</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{closingTime || '-'}</Text>
            <Text style={styles.statLabel}>오늘 마감</Text>
          </View>
        </View>

        {/* 뽀모도로 타이머 */}
        <View style={styles.timerCard}>
          <Text style={styles.timerLabel}>독서 타이머</Text>
          <Text style={[styles.timerDisplay, { color: timerColor }]}>
            {formatTime(seconds)}
          </Text>
          <Text style={styles.timerMode}>
            {isBreak ? '☕ 휴식 모드' : '📖 뽀모도로 집중 모드'}
          </Text>

          <View style={styles.timerBtns}>
            <TouchableOpacity
              style={[styles.timerStartBtn, { backgroundColor: timerColor }]}
              onPress={handleToggleTimer}
              activeOpacity={0.85}
            >
              <Text style={styles.timerStartBtnText}>
                {isRunning ? '일시정지' : seconds === FOCUS_SECONDS ? '타이머 시작' : '계속하기'}
              </Text>
            </TouchableOpacity>
            {!isRunning && seconds !== FOCUS_SECONDS && (
              <TouchableOpacity
                style={styles.timerResetBtn}
                onPress={handleResetTimer}
                activeOpacity={0.7}
              >
                <Text style={styles.timerResetBtnText}>초기화</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={styles.notesCard}>
          {isBike && bikeReturn && (
            <View style={styles.noteRow}>
              <View style={[styles.noteDot, { backgroundColor: AppColors.accent }]} />
              <Text style={styles.noteText}>
                귀갓길 — {bikeReturn.stationName} {bikeReturn.distance}m 앞
                {' '}(거치 {bikeReturn.availableSlots}대 가능)
              </Text>
            </View>
          )}
          <View style={styles.noteRow}>
            <View style={[styles.noteDot, { backgroundColor: '#F97316' }]} />
            <Text style={styles.noteText}>
              독서 완료 후 아래에 한 줄 감상을 남기면 다음 책을 추천해드려요
            </Text>
          </View>
        </View>

        {/* 독후 감상 */}
        <View style={styles.reviewCard}>
          <Text style={styles.reviewTitle}>
            {bookTitle ? `"${bookTitle}" 어떠셨나요?` : '이 책 어떠셨나요?'}
          </Text>
          {!isLoggedIn ? (
            <View style={styles.loginPromptBox}>
              <Text style={styles.loginPromptText}>로그인 후 이용 가능합니다.</Text>
              <TouchableOpacity onPress={() => router.push('/login')} activeOpacity={0.7}>
                <Text style={styles.loginPromptLink}>로그인하기</Text>
              </TouchableOpacity>
            </View>
          ) : reviewSent ? (
            <View style={styles.reviewSentBox}>
              <Text style={styles.reviewSentText}>
                감상을 받았어요! 다음 방문 때 더 잘 맞는 책을 추천해드릴게요 📚
              </Text>
            </View>
          ) : (
            <View style={styles.inputRow}>
              <TextInput
                style={styles.textInput}
                placeholder="한 줄 감상을 남겨보세요"
                placeholderTextColor={AppColors.textMuted}
                value={reviewText}
                onChangeText={setReviewText}
                returnKeyType="send"
                onSubmitEditing={handleSendReview}
                blurOnSubmit
              />
              <TouchableOpacity
                style={[styles.sendBtn, !reviewText.trim() && styles.sendBtnDisabled]}
                onPress={handleSendReview}
                activeOpacity={0.7}
                disabled={!reviewText.trim()}
              >
                <Text style={styles.sendBtnText}>→</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: AppColors.white },
  scroll: { flex: 1, backgroundColor: AppColors.screenBg },
  scrollContent: { padding: 16, paddingBottom: 40, gap: 12 },
  arrivalCard: {
    backgroundColor: AppColors.primary, borderRadius: 16, padding: 20, gap: 6,
  },
  arrivalTitle: { fontSize: 20, fontWeight: '700', color: AppColors.white },
  arrivalSub: { fontSize: 14, color: 'rgba(255,255,255,0.8)' },
  arrivalSeats: { fontWeight: '700', color: AppColors.white },
  statsRow: {
    flexDirection: 'row', backgroundColor: AppColors.cardBg, borderRadius: 14,
    paddingVertical: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 6, elevation: 1,
  },
  statItem: { flex: 1, alignItems: 'center', gap: 4 },
  statValue: { fontSize: 20, fontWeight: '700', color: AppColors.text },
  statLabel: { fontSize: 11, color: AppColors.textSub },
  statDivider: {
    width: 1, height: '60%', backgroundColor: AppColors.border, alignSelf: 'center',
  },
  timerCard: {
    backgroundColor: AppColors.cardBg, borderRadius: 16, padding: 24,
    alignItems: 'center', gap: 8, shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  timerLabel: { fontSize: 13, color: AppColors.textSub, marginBottom: 4 },
  timerDisplay: { fontSize: 56, fontWeight: '700', letterSpacing: 2 },
  timerMode: { fontSize: 13, color: AppColors.textSub, marginBottom: 8 },
  timerBtns: { flexDirection: 'row', gap: 10, marginTop: 4 },
  timerStartBtn: { borderRadius: 12, paddingHorizontal: 32, paddingVertical: 13 },
  timerStartBtnText: { color: AppColors.white, fontSize: 15, fontWeight: '700' },
  timerResetBtn: {
    borderRadius: 12, paddingHorizontal: 18, paddingVertical: 13,
    borderWidth: 1.5, borderColor: AppColors.chipBorder,
  },
  timerResetBtnText: { fontSize: 14, color: AppColors.textSub, fontWeight: '600' },
  notesCard: {
    backgroundColor: AppColors.cardBg, borderRadius: 14, padding: 16, gap: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  noteRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  noteDot: { width: 8, height: 8, borderRadius: 4, marginTop: 4 },
  noteText: { flex: 1, fontSize: 13, color: AppColors.textSub, lineHeight: 20 },
  reviewCard: {
    backgroundColor: AppColors.cardBg, borderRadius: 14, padding: 16, gap: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  reviewTitle: { fontSize: 14, fontWeight: '700', color: AppColors.text },
  inputRow: {
    flexDirection: 'row', alignItems: 'center', borderWidth: 1.5,
    borderColor: AppColors.chipBorder, borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 4,
  },
  textInput: {
    flex: 1, fontSize: 13, color: AppColors.text, paddingVertical: 8, lineHeight: 20,
  },
  sendBtn: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: AppColors.primary,
    alignItems: 'center', justifyContent: 'center', marginLeft: 8,
  },
  sendBtnDisabled: { backgroundColor: AppColors.chipBorder },
  sendBtnText: { color: AppColors.white, fontSize: 16, fontWeight: '700' },
  reviewSentBox: { backgroundColor: AppColors.lavenderbg, borderRadius: 10, padding: 14 },
  reviewSentText: { fontSize: 13, color: AppColors.accent, lineHeight: 20 },
  loginPromptBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4,
  },
  loginPromptText: { fontSize: 13, color: AppColors.textSub },
  loginPromptLink: {
    fontSize: 13, color: AppColors.accent, fontWeight: '600', textDecorationLine: 'underline',
  },
});
