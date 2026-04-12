/**
 * 화면 2 · 도서관 찾기
 *
 * POST /api/libraries { isbn, latitude, longitude } → { libraries[], aiComment }
 */

import { router, useLocalSearchParams } from "expo-router";
import React, { useState, useEffect } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from "react-native";

import { AppHeader } from "@/components/app-header";
import { WebMap, MapMarker } from "@/components/web-map";
import { AppColors } from "@/constants/theme";
import { fetchLibraries, Library } from "@/services/api";

type LoanStatus = "available" | "loaned";

function formatDistance(m: number): string {
  return m >= 1000 ? `${(m / 1000).toFixed(1)}km` : `${m}m`;
}

function loanBadge(status: LoanStatus) {
  if (status === "available") {
    return { color: AppColors.badgeGreen, label: "대출 가능" };
  }
  return { color: AppColors.badgeOrange, label: "대출 중" };
}

export default function LibraryScreen() {
  const { bookTitle, bookAuthor, bookIsbn } = useLocalSearchParams<{
    bookTitle: string;
    bookAuthor: string;
    bookIsbn: string;
  }>();

  const [libraries, setLibraries] = useState<Library[]>([]);
  const [aiComment, setAiComment] = useState("");
  const [selectedLibrary, setSelectedLibrary] = useState<Library | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemoFallback, setIsDemoFallback] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<"waiting" | "active" | "denied">("waiting");
  const loadedRef = React.useRef(false);

  useEffect(() => {
    const loadLibraries = async (lat: number, lng: number) => {
      setUserLocation({ lat, lng });
      if (loadedRef.current) return; // 위치 업데이트 시 API 재호출 방지
      loadedRef.current = true;
      try {
        const res = await fetchLibraries(bookIsbn ?? "", lat, lng);
        setLibraries(res.libraries);
        setAiComment(res.aiComment);
        if (res.libraries.length > 0) setSelectedLibrary(res.libraries[0]);
      } catch {
        // 백엔드 연결 불가(앱 환경) → 데모 더미 데이터로 대체
        const demoLibs: Library[] = [
          { id: "lib-001", name: "수원중앙도서관", distance: 550, loanStatus: "available", returnDate: null, readingRoomSeats: 34, closingTime: "21:00", latitude: lat + 0.004, longitude: lng + 0.003 },
          { id: "lib-002", name: "영통도서관", distance: 1200, loanStatus: "loaned", returnDate: null, readingRoomSeats: 18, closingTime: "22:00", latitude: lat - 0.005, longitude: lng + 0.008 },
          { id: "lib-003", name: "망포도서관", distance: 2300, loanStatus: "available", returnDate: null, readingRoomSeats: 42, closingTime: "20:00", latitude: lat + 0.012, longitude: lng - 0.006 },
        ];
        setLibraries(demoLibs);
        setSelectedLibrary(demoLibs[0]);
        setAiComment("수원중앙도서관 — 가장 가깝고 잔여석도 넉넉해요");
        setIsDemoFallback(true);
      } finally {
        setLoading(false);
      }
    };

    let watchId: number | null = null;

    // 브라우저/기기 GPS로 실시간 위치 추적
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      setGpsStatus("waiting");
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          setGpsStatus("active");
          const { latitude, longitude } = pos.coords;
          setUserLocation({ lat: latitude, lng: longitude });
          loadLibraries(latitude, longitude);
        },
        (err) => {
          console.warn("GPS error:", err.message);
          setGpsStatus("denied");
          loadLibraries(37.5665, 126.978);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
      );
    } else {
      setGpsStatus("denied");
      loadLibraries(37.5665, 126.978);
    }

    return () => {
      if (watchId != null) navigator.geolocation.clearWatch(watchId);
    };
  }, [bookIsbn]);

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <AppHeader title="도서관 찾기" showBack />
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={AppColors.primary} />
          <Text style={styles.loadingText}>도서관을 찾고 있어요...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <AppHeader title="도서관 찾기" showBack />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {isDemoFallback && (
          <View style={styles.demoBanner}>
            <Text style={styles.demoBannerText}>
              * 데모 버전 — 앱 환경에서는 백엔드 서버 연결이 필요합니다. 지금은 샘플 도서관 데이터가 표시됩니다.
            </Text>
          </View>
        )}

        <Text style={styles.bookSummary}>
          <Text style={styles.bookName}>{bookTitle}</Text>
          {` — 근처 ${libraries.length}개 도서관에 있어요`}
        </Text>

        {/* GPS 상태 + 지도 */}
        {gpsStatus === "waiting" && (
          <View style={styles.gpsBar}>
            <ActivityIndicator size="small" color={AppColors.accent} />
            <Text style={styles.gpsText}>GPS 위치를 가져오는 중...</Text>
          </View>
        )}
        {gpsStatus === "denied" && (
          <View style={[styles.gpsBar, { backgroundColor: "#FFF3E0" }]}>
            <Text style={[styles.gpsText, { color: "#E65100" }]}>
              위치 권한이 거부되었어요. 브라우저 설정에서 위치를 허용해주세요.
            </Text>
          </View>
        )}
        {gpsStatus === "active" && userLocation && (
          <View style={[styles.gpsBar, { backgroundColor: "#E8F5E9" }]}>
            <Text style={[styles.gpsText, { color: "#2E7D32" }]}>
              현재 위치 기반 ({userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)})
            </Text>
          </View>
        )}

        {userLocation && (
          <View style={styles.mapWrap}>
            <WebMap
              center={userLocation}
              height={220}
              markers={[
                {
                  lat: userLocation.lat,
                  lng: userLocation.lng,
                  type: "user" as const,
                  label: "내 위치",
                },
                ...libraries.map((lib) => ({
                  lat: lib.latitude,
                  lng: lib.longitude,
                  type: "library" as const,
                  label: lib.name,
                  info: `잔여 ${lib.readingRoomSeats}석 · ${formatDistance(lib.distance)}`,
                })),
              ]}
            />
          </View>
        )}

        {libraries.map((lib) => {
          const badge = loanBadge(lib.loanStatus as LoanStatus);
          const isSelected = selectedLibrary?.id === lib.id;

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
              <View style={styles.cardRow}>
                <Text style={styles.libraryName}>{lib.name}</Text>
                <Text style={styles.distance}>
                  {formatDistance(lib.distance)}
                </Text>
              </View>

              <View style={styles.badgeRow}>
                <View style={[styles.dot, { backgroundColor: badge.color }]} />
                <Text style={[styles.badgeText, { color: badge.color }]}>
                  {badge.label}
                </Text>
              </View>

              <View style={styles.seatsRow}>
                <Text style={styles.seatsText}>
                  {"열람실 잔여 "}
                  <Text style={styles.seatsNumber}>{lib.readingRoomSeats}석</Text>
                  {lib.closingTime ? ` · 오늘 ${lib.closingTime}까지` : ""}
                </Text>
                {lib.readingRoomSeats < 5 && (
                  <View style={styles.seatWarnBadge}>
                    <Text style={styles.seatWarnText}>5석 미만 주의</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          );
        })}

        <View style={styles.aiCommentBox}>
          <View style={[styles.dot, { backgroundColor: AppColors.accent }]} />
          <Text style={styles.aiCommentText}>{aiComment}</Text>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.bottomBtn, !selectedLibrary && styles.bottomBtnDisabled]}
          disabled={!selectedLibrary}
          onPress={() =>
            selectedLibrary &&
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
            {selectedLibrary ? `${selectedLibrary.name}으로 출발` : "도서관을 선택하세요"}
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
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: AppColors.textSub,
  },
  demoBanner: {
    backgroundColor: "#FFF8E1",
    borderRadius: 10,
    padding: 10,
    marginBottom: 4,
  },
  demoBannerText: {
    fontSize: 12,
    color: "#795548",
  },
  bookSummary: {
    fontSize: 15,
    color: AppColors.text,
    marginBottom: 4,
  },
  bookName: {
    fontWeight: "700",
    color: AppColors.text,
  },
  gpsBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: AppColors.lavenderbg,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  gpsText: {
    fontSize: 12,
    color: AppColors.accent,
    fontWeight: "500",
  },
  mapWrap: {
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 4,
  },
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
  seatsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  seatsText: {
    fontSize: 13,
    color: AppColors.textSub,
  },
  seatsNumber: {
    fontWeight: "700",
    color: AppColors.text,
  },
  seatWarnBadge: {
    backgroundColor: "#FFF3E0",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  seatWarnText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#E65100",
  },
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
  bottomBtnDisabled: {
    backgroundColor: AppColors.chipBorder,
  },
  bottomBtnText: {
    color: AppColors.white,
    fontSize: 16,
    fontWeight: "700",
  },
});
