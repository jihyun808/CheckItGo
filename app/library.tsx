/**
 * 화면 2 · 도서관 찾기 — 소장 도서관 + 열람실 잔여 좌석
 *
 * [화면 구성]
 * - 선택된 책이 있는 주변 도서관 목록 (거리순)
 * - 각 카드: 도서관명 / 거리 / 대출 상태 배지 / 열람실 잔여 좌석 / 마감 시간
 * - AI 추천 문장 (가장 적합한 도서관 한 줄 안내)
 * - 하단 버튼: 선택된 도서관으로 출발 → 화면 3(route) 이동
 *
 * [화면 1에서 받는 params]
 * - bookTitle, bookAuthor, bookIsbn
 *
 * [API 연결 포인트]
 * - 진입 시 POST /api/libraries { isbn, latitude, longitude } 호출
 * - 응답: { libraries[], aiComment } → 상태 교체
 *
 * 상세 명세: /docs/screen2.md
 */

import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { AppHeader } from "@/components/app-header";
import { AppColors } from "@/constants/theme";

type LoanStatus = "available" | "loaned" | "loaned_return_soon";

type Library = {
  id: string;
  name: string;
  distance: number; // 단위: m
  loanStatus: LoanStatus;
  returnDate: string | null;
  readingRoomSeats: number;
  closingTime: string | null;
  latitude: number;
  longitude: number;
};

// TODO: POST /api/libraries 응답의 libraries 배열로 교체
const MOCK_LIBRARIES: Library[] = [
  {
    id: "lib-001",
    name: "수원중앙도서관",
    distance: 550,
    loanStatus: "available",
    returnDate: null,
    readingRoomSeats: 34,
    closingTime: "22:00",
    latitude: 37.2701,
    longitude: 127.0312,
  },
  {
    id: "lib-002",
    name: "영통도서관",
    distance: 1200,
    loanStatus: "available",
    returnDate: null,
    readingRoomSeats: 12,
    closingTime: "20:00",
    latitude: 37.2512,
    longitude: 127.0489,
  },
  {
    id: "lib-003",
    name: "망포도서관",
    distance: 2100,
    loanStatus: "loaned_return_soon",
    returnDate: "4/10",
    readingRoomSeats: 41,
    closingTime: null,
    latitude: 37.2389,
    longitude: 127.0601,
  },
];

// TODO: POST /api/libraries 응답의 aiComment 필드로 교체
const MOCK_AI_COMMENT = "수원중앙도서관 — 가장 가깝고 잔여석도 넉넉해요";

/** 거리 숫자를 표시 문자열로 변환 (1000m 이상은 km) */
function formatDistance(m: number): string {
  return m >= 1000 ? `${(m / 1000).toFixed(1)}km` : `${m}m`;
}

/** loanStatus에 따른 배지 색상과 텍스트 */
function loanBadge(status: LoanStatus, returnDate: string | null) {
  if (status === "available") {
    return { color: AppColors.badgeGreen, label: "대출 가능" };
  }
  if (status === "loaned_return_soon") {
    return {
      color: AppColors.badgeOrange,
      label: `대출 중 (반납 예정 ${returnDate ?? ""})`,
    };
  }
  return { color: AppColors.badgeOrange, label: "대출 중" };
}

