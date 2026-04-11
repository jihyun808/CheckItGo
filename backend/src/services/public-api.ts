const PUBLIC_DATA_KEY = () => process.env.PUBLIC_DATA_API_KEY || "";
const DATA4LIBRARY_KEY = () => process.env.DATA4LIBRARY_API_KEY || "";

/**
 * GPS 좌표 → 가장 가까운 광역시/도 이름
 * 열람실 API 결과의 lclgvNm(지역명) 필터링에 사용
 */
function getRegionName(lat: number, lng: number): string {
  const regions = [
    { name: "서울", lat: 37.5665, lng: 126.978 },
    { name: "부산", lat: 35.1796, lng: 129.0756 },
    { name: "대구", lat: 35.8714, lng: 128.6014 },
    { name: "인천", lat: 37.4563, lng: 126.7052 },
    { name: "광주", lat: 35.1595, lng: 126.8526 },
    { name: "대전", lat: 36.3504, lng: 127.3845 },
    { name: "울산", lat: 35.5384, lng: 129.3114 },
    { name: "세종", lat: 36.4800, lng: 127.0000 },
    { name: "수원", lat: 37.2636, lng: 127.0286 },
    { name: "성남", lat: 37.4200, lng: 127.1267 },
    { name: "용인", lat: 37.2411, lng: 127.1776 },
    { name: "고양", lat: 37.6584, lng: 126.8320 },
    { name: "안양", lat: 37.3943, lng: 126.9568 },
    { name: "안산", lat: 37.3219, lng: 126.8309 },
    { name: "천안", lat: 36.8151, lng: 127.1139 },
    { name: "청주", lat: 36.6424, lng: 127.4890 },
    { name: "전주", lat: 35.8242, lng: 127.1480 },
    { name: "포항", lat: 36.0190, lng: 129.3435 },
    { name: "창원", lat: 35.2281, lng: 128.6812 },
    { name: "제주", lat: 33.4996, lng: 126.5312 },
    { name: "춘천", lat: 37.8813, lng: 127.7298 },
    { name: "원주", lat: 37.3422, lng: 127.9202 },
    { name: "김해", lat: 35.2285, lng: 128.8894 },
    { name: "파주", lat: 37.7599, lng: 126.7798 },
    { name: "화성", lat: 37.1994, lng: 126.8313 },
  ];

  let closest = regions[0];
  let minDist = Infinity;
  for (const r of regions) {
    const d = Math.sqrt((lat - r.lat) ** 2 + (lng - r.lng) ** 2);
    if (d < minDist) {
      minDist = d;
      closest = r;
    }
  }
  return closest.name;
}

/** 정보나루 - ISBN으로 소장 도서관 조회 */
export async function fetchLibrariesByIsbn(
  isbn: string,
  latitude: number,
  longitude: number
) {
  const url = new URL("http://data4library.kr/api/libSrchByBook");
  url.searchParams.set("authKey", DATA4LIBRARY_KEY());
  url.searchParams.set("isbn", isbn);
  url.searchParams.set("region", "11"); // 서울
  url.searchParams.set("format", "json");

  const res = await fetch(url.toString());
  const data = await res.json();

  return data?.response?.libs?.map((item: any) => item.lib) || [];
}

/** 정보나루 - 도서관 대출 가능 여부 조회 */
export async function fetchBookAvailability(
  isbn: string,
  libCode: string
): Promise<{ hasBook: boolean; loanAvailable: boolean }> {
  const url = new URL("http://data4library.kr/api/bookExist");
  url.searchParams.set("authKey", DATA4LIBRARY_KEY());
  url.searchParams.set("isbn13", isbn);
  url.searchParams.set("libCode", libCode);
  url.searchParams.set("format", "json");

  const res = await fetch(url.toString());
  const data = await res.json();
  const result = data?.response?.result;

  return {
    hasBook: result?.hasBook === "Y",
    loanAvailable: result?.loanAvailable === "Y",
  };
}

