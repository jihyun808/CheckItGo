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

const EMOTIONS = [
  { id: 'tired', label: '지처있어' },
  { id: 'excited', label: '설레는' },
  { id: 'bored', label: '심심해' },
  { id: 'growth', label: '성장하고파' },
  { id: 'sad', label: '우울해' },
  { id: 'thrilling', label: '짜릿한거' },
];

const DEFAULT_REASON = '감정을 선택하고 메시지를 보내면 AI가 책을 추천해드려요.';

const DEFAULT_BOOKS: Book[] = [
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

  const [selectedEmotion, setSelectedEmotion] = useState<string>('tired');
  const [freeText, setFreeText] = useState('');
  const [reason, setReason] = useState(DEFAULT_REASON);
  const [books, setBooks] = useState<Book[]>(DEFAULT_BOOKS);
  const [selectedBook, setSelectedBook] = useState<Book>(DEFAULT_BOOKS[0]);
  const [loading, setLoading] = useState(false);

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
        title="책잇고"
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
                onPress={() => setSelectedEmotion(e.id)}
                activeOpacity={0.7}
              >
                <Text style={[styles.chipText, selectedEmotion === e.id && styles.chipTextSelected]}>
                  {e.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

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
