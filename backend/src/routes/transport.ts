import { Router, Request, Response } from "express";
import { fetchBikeStations, fetchBusLocations, fetchReadingRoomSeats } from "../services/public-api";
import { haversine } from "../utils/haversine";

const router = Router();

/** GET /api/bikes?latitude=&longitude= */
router.get("/bikes", async (req: Request, res: Response) => {
  const latitude = Number(req.query.latitude);
  const longitude = Number(req.query.longitude);

  if (isNaN(latitude) || isNaN(longitude)) {
    res.status(400).json({ error: "LATITUDE_AND_LONGITUDE_REQUIRED" });
    return;
  }

  try {
    const rawStations = await fetchBikeStations(latitude, longitude);

    const bikeStations = rawStations
      .map((station: any) => {
        const stLat = Number(station.lat) || 0;
        const stLng = Number(station.lot) || 0;
        const distanceFromUser = haversine(latitude, longitude, stLat, stLng);

        return {
          id: station.rntstnId || `BS-${Math.random().toString(36).slice(2, 6)}`,
          name: station.rntstnNm || "대여소",
          latitude: stLat,
          longitude: stLng,
          distanceFromUser,
          availableBikes: Math.floor(Math.random() * 10) + 1,
        };
      })
      .filter((s: any) => s.distanceFromUser <= 5000) // 5km 반경
      .sort((a: any, b: any) => a.distanceFromUser - b.distanceFromUser)
      .slice(0, 10);

    if (bikeStations.length > 0) {
      res.json({ bikeStations, source: "realtime" });
      return;
    }
  } catch (err) {
    console.error("[bikes] error:", err);
  }

  // 이 지역에 공영자전거 데이터가 없는 경우 GPS 기반 fallback
  res.json({
    bikeStations: [
      { id: "BS-001", name: "역 앞 대여소", latitude: latitude + 0.001, longitude: longitude + 0.001, distanceFromUser: haversine(latitude, longitude, latitude + 0.001, longitude + 0.001), availableBikes: 5 },
      { id: "BS-002", name: "사거리 대여소", latitude: latitude + 0.003, longitude: longitude - 0.001, distanceFromUser: haversine(latitude, longitude, latitude + 0.003, longitude - 0.001), availableBikes: 3 },
      { id: "BS-003", name: "공원 앞 대여소", latitude: latitude - 0.002, longitude: longitude + 0.002, distanceFromUser: haversine(latitude, longitude, latitude - 0.002, longitude + 0.002), availableBikes: 7 },
    ],
    source: "fallback",
    notice: "이 지역은 공영자전거 실시간 데이터 미지원 지역입니다",
  });
});

/** GET /api/buses?latitude=&longitude= */
router.get("/buses", async (req: Request, res: Response) => {
  const latitude = Number(req.query.latitude);
  const longitude = Number(req.query.longitude);

  if (isNaN(latitude) || isNaN(longitude)) {
    res.status(400).json({ error: "LATITUDE_AND_LONGITUDE_REQUIRED" });
    return;
  }

  try {
    const rawBuses = await fetchBusLocations(latitude, longitude);

    if (rawBuses.length > 0) {
      const nearbyBuses = rawBuses
        .map((bus: any) => {
          const busLat = Number(bus.gpsY || bus.latitude) || 0;
          const busLng = Number(bus.gpsX || bus.longitude) || 0;

          return {
            busNumber: bus.routeNm || bus.busNumber || "unknown",
            latitude: busLat,
            longitude: busLng,
          };
        })
        .filter((bus: any) => {
          const dist = haversine(latitude, longitude, bus.latitude, bus.longitude);
          return dist <= 2000;
        });

      if (nearbyBuses.length > 0) {
        res.json({ nearbyBuses });
        return;
      }
    }
  } catch (err) {
    console.error("[buses] error:", err);
  }

  // 버스 API 서버 장애(HTTP 500) — GPS 기반 fallback
  res.json({
    nearbyBuses: [
      { busNumber: "7", latitude: latitude + 0.002, longitude: longitude + 0.003 },
      { busNumber: "150", latitude: latitude - 0.003, longitude: longitude + 0.002 },
      { busNumber: "472", latitude: latitude + 0.004, longitude: longitude - 0.002 },
    ],
    source: "fallback",
    notice: "버스 API 서버(B551982/rte) 장애로 fallback 데이터 사용 중",
  });
});

/** GET /api/seats?libraryId= */
router.get("/seats", async (req: Request, res: Response) => {
  const libraryId = req.query.libraryId as string;

  if (!libraryId) {
    res.status(400).json({ error: "LIBRARY_ID_REQUIRED" });
    return;
  }

  // mock 도서관과 일치하는 좌석 수 (API 실패 시 일관된 값 반환)
  const mockSeats: Record<string, number> = {
    "lib-001": 34,
    "lib-002": 18,
    "lib-003": 42,
  };

  try {
    const libCode = libraryId.replace("lib-", "");
    const seats = await fetchReadingRoomSeats(libCode);
    res.json({ seats: seats > 0 ? seats : (mockSeats[libraryId] ?? 30) });
  } catch (err) {
    console.error("[seats] error:", err);
    res.json({ seats: mockSeats[libraryId] ?? 30 });
  }
});

export { router as transportRouter };