/**
 * 공공데이터 열람실 실시간 잔여 좌석
 * endpoint: https://apis.data.go.kr/B551982/plr_v2/rlt_rdrm_info_v2
 * 응답 필드: pblibNm(도서관명), rdrmNm(열람실명), rmndSeatCnt(잔여석), tseatCnt(총석)
 */
export async function fetchReadingRoomSeats(libName: string): Promise<number> {
  const baseUrl = "https://apis.data.go.kr/B551982/plr_v2/rlt_rdrm_info_v2";
  const qs = `serviceKey=${PUBLIC_DATA_KEY()}&numOfRows=500&pageNo=1&type=json`;
  const fullUrl = `${baseUrl}?${qs}`;

  try {
    const res = await fetch(fullUrl);
    const data = await res.json();
    const items: any[] = data?.body?.item || [];

    // 도서관명으로 필터링하여 해당 도서관의 모든 열람실 잔여석 합산
    const matched = items.filter((room: any) =>
      room.pblibNm?.includes(libName)
    );

    if (matched.length > 0) {
      return matched.reduce(
        (sum: number, room: any) => sum + (Number(room.rmndSeatCnt) || 0),
        0
      );
    }

    // 매칭 안 되면 전체 평균 잔여석 반환
    if (items.length > 0) {
      const total = items.reduce(
        (sum: number, room: any) => sum + (Number(room.rmndSeatCnt) || 0),
        0
      );
      return Math.round(total / items.length);
    }

    return 0;
  } catch (err) {
    console.error("[readingRoom] API error:", err);
    return 0;
  }
}

/** 모든 열람실 실시간 정보 조회 (GPS 기반 지역 필터) */
export async function fetchAllReadingRooms(
  lat?: number,
  lng?: number
): Promise<
  Array<{ pblibNm: string; rmndSeatCnt: number; lclgvNm: string }>
> {
  const baseUrl = "https://apis.data.go.kr/B551982/plr_v2/rlt_rdrm_info_v2";
  const qs = `serviceKey=${PUBLIC_DATA_KEY()}&numOfRows=1000&pageNo=1&type=json`;
  const fullUrl = `${baseUrl}?${qs}`;

  try {
    const regionName = lat != null && lng != null ? getRegionName(lat, lng) : null;
    console.log(`[readingRooms] fetching... region: ${regionName || "전체"}`);
    const res = await fetch(fullUrl);
    const data = await res.json();
    let items: any[] = data?.body?.item || [];
    console.log(`[readingRooms] got ${items.length} rooms total`);

    // GPS 기반 지역명으로 필터링
    if (regionName && items.length > 0) {
      const filtered = items.filter((room: any) =>
        room.lclgvNm?.includes(regionName)
      );
      console.log(`[readingRooms] ${regionName} 필터 후: ${filtered.length}개`);
      if (filtered.length > 0) {
        items = filtered;
      }
    }

    // 도서관별로 잔여석 합산
    const libMap = new Map<string, { rmndSeatCnt: number; lclgvNm: string }>();
    for (const room of items) {
      const name = room.pblibNm || "";
      const existing = libMap.get(name);
      if (existing) {
        existing.rmndSeatCnt += Number(room.rmndSeatCnt) || 0;
      } else {
        libMap.set(name, {
          rmndSeatCnt: Number(room.rmndSeatCnt) || 0,
          lclgvNm: room.lclgvNm || "",
        });
      }
    }

    return Array.from(libMap.entries()).map(([pblibNm, v]) => ({
      pblibNm,
      ...v,
    }));
  } catch (err) {
    console.error("[readingRooms] fetchAllReadingRooms error:", err);
    return [];
  }
}

/**
 * 전국 공영자전거 실시간 대여소 현황 (페이지네이션으로 전국 데이터 수집)
 * endpoint: https://apis.data.go.kr/B551982/pbdo_v2/inf_101_00010001_v2
 * 총 6,251개 대여소 — 페이지당 1,000개 × 7페이지
 */

// 전국 대여소 캐시 (5분 TTL)
let bikeCache: { items: any[]; fetchedAt: number } = { items: [], fetchedAt: 0 };
const BIKE_CACHE_TTL = 5 * 60 * 1000;

