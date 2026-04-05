/**
 * 화면 1 · 홈 — 기분 입력 + AI 책 추천
 *
 * [화면 구성]
 * - 헤더: 앱 이름(책잇고) + 우측 로그인/로그아웃 버튼
 * - 섹션 1 (moodCard): 감정 칩 선택 + 자유 텍스트 입력
 * - 섹션 2 (resultCard): AI 추천 이유 + 도서 카드 3개
 * - 하단 고정 버튼: 선택된 책 정보를 가지고 화면 2(library)로 이동
 *
 * [API 연결 포인트]
 * - handleSubmitText(): POST /api/recommend 호출 위치
 *   요청: { emotion: selectedEmotion, freeText }
 *   응답: { reason, books[] } → reason, books 상태 업데이트
 *
 * [화면 2로 전달하는 데이터]
 * - bookTitle, bookAuthor, bookIsbn (router.params)
 *
 * [로그인]
 * - 비로그인 시 헤더 우측 "로그인" → /login 이동
 * - 로그인 시 헤더 우측 "로그아웃" → useAuth().logout() 호출
 * - 비로그인/로그인 모두 핵심 기능 이용 가능
 *
 * 상세 명세: /docs/screen1.md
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
} from 'react-native';
import { router } from 'expo-router';

import { useAuth } from '@/context/auth-context';

import { AppColors } from '@/constants/theme';
import { AppHeader } from '@/components/app-header';

// 감정 칩 목록 — id는 API 요청의 emotion 값으로 사용
const EMOTIONS = [
  { id: 'tired', label: '지처있어' },
  { id: 'excited', label: '설레는' },
  { id: 'bored', label: '심심해' },
  { id: 'growth', label: '성장하고파' },
  { id: 'sad', label: '우울해' },
  { id: 'thrilling', label: '짜릿한거' },
];

// TODO: POST /api/recommend 응답의 reason 필드로 교체
const DEFAULT_REASON = '지처있을 때 읽으면 마음이 스르르 풀리는 소설 3권 골랐어요.';

// TODO: POST /api/recommend 응답의 books 배열로 교체
// coverColor는 API 응답에 없을 수 있음 — 백엔드와 포함 여부 협의 필요
const MOCK_BOOKS = [
  {
    id: '1',
    title: '아몬드',
    author: '손원평',
    genre: '소설',
    tag: '감정 치유',
    coverColor: '#9B8EC4',
    isbn: '9791190885379',
  },
  {
    id: '2',
    title: '채식주의자',
    author: '한강',
    genre: '소설',
    tag: '깊은 여운',
    coverColor: '#7CBFB8',
    isbn: '9788936433598',
  },
  {
    id: '3',
    title: '82년생 김지영',
    author: '조남주',
    genre: '소설',
    tag: '공감 가득',
    coverColor: '#D4A84B',
    isbn: '9788936434120',
  },
];

export default function HomeScreen() {
  const { isLoggedIn, logout } = useAuth();

  // 선택된 감정 칩 id — API 요청의 emotion 값
  const [selectedEmotion, setSelectedEmotion] = useState<string>('tired');

  // 자유 텍스트 입력값 — API 요청의 freeText 값
  const [freeText, setFreeText] = useState('');

  // AI 추천 이유 텍스트 — API 응답의 reason 필드로 교체
  const [reason, setReason] = useState(DEFAULT_REASON);

  // 선택된 책 — 화면 2(library)로 이동 시 params로 전달
  const [selectedBook, setSelectedBook] = useState(MOCK_BOOKS[0]);

  /**
   * 텍스트 입력 → 버튼(또는 키보드 Send) 제출 시 호출
   * TODO: mock 로직을 POST /api/recommend 호출로 교체
   *   - 요청: { emotion: selectedEmotion, freeText: freeText.trim() }
   *   - 응답: { reason, books[] }
   *   - 성공 시: setReason(res.reason), setBooks(res.books) 로 상태 갱신
   */
  const handleSubmitText = () => {
    if (!freeText.trim()) return;
    // mock: 입력 반영 확인용
    setReason(`"${freeText.trim()}"을 읽고 맞는 책을 골라봤어요.`);
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* 헤더: 로그인 상태에 따라 우측 레이블 변경
          - 비로그인: "로그인" → /login 이동
          - 로그인: "로그아웃" → logout() 호출 */}
      <AppHeader
        title="책잇고"
        rightLabel={isLoggedIn ? '로그아웃' : '로그인'}
        onRightPress={isLoggedIn ? logout : () => router.push('/login')}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── 섹션 1: 기분 입력 ── */}
        <View style={styles.moodCard}>
          <Text style={styles.question}>지금 어떤 기분이에요?</Text>

          {/* 감정 칩: 하나만 선택 가능, 선택값이 API emotion 파라미터 */}
          <View style={styles.chipsWrap}>
            {EMOTIONS.map((e) => (
              <TouchableOpacity
                key={e.id}
                style={[styles.chip, selectedEmotion === e.id && styles.chipSelected]}
                onPress={() => setSelectedEmotion(e.id)}
                activeOpacity={0.7}
              >
                <Text style={[styles.chipText, selectedEmotion === e.id && styles.chipTextSelected]}>
                  {e.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* 자유 텍스트 입력 + 전송 버튼
              → 버튼 또는 키보드 Send 키로 handleSubmitText 호출 */}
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
              disabled={!freeText.trim()}
            >
              <Text style={styles.sendBtnText}>→</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── 섹션 2: AI 추천 결과 ── */}
        <View style={styles.resultCard}>
          {/* AI 추천 이유 박스 — API 응답 reason 필드 */}
          <View style={styles.reasonBox}>
            <Text style={styles.reasonTitle}>AI 추천 이유</Text>
            <Text style={styles.reasonText}>{reason}</Text>
          </View>

          {/* 도서 카드 목록 — 탭으로 선택, 선택된 책이 화면 2로 전달됨 */}
          {MOCK_BOOKS.map((book) => (
            <TouchableOpacity
              key={book.id}
              style={[
                styles.bookCard,
                selectedBook.id === book.id && styles.bookCardSelected,
              ]}
              onPress={() => setSelectedBook(book)}
              activeOpacity={0.75}
            >
              {/* TODO: coverColor 대신 실제 표지 이미지(Image)로 교체 가능 */}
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

      {/* 하단 고정 버튼 — 선택된 책 정보를 params로 library 화면에 전달 */}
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

  // 섹션 1: 기분 입력 카드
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

  // 섹션 2: AI 추천 결과 카드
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

  // 하단 고정 버튼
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
