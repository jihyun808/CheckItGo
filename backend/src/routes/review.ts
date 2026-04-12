import { Router, Response } from "express";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { askClaude } from "../services/claude";
import { haversine } from "../utils/haversine";
import { fetchBikeStations } from "../services/public-api";
import { createReview, getRecentReviews } from "../services/db";

const router = Router();

/** GET /api/bike-return?latitude=&longitude= */
router.get("/bike-return", async (req: AuthRequest, res: Response) => {
  const latitude = Number(req.query.latitude);
  const longitude = Number(req.query.longitude);

  if (isNaN(latitude) || isNaN(longitude)) {
    res.status(400).json({ error: "LATITUDE_AND_LONGITUDE_REQUIRED" });
    return;
  }

  try {
    const rawStations = await fetchBikeStations(latitude, longitude);

    const returnStations = rawStations
      .map((station: any) => {
        const stLat = Number(station.stationLatitude || station.lat) || 0;
        const stLng = Number(station.stationLongitude || station.lng) || 0;
        const distance = haversine(latitude, longitude, stLat, stLng);
        const totalSlots = Number(station.rackTotCnt || 0);
        const usedSlots = Number(station.parkingBikeTotCnt || 0);
        const availableSlots = Math.max(totalSlots - usedSlots, 0);

        return {
          stationName: station.stationName || station.name || "대여소",
          distance,
          availableSlots,
        };
      })
      .filter((s: any) => s.availableSlots > 0)
      .sort((a: any, b: any) => a.distance - b.distance);

    if (returnStations.length > 0) {
      res.json(returnStations[0]);
    } else {
      res.json({
        stationName: "주변 반납소 없음",
        distance: 0,
        availableSlots: 0,
      });
    }
  } catch (err) {
    console.error("[bike-return] error:", err);
    res.json({
      stationName: "도서관 앞 대여소",
      distance: 50,
      availableSlots: 8,
    });
  }
});

/** POST /api/review (requires auth) */
router.post("/review", requireAuth, async (req: AuthRequest, res: Response) => {
  const { bookIsbn, comment } = req.body;

  if (!bookIsbn || !comment) {
    res.status(400).json({ error: "BOOK_ISBN_AND_COMMENT_REQUIRED" });
    return;
  }

  // Save review to SQLite
  createReview(req.userId!, bookIsbn, comment);

  // Get user's review history from DB for context
  const userReviews = getRecentReviews(req.userId!);
  const historyContext = userReviews
    .map((r) => `ISBN: ${r.book_isbn}, 감상: ${r.comment}`)
    .join("\n");

  try {
    const systemPrompt = `당신은 독서 이력 기반 추천 AI입니다.
사용자의 독후 감상을 보고 다음에 읽을 책 5권을 추천하세요.

반드시 아래 JSON 형식으로만 응답하세요 (다른 텍스트 없이):
{
  "nextBooks": [
    {
      "id": "1",
      "title": "책 제목",
      "author": "저자명",
      "genre": "장르",
      "tag": "감정 태그",
      "coverColor": "#hex색상코드",
      "isbn": "13자리ISBN"
    }
  ]
}

- 5권 정확히
- isbn은 실제 한국 도서 ISBN-13
- 이전 감상 이력을 참고하여 취향에 맞게 추천`;

    const userMessage = `이번 감상: ${comment}\n\n이전 독서 이력:\n${historyContext}`;
    const raw = await askClaude(systemPrompt, userMessage);

    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("Invalid response");

    const result = JSON.parse(jsonMatch[0]);
    res.json({ nextBooks: result.nextBooks });
  } catch (err) {
    console.error("[review] Claude API error:", err);
    res.json({
      nextBooks: [
        {
          id: "4",
          title: "나는 나로 살기로 했다",
          author: "김수현",
          genre: "에세이",
          tag: "자기 위로",
          coverColor: "#E8A598",
          isbn: "9791188910205",
        },
        {
          id: "5",
          title: "죽고 싶지만 떡볶이는 먹고 싶어",
          author: "백세희",
          genre: "에세이",
          tag: "솔직한 위로",
          coverColor: "#FFD93D",
          isbn: "9791196067694",
        },
        {
          id: "6",
          title: "언어의 온도",
          author: "이기주",
          genre: "에세이",
          tag: "따뜻한 말",
          coverColor: "#B5E4CA",
          isbn: "9788950982126",
        },
      ],
    });
  }
});

export { router as reviewRouter };