export async function fetchBikeStations(
  latitude: number,
  longitude: number
): Promise<any[]> {
  const now = Date.now();

  // 캐시가 유효하면 재사용
  if (bikeCache.items.length > 0 && now - bikeCache.fetchedAt < BIKE_CACHE_TTL) {
    console.log(`[bikes] cache hit: ${bikeCache.items.length} stations`);
    return bikeCache.items;
  }

  const baseUrl = "https://apis.data.go.kr/B551982/pbdo_v2/inf_101_00010001_v2";
  const allItems: any[] = [];

  try {
    // 전체 페이지 수 확인
    const firstQs = `serviceKey=${PUBLIC_DATA_KEY()}&numOfRows=1000&pageNo=1&type=json`;
    const firstRes = await fetch(`${baseUrl}?${firstQs}`);
    if (!firstRes.ok) throw new Error(`HTTP ${firstRes.status}`);
    const firstData = await firstRes.json();
    const totalCount = firstData?.body?.totalCount || 0;
    const firstItems = firstData?.body?.item || [];
    allItems.push(...firstItems);

    const totalPages = Math.ceil(totalCount / 1000);
    console.log(`[bikes] total: ${totalCount}, pages: ${totalPages}`);

    // 나머지 페이지 병렬 요청
    if (totalPages > 1) {
      const pagePromises = [];
      for (let p = 2; p <= totalPages; p++) {
        const qs = `serviceKey=${PUBLIC_DATA_KEY()}&numOfRows=1000&pageNo=${p}&type=json`;
        pagePromises.push(
          fetch(`${baseUrl}?${qs}`)
            .then((r) => r.json())
            .then((d) => d?.body?.item || [])
            .catch(() => [])
        );
      }
      const results = await Promise.all(pagePromises);
      for (const items of results) {
        allItems.push(...items);
      }
    }

    console.log(`[bikes] fetched ${allItems.length} stations nationwide`);
    bikeCache = { items: allItems, fetchedAt: now };
    return allItems;
  } catch (err) {
    console.error("[bikes] API fetch error:", err);
    return [];
  }
}

/**
 * 초정밀 버스 위치 실시간 정보
 * endpoint: https://apis.data.go.kr/B551982/rte (또는 rte_v2)
 * 현재 서버 상태: HTTP 500 (서버측 장애)
 * 복구 시 자동 전환되도록 rte, rte_v2 모두 시도
 */
export async function fetchBusLocations(
  latitude: number,
  longitude: number
): Promise<any[]> {
  const key = PUBLIC_DATA_KEY();
  if (!key) return [];

  // rte_v2와 rte 엔드포인트 모두 시도
  const endpoints = [
    `https://apis.data.go.kr/B551982/rte_v2/rlt_prcn_bus_loc_v2?serviceKey=${key}&numOfRows=100&pageNo=1&type=json&lcgvmnInstCd=1100000000`,
    `https://apis.data.go.kr/B551982/rte/rlt_prcn_bus_loc_v2?serviceKey=${key}&numOfRows=100&pageNo=1&type=json`,
    `https://apis.data.go.kr/B551982/rte_v2/rlt_bus_loc_v2?serviceKey=${key}&numOfRows=100&pageNo=1&type=json`,
    `https://apis.data.go.kr/B551982/rte/rlt_bus_loc_v2?serviceKey=${key}&numOfRows=100&pageNo=1&type=json`,
  ];

  for (const url of endpoints) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) continue;
      const text = await res.text();
      if (text === "API not found" || text === "Unexpected errors") continue;
      const data = JSON.parse(text);
      const items = data?.body?.item || data?.response?.body?.items?.item || [];
      if (items.length > 0) {
        console.log(`[buses] SUCCESS from ${url.substring(0, 80)}... : ${items.length} buses`);
        return items;
      }
    } catch {
      continue;
    }
  }

  console.log("[buses] all endpoints failed, returning empty");
  return [];
}
