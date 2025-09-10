import type { MetaFunction } from "@remix-run/node";
import * as TITLE from './_lib/constant.title';

import { useEffect, useState } from "react";

export const meta: MetaFunction = () => {
  return [
    { title: TITLE.SITE_TITLE },
    { name: "description", content: TITLE.SITE_TITLE },
  ];
};

//import { useEffect, useState } from "react";

// 등수별 개수 정의
const RANKS = {
  1: 1,
  2: 3,
  3: 5,
  4: 10,
  5: 20,
  6: 31,
} as const;

type Rank = keyof typeof RANKS;
const TOTAL = Object.values(RANKS).reduce((a, b) => a + b, 0);

const STORAGE_KEYS = {
  shuffledRanks: "luckyDraw_shuffledRanks",
  drawIndex: "luckyDraw_drawIndex",
};

// 섞인 배열 만들기
function generateShuffledRanks(): number[] {
  const pool: number[] = [];

  Object.entries(RANKS).forEach(([rank, count]) => {
    for (let i = 0; i < count; i++) {
      pool.push(Number(rank));
    }
  });

  // Fisher-Yates Shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool;
}

export default function LuckyDraw() {
  const [mounted, setMounted] = useState(false);
  const [shuffledRanks, setShuffledRanks] = useState<number[]>([]);
  const [drawIndex, setDrawIndex] = useState(0);
  const [lastDraw, setLastDraw] = useState<number | null>(null);

  // 클라이언트에서만 동작
  useEffect(() => {
    setMounted(true);
  }, []);

  // 초기 로딩
  useEffect(() => {
    if (!mounted) return;

    const savedRanks = localStorage.getItem(STORAGE_KEYS.shuffledRanks);
    const savedIndex = localStorage.getItem(STORAGE_KEYS.drawIndex);

    if (savedRanks) {
      const ranks = JSON.parse(savedRanks) as number[];
      setShuffledRanks(ranks);
      setDrawIndex(Number(savedIndex) || 0);
      if (Number(savedIndex) > 0) {
        setLastDraw(ranks[Number(savedIndex) - 1]);
      }
    } else {
      const ranks = generateShuffledRanks();
      setShuffledRanks(ranks);
      setDrawIndex(0);
      setLastDraw(null);
      localStorage.setItem(STORAGE_KEYS.shuffledRanks, JSON.stringify(ranks));
      localStorage.setItem(STORAGE_KEYS.drawIndex, "0");
    }
  }, [mounted]);

  // 추첨하기
  const handleDraw = () => {
    if (drawIndex >= TOTAL) return;

    const nextRank = shuffledRanks[drawIndex];
    setLastDraw(nextRank);
    const nextIndex = drawIndex + 1;
    setDrawIndex(nextIndex);
    localStorage.setItem(STORAGE_KEYS.drawIndex, String(nextIndex));
  };

  // 초기화
  const handleReset = () => {
    const newRanks = generateShuffledRanks();
    setShuffledRanks(newRanks);
    setDrawIndex(0);
    setLastDraw(null);
    localStorage.setItem(STORAGE_KEYS.shuffledRanks, JSON.stringify(newRanks));
    localStorage.setItem(STORAGE_KEYS.drawIndex, "0");
  };

  // 당첨 현황
  const drawnRanks = shuffledRanks.slice(0, drawIndex);
  const countByRank = drawnRanks.reduce<Record<number, number>>((acc, rank) => {
    acc[rank] = (acc[rank] || 0) + 1;
    return acc;
  }, {});

  const remaining = TOTAL - drawIndex;

  if (!mounted) return null;

  return (
    <div className="min-h-screen flex flex-col items-center px-4 py-8">
      <h1 className="text-6xl font-bold mb-16 text-red-600">LUCKY DRAW</h1>

      {remaining > 0 ? (
        <button
          onClick={handleDraw}
          className="bg-red-500 text-white px-16 py-6 rounded-lg text-2xl font-semibold mb-14"
        >
          추첨하기 ({remaining} 남음)
        </button>
      ) : (
        <div className="text-2xl font-bold text-white mb-10">
          ✅ 모든 추첨 완료!
        </div>
      )}

      {lastDraw && (
        <div className="text-4xl font-bold text-white mb-16 animate-bounce">
          🎉 {lastDraw}등 당첨!
        </div>
      )}

      <div className="w-full max-w-md bg-white p-6 rounded shadow mt-6">
        <h2 className="text-xl font-bold mb-4 text-black">당첨 현황</h2>
        {Object.entries(RANKS).map(([rank, total]) => (
          <div key={rank} className="mb-2 flex justify-between">
            <span className="text-gray-500 font-semibold">{rank}등</span>
            <span className="text-gray-800">
              {countByRank[Number(rank)] || 0} / {total}
            </span>
          </div>
        ))}
      </div>

      <button
        onClick={handleReset}
        className="mt-16 text-sm text-white hover:underline"
      >
        🔄 추첨 초기화
      </button>
    </div>
  );
}

