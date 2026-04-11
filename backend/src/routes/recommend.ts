import { Router, Request, Response } from "express";
import booksData from "../data/books.json";

const router = Router();

interface BookEntry {
  id: string;
  title: string;
  author: string;
  genre: string;
  tag: string;
  coverColor: string;
  isbn: string;
  keywords: string[];
}

const BOOKS_BY_EMOTION = booksData as Record<string, BookEntry[]>;

const EMOTION_KO: Record<string, string> = {
  tired: "지친",
  excited: "설레는",
  bored: "심심한",
  growth: "성장하고 싶은",
  sad: "우울한",
  thrilling: "짜릿한 걸 원하는",
};

const EMOTION_REASONS: Record<string, string> = {
  tired: "오늘 지친 마음을 다독여줄 따뜻한 책들을 골라봤어요.",
  excited: "설레는 기분에 어울리는 두근두근한 이야기들이에요.",
  bored: "지루함을 단숨에 날려줄 흥미진진한 책들을 추천해요.",
  growth: "한 걸음 더 성장하고 싶은 당신을 위한 책이에요.",
  sad: "우울한 마음에 가만히 곁을 내어줄 책들이에요.",
  thrilling: "짜릿한 긴장감을 원하는 당신을 위한 책이에요.",
};

function pickRandom<T>(arr: T[], n: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}

/** 자유 텍스트와 책 키워드 매칭 점수 */
function scoreByKeywords(book: BookEntry, text: string): number {
  const lower = text.toLowerCase();
  let score = 0;
  for (const kw of book.keywords) {
    if (lower.includes(kw.toLowerCase())) score += 2;
  }
  if (lower.includes(book.genre.toLowerCase())) score += 1;
  if (lower.includes(book.tag.toLowerCase())) score += 1;
  return score;
}

/** POST /api/recommend */
router.post("/recommend", async (req: Request, res: Response) => {
  const { emotion, freeText } = req.body;

  if (!emotion) {
    res.status(400).json({ error: "EMOTION_REQUIRED" });
    return;
  }

  const pool = BOOKS_BY_EMOTION[emotion];
  if (!pool || pool.length === 0) {
    res.status(400).json({ error: "INVALID_EMOTION" });
    return;
  }

  let selected: BookEntry[];
  let reason: string;

  if (freeText && freeText.trim()) {
    // 키워드 매칭 점수 기반 정렬, 동점이면 랜덤
    const scored = pool
      .map((b) => ({ book: b, score: scoreByKeywords(b, freeText) }))
      .sort((a, b) => b.score - a.score || Math.random() - 0.5);

    const top = scored.slice(0, 3).map((s) => s.book);
    // 점수가 모두 0이면 랜덤 추천
    selected = scored[0].score > 0 ? top : pickRandom(pool, 3);

    const emotionKo = EMOTION_KO[emotion] || emotion;
    reason = scored[0].score > 0
      ? `"${freeText.trim()}"라는 ${emotionKo} 마음에 어울리는 책을 골라봤어요.`
      : `${emotionKo} 기분에 맞춰 추천해드려요.`;
  } else {
    selected = pickRandom(pool, 3);
    reason = EMOTION_REASONS[emotion] || "오늘의 기분에 맞는 책을 추천해드려요.";
  }

  // keywords 필드는 응답에서 제외
  const books = selected.map(({ keywords, ...rest }) => rest);

  res.json({ reason, books });
});

export { router as recommendRouter };