export default function LibraryScreen() {
  // 화면 1에서 전달받은 책 정보
  const { bookTitle, bookAuthor, bookIsbn } = useLocalSearchParams<{
    bookTitle: string;
    bookAuthor: string;
    bookIsbn: string;
  }>();

  // 선택된 도서관 — 화면 3으로 전달. 기본값: 첫 번째(가장 가까운) 도서관
  const [selectedLibrary, setSelectedLibrary] = useState<Library>(
    MOCK_LIBRARIES[0],
  );

  return (
    <SafeAreaView style={styles.safe}>
      <AppHeader title="도서관 찾기" showBack />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 책 제목 + 소장 도서관 수 */}
        <Text style={styles.bookSummary}>
          <Text style={styles.bookName}>{bookTitle}</Text>
          {` — 근처 ${MOCK_LIBRARIES.length}개 도서관에 있어요`}
        </Text>

        {/* 도서관 카드 목록 */}
        {MOCK_LIBRARIES.map((lib) => {
          const badge = loanBadge(lib.loanStatus, lib.returnDate);
          const isSelected = selectedLibrary.id === lib.id;

          return (
            <TouchableOpacity
              key={lib.id}
              style={[
                styles.libraryCard,
                isSelected && styles.libraryCardSelected,
              ]}
              onPress={() => setSelectedLibrary(lib)}
              activeOpacity={0.75}
            >
              {/* 도서관명 + 거리 */}
              <View style={styles.cardRow}>
                <Text style={styles.libraryName}>{lib.name}</Text>
                <Text style={styles.distance}>
                  {formatDistance(lib.distance)}
                </Text>
              </View>

              {/* 대출 상태 배지 */}
              <View style={styles.badgeRow}>
                <View style={[styles.dot, { backgroundColor: badge.color }]} />
                <Text style={[styles.badgeText, { color: badge.color }]}>
                  {badge.label}
                </Text>
              </View>

              {/* 열람실 잔여 좌석 + 마감 시간 */}
              <Text style={styles.seatsText}>
                {"열람실 잔여 "}
                <Text style={styles.seatsNumber}>{lib.readingRoomSeats}석</Text>
                {lib.closingTime ? ` · 오늘 ${lib.closingTime}까지` : ""}
              </Text>
            </TouchableOpacity>
          );
        })}

        {/* AI 추천 문장 */}
        <View style={styles.aiCommentBox}>
          <View style={[styles.dot, { backgroundColor: AppColors.accent }]} />
          {/* TODO: MOCK_AI_COMMENT → API 응답의 aiComment 필드로 교체 */}
          <Text style={styles.aiCommentText}>{MOCK_AI_COMMENT}</Text>
        </View>
      </ScrollView>

      {/* 하단 고정 버튼 — 선택된 도서관 이름이 동적으로 표시됨 */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.bottomBtn}
          onPress={() =>
            router.push({
              pathname: "/route",
              params: {
                libraryId: selectedLibrary.id,
                libraryName: selectedLibrary.name,
                libraryLat: String(selectedLibrary.latitude),
                libraryLng: String(selectedLibrary.longitude),
                seats: String(selectedLibrary.readingRoomSeats),
                closingTime: selectedLibrary.closingTime ?? "",
                bookTitle: bookTitle ?? "",
                bookIsbn: bookIsbn ?? "",
              },
            })
          }
          activeOpacity={0.85}
        >
          <Text style={styles.bottomBtnText}>
            {selectedLibrary.name}으로 출발
          </Text>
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
    gap: 10,
  },

  // 책 요약 텍스트
  bookSummary: {
    fontSize: 15,
    color: AppColors.text,
    marginBottom: 4,
  },
  bookName: {
    fontWeight: "700",
    color: AppColors.text,
  },

  // 도서관 카드
  libraryCard: {
    backgroundColor: AppColors.cardBg,
    borderRadius: 14,
    padding: 16,
    gap: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  libraryCardSelected: {
    borderColor: AppColors.accent,
  },
  cardRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  libraryName: {
    fontSize: 15,
    fontWeight: "700",
    color: AppColors.text,
  },
  distance: {
    fontSize: 13,
    color: AppColors.textSub,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: "500",
  },
  seatsText: {
    fontSize: 13,
    color: AppColors.textSub,
  },
  seatsNumber: {
    fontWeight: "700",
    color: AppColors.text,
  },

  // AI 추천 문장
  aiCommentBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: AppColors.lavenderbg,
    borderRadius: 12,
    padding: 14,
    gap: 8,
    marginTop: 2,
  },
  aiCommentText: {
    flex: 1,
    fontSize: 13,
    color: AppColors.accent,
    fontWeight: "500",
    lineHeight: 20,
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
    alignItems: "center",
  },
  bottomBtnText: {
    color: AppColors.white,
    fontSize: 16,
    fontWeight: "700",
  },
});
