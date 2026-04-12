/**
 * 화면 3 · 이동 경로 — 자전거 / 버스
 *
 * GET /api/bikes, GET /api/buses (10초 폴링), GET /api/seats
 */

import React, { useState, useEffect, useRef } from 'react';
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
import { WebMap, MapMarker } from '@/components/web-map';
import {
  fetchBikes,
  fetchBuses,
  fetchSeats,
  BikeStation,
  NearbyBus,
} from '@/services/api';

type TransportMode = 'bike' | 'bus';

function estimateBikeMinutes(distanceM: number): number {
  return Math.ceil((distanceM / 1000 / 15) * 60);
}

export default function RouteScreen() {
  const { libraryId, libraryName, seats: initSeats, closingTime, bookTitle, bookIsbn, libraryLat, libraryLng } =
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

  const [bikeStations, setBikeStations] = useState<BikeStation[]>([]);
  const [nearbyBuses, setNearbyBuses] = useState<NearbyBus[]>([]);
  const [seats, setSeats] = useState(initSeats ?? '-');
  const [selectedMode, setSelectedMode] = useState<TransportMode>('bike');
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'waiting' | 'active' | 'denied'>('waiting');
  const [gpsErrorMsg, setGpsErrorMsg] = useState('');
  const busInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const transportInitRef = useRef(false);

  useEffect(() => {
    const startTransport = (lat: number, lng: number) => {
      setUserLocation({ lat, lng });

      if (transportInitRef.current) return;
      transportInitRef.current = true;

      // 자전거 대여소 조회 (1회)
      fetchBikes(lat, lng)
        .then((res) => setBikeStations(res.bikeStations))
        .catch(() => {});

      // 좌석 재확인 (1회) — API 실패나 0 반환 시 library 화면에서 넘어온 값 유지
      if (libraryId) {
        fetchSeats(libraryId)
          .then((res) => { if (res.seats > 0) setSeats(String(res.seats)); })
          .catch(() => {});
      }

      // 버스 위치 (10초 폴링)
      const loadBuses = () => {
        fetchBuses(lat, lng)
          .then((res) => setNearbyBuses(res.nearbyBuses))
          .catch(() => {});
      };
      loadBuses();
      busInterval.current = setInterval(loadBuses, 10000);
    };

    let watchId: number | null = null;

    // GPS 실시간 위치 추적
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      setGpsStatus('waiting');
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          setGpsStatus('active');
          const { latitude, longitude } = pos.coords;
          setUserLocation({ lat: latitude, lng: longitude });
          startTransport(latitude, longitude);
        },
        (err) => {
          console.warn('GPS error:', err.code, err.message);
          setGpsStatus('denied');
          // code 1: 권한 거부, code 2: 위치 불가, code 3: 타임아웃
          setGpsErrorMsg(
            err.code === 1
              ? '위치 권한이 거부됐어요. 브라우저 설정에서 허용해주세요.'
              : '위치를 가져오지 못했어요. 기본 위치로 표시합니다.'
          );
          startTransport(37.5665, 126.978);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    } else {
      setGpsStatus('denied');
      startTransport(37.5665, 126.978);
    }

    return () => {
      if (watchId != null) navigator.geolocation.clearWatch(watchId);
      if (busInterval.current) clearInterval(busInterval.current);
    };
  }, [libraryId]);

  const nearestStation = bikeStations[0];
  const bikeEstimate = nearestStation
    ? estimateBikeMinutes(nearestStation.distanceFromUser)
    : 0;

  const buildMapMarkers = (): MapMarker[] => {
    const markers: MapMarker[] = [];

    // 현재 위치
    if (userLocation) {
      markers.push({
        lat: userLocation.lat,
        lng: userLocation.lng,
        type: 'user',
        label: '내 위치',
      });
    }

    // 도서관
    const libLat = Number(libraryLat);
    const libLng = Number(libraryLng);
    if (libLat && libLng) {
      markers.push({
        lat: libLat,
        lng: libLng,
        type: 'library',
        label: libraryName ?? '도서관',
        info: `잔여석 ${seats}석`,
      });
    }

    // 자전거 대여소 (상위 5개)
    bikeStations.slice(0, 5).forEach((s) => {
      markers.push({
        lat: s.latitude,
        lng: s.longitude,
        type: 'bike',
        label: s.name,
        info: `잔여 ${s.availableBikes}대 · ${s.distanceFromUser}m`,
      });
    });

    // 버스 위치
    nearbyBuses.slice(0, 5).forEach((b) => {
      markers.push({
        lat: b.latitude,
        lng: b.longitude,
        type: 'bus',
        label: `${b.busNumber}번 버스`,
      });
    });

    return markers;
  };

  const handleDepart = () => {
    router.push({
      pathname: '/arrived',
      params: {
        libraryName: libraryName ?? '',
        libraryLat: libraryLat ?? '',
        libraryLng: libraryLng ?? '',
        seats: seats,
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
        {/* GPS 상태 */}
        {gpsStatus === 'waiting' && (
          <View style={styles.gpsBar}>
            <Text style={styles.gpsText}>GPS 위치를 가져오는 중...</Text>
          </View>
        )}
        {gpsStatus === 'denied' && (
          <View style={[styles.gpsBar, { backgroundColor: '#FFF3E0' }]}>
            <Text style={[styles.gpsText, { color: '#E65100' }]}>
              {gpsErrorMsg || '위치를 가져오지 못했어요. 기본 위치로 표시합니다.'}
            </Text>
          </View>
        )}
        {gpsStatus === 'active' && userLocation && (
          <View style={[styles.gpsBar, { backgroundColor: '#E8F5E9' }]}>
            <Text style={[styles.gpsText, { color: '#2E7D32' }]}>
              실시간 추적 중 ({userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)})
            </Text>
          </View>
        )}

        {/* 실시간 지도 */}
        <View style={styles.mapContainer}>
          <WebMap
            center={userLocation ?? { lat: 37.5665, lng: 126.978 }}
            height={280}
            markers={buildMapMarkers()}
          />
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
        </View>

        {/* 자전거 카드 */}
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
                {nearestStation
                  ? `${nearestStation.name} · ${nearestStation.distanceFromUser}m 앞`
                  : '대여소 로딩 중...'}
              </Text>
              <Text style={styles.cardSub}>
                {nearestStation
                  ? `잔여 ${nearestStation.availableBikes}대 · 약 ${bikeEstimate}분 이동`
                  : '정보 불러오는 중'}
              </Text>
            </View>
            {selectedMode === 'bike'
              ? <View style={styles.badgeSelected}><Text style={styles.badgeSelectedText}>선택됨</Text></View>
              : <View style={styles.badgeRecommend}><Text style={styles.badgeRecommendText}>추천</Text></View>
            }
          </View>
        </TouchableOpacity>

        {/* 버스 카드 */}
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
              <Text style={styles.cardSub}>
                {nearbyBuses.length > 0
                  ? nearbyBuses.map((b) => `${b.busNumber}번`).join(' · ')
                  : '버스 정보 로딩 중...'}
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
            <Text style={styles.statValue}>{seats}석</Text>
            <Text style={styles.statLabel}>열람실 잔여석</Text>
          </View>
        </View>

        <View style={styles.noteBox}>
          <View style={styles.noteDot} />
          <Text style={styles.noteText}>
            지도에서 주변 자전거 대여소와 버스 위치를 확인하고 이동 수단을 선택하세요
          </Text>
        </View>
      </ScrollView>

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
  safe: { flex: 1, backgroundColor: AppColors.white },
  scroll: { flex: 1, backgroundColor: AppColors.screenBg },
  scrollContent: { padding: 16, paddingBottom: 24, gap: 12 },
  gpsBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#EDEAFF', borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 8,
  },
  gpsText: { fontSize: 12, color: '#6B5CE7', fontWeight: '500' },
  mapContainer: {
    borderRadius: 16, overflow: 'hidden', gap: 8,
  },
  mapLegendRow: {
    flexDirection: 'row', gap: 12, flexWrap: 'wrap',
    justifyContent: 'center', paddingHorizontal: 16,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 12, color: '#4B5563' },
  mapTooltip: { fontSize: 11, color: '#9CA3AF' },
  transportCard: {
    backgroundColor: AppColors.cardBg, borderRadius: 14, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 6, elevation: 1,
    borderWidth: 1.5, borderColor: 'transparent',
  },
  transportCardSelected: { borderColor: AppColors.accent },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconCircle: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: AppColors.screenBg, alignItems: 'center', justifyContent: 'center',
  },
  iconText: { fontSize: 22 },
  cardInfo: { flex: 1, gap: 3 },
  cardTitle: { fontSize: 14, fontWeight: '600', color: AppColors.text },
  cardSub: { fontSize: 12, color: AppColors.textSub },
  badgeRecommend: {
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12,
    backgroundColor: AppColors.lavenderbg,
  },
  badgeRecommendText: { fontSize: 11, fontWeight: '700', color: AppColors.accent },
  badgeAlt: {
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12,
    backgroundColor: '#F0F0F0',
  },
  badgeAltText: { fontSize: 11, fontWeight: '700', color: AppColors.textSub },
  badgeSelected: {
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12,
    backgroundColor: AppColors.primary,
  },
  badgeSelectedText: { fontSize: 11, fontWeight: '700', color: AppColors.white },
  statsRow: {
    flexDirection: 'row', backgroundColor: AppColors.cardBg, borderRadius: 14,
    paddingVertical: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 6, elevation: 1,
  },
  statItem: { flex: 1, alignItems: 'center', gap: 4 },
  statValue: { fontSize: 17, fontWeight: '700', color: AppColors.text },
  statLabel: { fontSize: 11, color: AppColors.textSub },
  statDivider: {
    width: 1, height: '60%', backgroundColor: AppColors.border, alignSelf: 'center',
  },
  noteBox: {
    flexDirection: 'row', alignItems: 'flex-start', backgroundColor: AppColors.lavenderbg,
    borderRadius: 12, padding: 14, gap: 8,
  },
  noteDot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: AppColors.accent, marginTop: 4,
  },
  noteText: {
    flex: 1, fontSize: 13, color: AppColors.accent, lineHeight: 20, fontWeight: '500',
  },
  bottomBar: {
    padding: 16, paddingBottom: 32, backgroundColor: AppColors.white,
    borderTopWidth: 1, borderTopColor: AppColors.border,
  },
  primaryBtn: {
    backgroundColor: AppColors.primary, borderRadius: 14,
    paddingVertical: 16, alignItems: 'center',
  },
  primaryBtnText: { color: AppColors.white, fontSize: 16, fontWeight: '700' },
});
