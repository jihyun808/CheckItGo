/**
 * 화면 1 · 홈 — 기분 입력 + AI 책 추천
 *
 * POST /api/recommend { emotion, freeText } → { reason, books[] }
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';

import { useAuth } from '@/context/auth-context';
import { recommend, Book } from '@/services/api';

import { AppColors } from '@/constants/theme';
import { AppHeader } from '@/components/app-header';

const LOGO = require('@/assets/images/logo.png');

const EMOTIONS = [
  { id: 'tired', label: '지쳐있어' },
  { id: 'excited', label: '설레는' },
  { id: 'bored', label: '심심해' },
  { id: 'growth', label: '성장하고파' },
  { id: 'sad', label: '우울해' },
  { id: 'thrilling', label: '짜릿한거' },
];

const EMOTION_REASONS: Record<string, string> = {
  tired: '오늘 지친 마음을 다독여줄 따뜻한 책들을 골라봤어요.',
  excited: '설레는 기분에 어울리는 두근두근한 이야기들이에요.',
  bored: '지루함을 단숨에 날려줄 흥미진진한 책들을 추천해요.',
  growth: '한 걸음 더 성장하고 싶은 당신을 위한 책이에요.',
  sad: '우울한 마음에 가만히 곁을 내어줄 책들이에요.',
  thrilling: '짜릿한 긴장감을 원하는 당신을 위한 책이에요.',
};

const EMOTION_BOOKS: Record<string, Book[]> = {
  tired: [
    { id: 't1', title: '아몬드', author: '손원평', genre: '소설', tag: '감정 치유', coverColor: '#9B8EC4', isbn: '9791190885379' },
    { id: 't2', title: '불편한 편의점', author: '김호연', genre: '소설', tag: '따뜻한 위로', coverColor: '#F4A261', isbn: '9791191056556' },
    { id: 't3', title: '달러구트 꿈 백화점', author: '이미예', genre: '판타지', tag: '꿈같은 휴식', coverColor: '#7EC8E3', isbn: '9791165341909' },
    { id: 't4', title: '나는 나로 살기로 했다', author: '김수현', genre: '에세이', tag: '자기 위로', coverColor: '#E8B4BC', isbn: '9791186277201' },
    { id: 't5', title: '곰돌이 푸, 행복한 일은 매일 있어', author: 'A.A. 밀른', genre: '에세이', tag: '소소한 행복', coverColor: '#FFD97D', isbn: '9788934986652' },
  ],
  excited: [
    { id: 'e1', title: '나미야 잡화점의 기적', author: '히가시노 게이고', genre: '소설', tag: '두근두근', coverColor: '#F8B4D9', isbn: '9788956605883' },
    { id: 'e2', title: '어린 왕자', author: '생텍쥐페리', genre: '고전', tag: '순수한 마음', coverColor: '#FFE066', isbn: '9788932917245' },
    { id: 'e3', title: '오만과 편견', author: '제인 오스틴', genre: '고전 로맨스', tag: '로맨스', coverColor: '#D8A7CA', isbn: '9788937462788' },
    { id: 'e4', title: '두근두근 내 인생', author: '김애란', genre: '소설', tag: '감동', coverColor: '#FFC0CB', isbn: '9788936434144' },
    { id: 'e5', title: '스즈메의 문단속', author: '신카이 마코토', genre: '판타지', tag: '여행 로맨스', coverColor: '#A8E6CF', isbn: '9791171171057' },
  ],
  bored: [
    { id: 'b1', title: '셜록 홈즈 전집', author: '아서 코난 도일', genre: '추리', tag: '흥미진진', coverColor: '#5C7AEA', isbn: '9788932917337' },
    { id: 'b2', title: '해리포터와 마법사의 돌', author: 'J.K. 롤링', genre: '판타지', tag: '마법 모험', coverColor: '#B8860B', isbn: '9788983927767' },
    { id: 'b3', title: '나미야 잡화점의 기적', author: '히가시노 게이고', genre: '소설', tag: '흥미로운 이야기', coverColor: '#F8B4D9', isbn: '9788956605883' },
    { id: 'b4', title: '트렌드 코리아 2026', author: '김난도', genre: '트렌드', tag: '새로운 정보', coverColor: '#FF6B6B', isbn: '9788959898152' },
    { id: 'b5', title: '코스모스', author: '칼 세이건', genre: '과학', tag: '우주 탐험', coverColor: '#1E2A78', isbn: '9788983711892' },
  ],
  growth: [
    { id: 'g1', title: '역행자', author: '자청', genre: '자기계발', tag: '성장 로드맵', coverColor: '#2E86AB', isbn: '9791168341005' },
    { id: 'g2', title: '원씽 (The One Thing)', author: '게리 켈러', genre: '자기계발', tag: '집중력', coverColor: '#F18F01', isbn: '9788901168661' },
    { id: 'g3', title: '아주 작은 습관의 힘', author: '제임스 클리어', genre: '자기계발', tag: '습관 형성', coverColor: '#06A77D', isbn: '9791164840823' },
    { id: 'g4', title: '데일 카네기 인간관계론', author: '데일 카네기', genre: '자기계발', tag: '관계 성장', coverColor: '#9C5BAA', isbn: '9788960513105' },
    { id: 'g5', title: '미움받을 용기', author: '기시미 이치로', genre: '철학', tag: '자기 이해', coverColor: '#3A86FF', isbn: '9788996991342' },
  ],
  sad: [
    { id: 's1', title: '죽고 싶지만 떡볶이는 먹고 싶어', author: '백세희', genre: '에세이', tag: '공감 위로', coverColor: '#FF8FA3', isbn: '9791186560219' },
    { id: 's2', title: '82년생 김지영', author: '조남주', genre: '소설', tag: '공감 가득', coverColor: '#D4A84B', isbn: '9788936434120' },
    { id: 's3', title: '채식주의자', author: '한강', genre: '소설', tag: '깊은 여운', coverColor: '#7CBFB8', isbn: '9788936433598' },
    { id: 's4', title: '쇼코의 미소', author: '최은영', genre: '소설', tag: '잔잔한 위로', coverColor: '#B5C7A3', isbn: '9788932028699' },
    { id: 's5', title: '여행의 이유', author: '김영하', genre: '에세이', tag: '사색', coverColor: '#6C757D', isbn: '9788954655729' },
  ],
  thrilling: [
    { id: 'th1', title: '용의자 X의 헌신', author: '히가시노 게이고', genre: '추리', tag: '충격 반전', coverColor: '#212529', isbn: '9788956053851' },
    { id: 'th2', title: '28', author: '정유정', genre: '스릴러', tag: '긴장감', coverColor: '#8B0000', isbn: '9788954645812' },
    { id: 'th3', title: '종의 기원', author: '정유정', genre: '스릴러', tag: '심리 스릴러', coverColor: '#4A0E0E', isbn: '9788956056159' },
    { id: 'th4', title: '파과', author: '구병모', genre: '스릴러', tag: '강렬한 액션', coverColor: '#3D0814', isbn: '9788954683685' },
    { id: 'th5', title: '셜록 홈즈: 주홍색 연구', author: '아서 코난 도일', genre: '추리', tag: '고전 추리', coverColor: '#8B4513', isbn: '9788932917221' },
  ],
};

export default function HomeScreen() {
  const { isLoggedIn, logout } = useAuth();

  const [selectedEmotion, setSelectedEmotion] = useState<string>('tired');
  const [freeText, setFreeText] = useState('');
  const [reason, setReason] = useState(EMOTION_REASONS['tired']);
  const [books, setBooks] = useState<Book[]>(EMOTION_BOOKS['tired']);
  const [selectedBook, setSelectedBook] = useState<Book>(EMOTION_BOOKS['tired'][0]);
  const [loading, setLoading] = useState(false);

  // 감정 칩 선택 시 로컬 데이터로 즉시 반영 (API 호출 없음)
  const handleEmotionSelect = (emotionId: string) => {
    setSelectedEmotion(emotionId);
    setReason(EMOTION_REASONS[emotionId]);
    setBooks(EMOTION_BOOKS[emotionId]);
    setSelectedBook(EMOTION_BOOKS[emotionId][0]);
  };

  const handleSubmitText = async () => {
    if (!freeText.trim()) return;
    setLoading(true);
    try {
      const res = await recommend(selectedEmotion, freeText.trim());
      setReason(res.reason);
      setBooks(res.books);
      if (res.books.length > 0) setSelectedBook(res.books[0]);
    } catch (err) {
      setReason(`"${freeText.trim()}"에 맞는 책을 찾는 중 오류가 발생했어요.`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <AppHeader
        logoSource={LOGO}
        rightLabel={isLoggedIn ? '로그아웃' : '로그인'}
        onRightPress={isLoggedIn ? logout : () => router.push('/login')}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 섹션 1: 기분 입력 */}
        <View style={styles.moodCard}>
          <Text style={styles.question}>지금 어떤 기분이에요?</Text>

          <View style={styles.chipsWrap}>
            {EMOTIONS.map((e) => (
              <TouchableOpacity
                key={e.id}
                style={[styles.chip, selectedEmotion === e.id && styles.chipSelected]}
                onPress={() => handleEmotionSelect(e.id)}
                activeOpacity={0.7}
              >
                <Text style={[styles.chipText, selectedEmotion === e.id && styles.chipTextSelected]}>
                  {e.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.demoNotice}>* 데모 버전에서는 텍스트 입력 추천이 작동하지 않을 수 있어요</Text>

          <View style={styles.inputRow}>
            <TextInput
              style={styles.textInput}
              placeholder="직접 적어도 좋아요 (예: 요즘 회사가 너무 힘들어요)"
              placeholderTextColor={AppColors.textMuted}
              value={freeText}
              onChangeText={setFreeText}
              returnKeyType="send"
              onSubmitEditing={handleSubmitText}
              blurOnSubmit
            />
            <TouchableOpacity
              style={[styles.sendBtn, !freeText.trim() && styles.sendBtnDisabled]}
              onPress={handleSubmitText}
              activeOpacity={0.7}
              disabled={!freeText.trim() || loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color={AppColors.white} />
              ) : (
                <Text style={styles.sendBtnText}>→</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* 섹션 2: AI 추천 결과 */}
        <View style={styles.resultCard}>
          <View style={styles.reasonBox}>
            <Text style={styles.reasonTitle}>AI 추천 이유</Text>
            <Text style={styles.reasonText}>{reason}</Text>
          </View>

          {books.map((book) => (
            <TouchableOpacity
              key={book.id}
              style={[
                styles.bookCard,
                selectedBook.id === book.id && styles.bookCardSelected,
              ]}
              onPress={() => setSelectedBook(book)}
              activeOpacity={0.75}
            >
              <View style={[styles.bookCover, { backgroundColor: book.coverColor }]} />
              <View style={styles.bookInfo}>
                <Text style={styles.bookTitle}>{book.title}</Text>
                <Text style={styles.bookMeta}>
                  {book.author} · {book.genre}
                </Text>
                <View style={styles.tagChip}>
                  <Text style={styles.tagText}>{book.tag}</Text>
                </View>
              </View>
              {selectedBook.id === book.id && (
                <View style={styles.selectedDot} />
              )}
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.bottomBtn}
          onPress={() =>
            router.push({
              pathname: '/library',
              params: {
                bookTitle: selectedBook.title,
                bookAuthor: selectedBook.author,
                bookIsbn: selectedBook.isbn,
              },
            })
          }
          activeOpacity={0.85}
        >
          <Text style={styles.bottomBtnText}>도서관에서 찾기</Text>
        </TouchableOpacity>
      </View>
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
    paddingBottom: 24,
    gap: 12,
  },
  moodCard: {
    backgroundColor: AppColors.cardBg,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  question: {
    fontSize: 17,
    fontWeight: '700',
    color: AppColors.text,
    marginBottom: 14,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: AppColors.chipBorder,
  },
  chipSelected: {
    borderColor: AppColors.accent,
    backgroundColor: AppColors.lavenderbg,
  },
  chipText: {
    fontSize: 13,
    color: AppColors.textSub,
  },
  chipTextSelected: {
    color: AppColors.accent,
    fontWeight: '600',
  },
  demoNotice: {
    fontSize: 11,
    color: AppColors.textMuted,
    marginBottom: 4,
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
  resultCard: {
    backgroundColor: AppColors.cardBg,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  reasonBox: {
    backgroundColor: AppColors.lavenderbg,
    borderRadius: 10,
    padding: 14,
    marginBottom: 8,
  },
  reasonTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: AppColors.accent,
    marginBottom: 4,
  },
  reasonText: {
    fontSize: 13,
    color: '#444',
    lineHeight: 20,
  },
  bookCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: AppColors.border,
    gap: 14,
  },
  bookCardSelected: {
    backgroundColor: '#FAFAFF',
  },
  bookCover: {
    width: 52,
    height: 68,
    borderRadius: 6,
  },
  bookInfo: {
    flex: 1,
  },
  bookTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: AppColors.text,
    marginBottom: 3,
  },
  bookMeta: {
    fontSize: 12,
    color: AppColors.textSub,
    marginBottom: 8,
  },
  tagChip: {
    alignSelf: 'flex-start',
    backgroundColor: AppColors.lavenderbg,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  tagText: {
    fontSize: 11,
    color: AppColors.accent,
    fontWeight: '600',
  },
  selectedDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: AppColors.accent,
    marginRight: 4,
  },
  bottomBar: {
    padding: 16,
    paddingBottom: 32,
    backgroundColor: AppColors.white,
    borderTopWidth: 1,
    borderTopColor: AppColors.border,
  },
  bottomBtn: {
    backgroundColor: AppColors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  bottomBtnText: {
    color: AppColors.white,
    fontSize: 16,
    fontWeight: '700',
  },
});
