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
const STORAGE_KEY = "drawnRanks";

export default function Index() {
  const [mounted, setMounted] = useState(false);
  const [remainingRanks, setRemainingRanks] = useState<Record<number, number>>({});
  const [drawnRanks, setDrawnRanks] = useState<number[]>([]);
  const [lastDraw, setLastDraw] = useState<number | null>(null);

  // 클라이언트 렌더링 확인
  useEffect(() => {
    setMounted(true);
  }, []);

  // 초기화 및 로컬스토리지 복원
  useEffect(() => {
    if (!mounted) return;

    const saved = localStorage.getItem(STORAGE_KEY);
    const drawn = saved ? (JSON.parse(saved) as number[]) : [];

    // 등수별 남은 수량 계산
    const remaining: Record<number, number> = {};
    Object.entries(RANKS).forEach(([rankStr, count]) => {
      const rank = Number(rankStr);
      const drawnCount = drawn.filter(r => r === rank).length;
      remaining[rank] = count - drawnCount;
    });

    setRemainingRanks(remaining);
    setDrawnRanks(drawn);
    setLastDraw(drawn.length > 0 ? drawn[drawn.length - 1] : null);
  }, [mounted]);

  // localStorage에 저장
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(drawnRanks));
  }, [drawnRanks]);

  const handleDraw = () => {
    // 남은 등수 목록 생성
    const availableRanks: number[] = [];
    Object.entries(remainingRanks).forEach(([rankStr, count]) => {
      const rank = Number(rankStr);
      for (let i = 0; i < count; i++) {
        availableRanks.push(rank);
      }
    });

    if (availableRanks.length === 0) return; // 더 이상 남은 등수 없음

    const index = Math.floor(Math.random() * availableRanks.length);
    const nextRank = availableRanks[index];

    // 업데이트
    setDrawnRanks(prev => [...prev, nextRank]);
    setLastDraw(nextRank);
    setRemainingRanks(prev => ({
      ...prev,
      [nextRank]: prev[nextRank] - 1,
    }));
  };

  const handleReset = () => {
    const newRemaining: Record<number, number> = {};
    Object.entries(RANKS).forEach(([rankStr, count]) => {
      newRemaining[Number(rankStr)] = count;
    });

    setRemainingRanks(newRemaining);
    setDrawnRanks([]);
    setLastDraw(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  const remainingCount = Object.values(remainingRanks).reduce((a, b) => a + b, 0);

  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center px-4 py-8">
      <h1 className="text-3xl font-bold mb-6 text-indigo-700">🎯 등수 추첨기</h1>

      {remainingCount > 0 ? (
        <button
          onClick={handleDraw}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg text-lg font-semibold mb-4"
        >
          추첨하기 ({remainingCount} 남음)
        </button>
      ) : (
        <div className="text-2xl font-bold text-green-700 mb-4">
          ✅ 모든 추첨 완료
        </div>
      )}

      {lastDraw && (
        <div className="text-4xl font-bold text-green-600 mb-6 animate-bounce">
          🎉 {lastDraw}등 당첨!
        </div>
      )}

      <div className="w-full max-w-md bg-white p-6 rounded shadow mt-6">
        <h2 className="text-xl font-bold mb-4 text-gray-700">📋 당첨 현황</h2>
        {Object.keys(RANKS).map(rankStr => {
          const rank = Number(rankStr);
          const drawnCount = drawnRanks.filter(r => r === rank).length;
          return (
            <div key={rank} className="mb-2 flex justify-between">
              <span className="text-indigo-700 font-semibold">{rank}등</span>
              <span className="text-gray-800">{drawnCount} / {RANKS[rank as Rank]}</span>
            </div>
          );
        })}
      </div>

      <button
        onClick={handleReset}
        className="mt-6 text-sm text-red-500 hover:underline"
      >
        🔄 추첨 초기화
      </button>
    </div>
  );
}

