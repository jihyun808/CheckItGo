/**
 * 화면 3 · 이동 경로 — 자전거 / 버스
 *
 * [화면 구성]
 * - 지도: 현재 위치 + 도서관 + 주변 공영자전거 대여소 + 실시간 버스 마커 표시
 * - 자전거 카드: 가장 가까운 공영자전거 대여소 + 잔여 대수
 * - 버스 카드: 반경 내 운행 중인 버스 번호 목록
 * - 비교 요약: 자전거 거리 기반 예상 시간 / 운행 중 버스 수 / 열람실 잔여석
 * - 교통수단 카드 탭으로 이동 수단 선택 (selectedMode state)
 * - 버튼 1개: "도서관 출발!" — 선택한 수단을 기록하고 화면 4로 이동 (네비게이션 아님)
 *
 * [화면 2에서 받는 params]
 * - libraryId, libraryName, libraryLat, libraryLng, seats, closingTime, bookTitle
 *
 * [API 연결 포인트]
 * - 공영자전거: 공공데이터포털 15126639 → 반경 내 대여소 위치 + 대여소별 잔여 자전거 수 → 지도 마커
 *   (스테이션 기반: 대여소에서만 대여/반납 가능. 개별 자전거 위치 추적 아님)
 * - 실시간 버스: 공공데이터포털 15098533 → 반경 내 운행 버스 위치 → 지도 마커 (10초 갱신)
 * - 열람실 좌석: 공공데이터포털 15142580 → 도착 시 잔여 좌석 재확인
 *
 * [지도 라이브러리]
 * - TODO: react-native-maps 설치 후 MapView로 교체
 *   현재는 마커 정보를 카드로만 표시하는 placeholder
 *
 * 상세 명세: /docs/screen3.md
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { AppColors } from '@/constants/theme';
import { AppHeader } from '@/components/app-header';

type TransportMode = 'bike' | 'bus';

// TODO: 공공데이터포털 15126639 응답으로 교체
//       스테이션 기반 시스템: 대여소 위치 + 대여소별 잔여 자전거 수 제공
//       지도 마커 = 대여소, 마커 숫자 = 해당 대여소 잔여 자전거 수
const MOCK_BIKE_STATIONS = [
  {
    id: 'BS-001',
    name: '광화문역 1번 출구',
    distanceFromUser: 180,
    availableBikes: 5,
    latitude: 37.5715,
    longitude: 126.9769,
  },
  {
    id: 'BS-002',
    name: '세종문화회관 앞',
    distanceFromUser: 320,
    availableBikes: 2,
    latitude: 37.5720,
    longitude: 126.9760,
  },
];

// TODO: 공공데이터포털 15098533 응답으로 교체
//       백엔드에서 현재 위치 기준 반경 내 운행 버스 위치 가공 후 전달 (10초 갱신)
const MOCK_NEARBY_BUSES = [
  { busNumber: '7', latitude: 37.5710, longitude: 126.9780 },
  { busNumber: '143', latitude: 37.5700, longitude: 126.9760 },
  { busNumber: '421', latitude: 37.5725, longitude: 126.9755 },
];

// 거리(m) → 자전거 예상 이동 시간(분) 추정 (평균 속도 15km/h 기준)
// ⚠️ 직선 거리 기반 추정값. 정확한 경로 시간은 카카오 Directions API 필요
function estimateBikeMinutes(distanceM: number): number {
  return Math.ceil((distanceM / 1000 / 15) * 60);
}

export default function RouteScreen() {
  const { libraryName, seats, closingTime, bookTitle, bookIsbn, libraryLat, libraryLng } =
    useLocalSearchParams<{
      libraryId: string;
      libraryName: string;
      libraryLat: string;
      libraryLng: string;
      seats: string;
      closingTime: string;
      bookTitle: string;
      bookIsbn: string;
    }>();

  // TODO: API 응답으로 교체
  const bikeStations = MOCK_BIKE_STATIONS;
  const nearbyBuses = MOCK_NEARBY_BUSES;

  // 가장 가까운 대여소
  const nearestStation = bikeStations[0];
  const bikeEstimate = estimateBikeMinutes(nearestStation.distanceFromUser);

  // 선택된 이동 수단 (카드 탭으로 선택, 화면 4에 전달)
  const [selectedMode, setSelectedMode] = useState<TransportMode>('bike');

  /** 선택한 이동 수단을 기록하고 화면 4(arrived)로 이동 */
  const handleDepart = () => {
    router.push({
      pathname: '/arrived',
      params: {
        libraryName: libraryName ?? '',
        seats: seats ?? '',
        closingTime: closingTime ?? '',
        bookTitle: bookTitle ?? '',
        bookIsbn: bookIsbn ?? '',
        transportMode: selectedMode,
      },
    });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <AppHeader title="이동 경로" showBack />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 지도 영역
            TODO: react-native-maps <MapView> 로 교체
            표시할 마커:
              - 현재 위치 (파랑) ← expo-location
              - 도서관 (빨강) ← libraryLat, libraryLng
              - 공영자전거 대여소들 (초록) ← bikeStations
              - 실시간 버스들 (주황) ← nearbyBuses (10초 갱신)
            초기 카메라: 현재위치 + 도서관이 모두 보이는 영역으로 fit */}
        <View style={styles.mapPlaceholder}>
          <View style={styles.mapLegendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#3B82F6' }]} />
              <Text style={styles.legendText}>현재 위치</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#EF4444' }]} />
              <Text style={styles.legendText}>도서관</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#22C55E' }]} />
              <Text style={styles.legendText}>자전거 {bikeStations.length}개소</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#F97316' }]} />
              <Text style={styles.legendText}>버스 {nearbyBuses.length}대</Text>
            </View>
          </View>
          <Text style={styles.mapTooltip}>지도 연동 후 실시간 위치 표시</Text>
        </View>

        {/* 공영자전거 카드 — 탭으로 이동 수단 선택 */}
        <TouchableOpacity
          style={[styles.transportCard, selectedMode === 'bike' && styles.transportCardSelected]}
          onPress={() => setSelectedMode('bike')}
          activeOpacity={0.75}
        >
          <View style={styles.cardHeader}>
            <View style={styles.iconCircle}>
              <Text style={styles.iconText}>🚲</Text>
            </View>
            <View style={styles.cardInfo}>
              <Text style={styles.cardTitle}>
                {nearestStation.name} · {nearestStation.distanceFromUser}m 앞
              </Text>
              {/* TODO: bikeStations 전체를 지도 마커로 표시, 카드엔 가장 가까운 곳만 */}
              <Text style={styles.cardSub}>
                잔여 {nearestStation.availableBikes}대 · 약 {bikeEstimate}분 이동
              </Text>
            </View>
            {selectedMode === 'bike'
              ? <View style={styles.badgeSelected}><Text style={styles.badgeSelectedText}>선택됨</Text></View>
              : <View style={styles.badgeRecommend}><Text style={styles.badgeRecommendText}>추천</Text></View>
            }
          </View>
        </TouchableOpacity>

        {/* 버스 카드 — 탭으로 이동 수단 선택 */}
        <TouchableOpacity
          style={[styles.transportCard, selectedMode === 'bus' && styles.transportCardSelected]}
          onPress={() => setSelectedMode('bus')}
          activeOpacity={0.75}
        >
          <View style={styles.cardHeader}>
            <View style={styles.iconCircle}>
              <Text style={styles.iconText}>🚌</Text>
            </View>
            <View style={styles.cardInfo}>
              <Text style={styles.cardTitle}>주변 운행 중인 버스</Text>
              {/* TODO: nearbyBuses 전체를 지도에 실시간 마커로 표시 */}
              <Text style={styles.cardSub}>
                {nearbyBuses.map((b) => `${b.busNumber}번`).join(' · ')}
              </Text>
            </View>
            {selectedMode === 'bus'
              ? <View style={styles.badgeSelected}><Text style={styles.badgeSelectedText}>선택됨</Text></View>
              : <View style={styles.badgeAlt}><Text style={styles.badgeAltText}>대안</Text></View>
            }
          </View>
        </TouchableOpacity>

        {/* 비교 요약 */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>약 {bikeEstimate}분</Text>
            <Text style={styles.statLabel}>자전거 예상</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{nearbyBuses.length}대</Text>
            <Text style={styles.statLabel}>운행 중 버스</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            {/* TODO: 15142580 재조회로 seats 갱신 */}
            <Text style={styles.statValue}>{seats ?? '-'}석</Text>
            <Text style={styles.statLabel}>열람실 잔여석</Text>
          </View>
        </View>

        {/* 안내 문구 */}
        <View style={styles.noteBox}>
          <View style={styles.noteDot} />
          <Text style={styles.noteText}>
            지도에서 주변 자전거 대여소와 버스 위치를 확인하고 이동 수단을 선택하세요
          </Text>
        </View>
      </ScrollView>

      {/* 하단 버튼 — 선택한 이동 수단으로 도서관 출발 (네비게이션 아님, 화면 4로 이동) */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={handleDepart}
          activeOpacity={0.85}
        >
          <Text style={styles.primaryBtnText}>
            {selectedMode === 'bike' ? '🚲' : '🚌'} 도서관 출발!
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
    gap: 12,
  },

  // 지도 placeholder
  mapPlaceholder: {
    backgroundColor: '#EEF2E6',
    borderRadius: 16,
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  mapLegendRow: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 12,
    color: '#4B5563',
  },
  mapTooltip: {
    fontSize: 11,
    color: '#9CA3AF',
  },

  // 이동 수단 카드
  transportCard: {
    backgroundColor: AppColors.cardBg,
    borderRadius: 14,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  transportCardSelected: {
    borderColor: AppColors.accent,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: AppColors.screenBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    fontSize: 22,
  },
  cardInfo: {
    flex: 1,
    gap: 3,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: AppColors.text,
  },
  cardSub: {
    fontSize: 12,
    color: AppColors.textSub,
  },
  badgeRecommend: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: AppColors.lavenderbg,
  },
  badgeRecommendText: {
    fontSize: 11,
    fontWeight: '700',
    color: AppColors.accent,
  },
  badgeAlt: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#F0F0F0',
  },
  badgeAltText: {
    fontSize: 11,
    fontWeight: '700',
    color: AppColors.textSub,
  },
  badgeSelected: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: AppColors.primary,
  },
  badgeSelectedText: {
    fontSize: 11,
    fontWeight: '700',
    color: AppColors.white,
  },

  // 비교 요약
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
    fontSize: 17,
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

  // 안내 문구
  noteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: AppColors.lavenderbg,
    borderRadius: 12,
    padding: 14,
    gap: 8,
  },
  noteDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: AppColors.accent,
    marginTop: 4,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    color: AppColors.accent,
    lineHeight: 20,
    fontWeight: '500',
  },

  // 하단 버튼
  bottomBar: {
    padding: 16,
    paddingBottom: 32,
    backgroundColor: AppColors.white,
    borderTopWidth: 1,
    borderTopColor: AppColors.border,
  },
  primaryBtn: {
    backgroundColor: AppColors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: AppColors.white,
    fontSize: 16,
    fontWeight: '700',
  },
});
