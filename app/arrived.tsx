/**
 * 화면 4 · 도착 + 독서 타이머
 *
 * [화면 3에서 받는 params]
 * - libraryName, seats, closingTime, bookTitle, bookIsbn, transportMode
 *
 * [API 연결 포인트]
 * ① GET /api/bike-return?latitude=&longitude=
 *    - 호출 조건: transportMode === 'bike' 일 때만
 *    - 현재: MOCK_BIKE_RETURN 상수로 대체
 *    - 교체: 도서관 위경도(libraryLat, libraryLng) 쿼리로 전달 필요
 *      → 현재 화면 3→4 params에 libraryLat/Lng 없으므로 추가 협의 필요
 *
 * ② POST /api/review { bookIsbn, comment }
 *    - 호출 조건: isLoggedIn === true + 감상 입력 후 전송 버튼 탭
 *    - 비로그인 시 프론트에서 입력 폼 자체를 숨김 (서버 도달 없음)
 *    - 현재: setReviewSent(true) mock 처리
 *    - 응답 nextBooks[] 수신 후 화면 1 재진입 or 모달 → 프론트와 협의 필요
 *
 * [타이머 로직]
 * - 집중 1500초(25분) → 완료 시 휴식 300초(5분) 자동 전환 반복
 * - 화면 이탈 시 clearInterval (useEffect cleanup)
 * - 초기화 버튼: isRunning === false && seconds !== FOCUS_SECONDS 일 때만 노출
 *
 * 상세 명세: /docs/screen4.md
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

import { AppColors } from '@/constants/theme';
import { AppHeader } from '@/components/app-header';

const FOCUS_SECONDS = 25 * 60;  // 25분
const BREAK_SECONDS = 5 * 60;   // 5분

// TODO: GET /api/bike-return 응답으로 교체 (transportMode === 'bike' 일 때만 호출)
const MOCK_BIKE_RETURN = {
  stationName: '도서관 앞 대여소',
  distance: 50,
  availableSlots: 8,
};

/** 초 → MM:SS 포맷 */
function formatTime(sec: number): string {
  const m = Math.floor(sec / 60).toString().padStart(2, '0');
  const s = (sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export default function ArrivedScreen() {
  const { isLoggedIn } = useAuth();

  const { libraryName, seats, closingTime, bookTitle, bookIsbn, transportMode } =
    useLocalSearchParams<{
      libraryName: string;
      seats: string;
      closingTime: string;
      bookTitle: string;
      bookIsbn: string;
      transportMode: string;
    }>();

  const isBike = transportMode === 'bike';

  // 타이머 상태
  const [isRunning, setIsRunning] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [seconds, setSeconds] = useState(FOCUS_SECONDS);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // 독후 감상 입력값
  // TODO: 전송 시 POST /api/review { bookIsbn, comment } 호출
  const [reviewText, setReviewText] = useState('');
  const [reviewSent, setReviewSent] = useState(false);

  // 타이머 tick
  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setSeconds((prev) => {
          if (prev <= 1) {
            // 집중 ↔ 휴식 전환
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

  const handleToggleTimer = () => {
    setIsRunning((r) => !r);
  };

  const handleResetTimer = () => {
    setIsRunning(false);
    setIsBreak(false);
    setSeconds(FOCUS_SECONDS);
  };

  /**
   * 독후 감상 전송
   * TODO: mock 로직을 POST /api/review { bookIsbn, comment: reviewText } 호출로 교체
   *   성공 시 응답의 nextBooks로 화면 1 재진입 또는 모달 표시
   */
  const handleSendReview = () => {
    if (!reviewText.trim()) return;
    setReviewSent(true);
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
        {/* 도착 정보 카드 */}
        <View style={styles.arrivalCard}>
          <Text style={styles.arrivalTitle}>{libraryName ?? '도서관'} 도착!</Text>
          <Text style={styles.arrivalSub}>
            열람실 — 현재 <Text style={styles.arrivalSeats}>{seats ?? '-'}석</Text> 여유
          </Text>
        </View>

        {/* 요약 배지 2개 */}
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
            {/* 초기화는 일시정지 상태일 때만 표시 */}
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

        {/* 안내 문구 */}
        <View style={styles.notesCard}>
          {/* 귀갓길 반납소 — bike 선택 시만 표시
              스테이션 기반: 반납 가능한 거치대(availableSlots > 0)가 있는 가장 가까운 대여소
              TODO: MOCK_BIKE_RETURN → GET /api/bike-return 응답으로 교체
                    백엔드: 15126639에서 availableSlots > 0 조건 필터 후 거리순 정렬 */}
          {isBike && (
            <View style={styles.noteRow}>
              <View style={[styles.noteDot, { backgroundColor: AppColors.accent }]} />
              <Text style={styles.noteText}>
                귀갓길 — {MOCK_BIKE_RETURN.stationName} {MOCK_BIKE_RETURN.distance}m 앞
                {' '}(거치 {MOCK_BIKE_RETURN.availableSlots}대 가능)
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

        {/* 독후 감상 입력
            - 로그인 상태: 텍스트 입력 + 전송 버튼 표시
            - 비로그인 상태: 안내 문구 + 로그인 링크 표시
            TODO: 전송 시 POST /api/review { bookIsbn, comment } 호출
                  응답 nextBooks 수신 후 화면 1로 이동 or 결과 표시 */}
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
  safe: {
    flex: 1,
    backgroundColor: AppColors.white,
  },
  scroll: {
    flex: 1,
    backgroundColor: AppColors.screenBg,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 12,
  },

  // 도착 정보 카드
  arrivalCard: {
    backgroundColor: AppColors.primary,
    borderRadius: 16,
    padding: 20,
    gap: 6,
  },
  arrivalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: AppColors.white,
  },
  arrivalSub: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  arrivalSeats: {
    fontWeight: '700',
    color: AppColors.white,
  },

  // 요약 배지
  statsRow: {
    flexDirection: 'row',
    backgroundColor: AppColors.cardBg,
    borderRadius: 14,
    paddingVertical: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: AppColors.text,
  },
  statLabel: {
    fontSize: 11,
    color: AppColors.textSub,
  },
  statDivider: {
    width: 1,
    height: '60%',
    backgroundColor: AppColors.border,
    alignSelf: 'center',
  },

  // 타이머 카드
  timerCard: {
    backgroundColor: AppColors.cardBg,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  timerLabel: {
    fontSize: 13,
    color: AppColors.textSub,
    marginBottom: 4,
  },
  timerDisplay: {
    fontSize: 56,
    fontWeight: '700',
    letterSpacing: 2,
  },
  timerMode: {
    fontSize: 13,
    color: AppColors.textSub,
    marginBottom: 8,
  },
  timerBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  timerStartBtn: {
    borderRadius: 12,
    paddingHorizontal: 32,
    paddingVertical: 13,
  },
  timerStartBtnText: {
    color: AppColors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  timerResetBtn: {
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderWidth: 1.5,
    borderColor: AppColors.chipBorder,
  },
  timerResetBtnText: {
    fontSize: 14,
    color: AppColors.textSub,
    fontWeight: '600',
  },

  // 안내 문구
  notesCard: {
    backgroundColor: AppColors.cardBg,
    borderRadius: 14,
    padding: 16,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  noteDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 4,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    color: AppColors.textSub,
    lineHeight: 20,
  },

  // 독후 감상 입력
  reviewCard: {
    backgroundColor: AppColors.cardBg,
    borderRadius: 14,
    padding: 16,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  reviewTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: AppColors.text,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: AppColors.chipBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  textInput: {
    flex: 1,
    fontSize: 13,
    color: AppColors.text,
    paddingVertical: 8,
    lineHeight: 20,
  },
  sendBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: AppColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  sendBtnDisabled: {
    backgroundColor: AppColors.chipBorder,
  },
  sendBtnText: {
    color: AppColors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  reviewSentBox: {
    backgroundColor: AppColors.lavenderbg,
    borderRadius: 10,
    padding: 14,
  },
  reviewSentText: {
    fontSize: 13,
    color: AppColors.accent,
    lineHeight: 20,
  },
  loginPromptBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  loginPromptText: {
    fontSize: 13,
    color: AppColors.textSub,
  },
  loginPromptLink: {
    fontSize: 13,
    color: AppColors.accent,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});
