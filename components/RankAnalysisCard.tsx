'use client';

import React from 'react';
import { RankAnalysisResult, Category, GenderPool } from '@/lib/predictor/types';
import {
  TrendingUp,
  Target,
  Percent,
  Share2,
  Sparkles,
  ShieldCheck,
  MapPin,
  Award,
} from 'lucide-react';

interface RankAnalysisCardProps {
  analysis: RankAnalysisResult;
  category: Category;
  gender: GenderPool;
  homeState: string;
  onOpenShareModal: () => void;
}

export function RankAnalysisCard({
  analysis,
  category,
  gender,
  homeState,
  onOpenShareModal,
}: RankAnalysisCardProps) {
  const {
    estimatedRank,
    likelyRankRange,
    estimatedPercentile,
    volatilityBufferPercent,
    summary,
    examConfig,
  } = analysis;

  return (
    <div className="w-full bg-slate-950 text-white rounded-3xl p-5 sm:p-7 shadow-2xl border border-slate-800 transition-all text-left">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/40">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base sm:text-lg font-black text-white">
                {examConfig.name} Forecast
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-800 text-indigo-300 border border-slate-700">
                ±{volatilityBufferPercent}% Shift Variance
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {examConfig.counselingSourceLabel}
            </p>
          </div>
        </div>

        {/* Share Button */}
        <button
          onClick={onOpenShareModal}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-slate-900 border border-slate-700 text-slate-200 hover:text-indigo-400 hover:border-indigo-400 transition"
          title="Share Prediction Report on WhatsApp / Telegram"
        >
          <Share2 className="h-3.5 w-3.5" />
          <span>Share</span>
        </button>
      </div>

      {/* Main Focus: Big Predicted AIR + Range right below it */}
      <div className="py-5 sm:py-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="text-xs uppercase tracking-wider font-bold text-slate-400 block mb-1">
            Predicted All India Rank (AIR)
          </span>
          <div className="text-4xl sm:text-6xl font-black text-indigo-400 tracking-tight leading-none">
            #{estimatedRank.toLocaleString('en-IN')}
          </div>
          <div className="mt-2 text-sm sm:text-base font-semibold text-slate-200 flex items-center gap-2 flex-wrap">
            <span>Estimated Shift Range:</span>
            <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 border border-slate-800 text-white font-bold">
              {likelyRankRange.minRank.toLocaleString('en-IN')} – {likelyRankRange.maxRank.toLocaleString('en-IN')}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            ~{estimatedPercentile.toFixed(3)} percentile • Placed in top {((100 - estimatedPercentile)).toFixed(2)}% of {examConfig.candidateVolumeLabel}
          </p>
        </div>

        {/* Applied Student Profile Box */}
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 text-xs space-y-2 md:max-w-xs w-full">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Award className="h-3.5 w-3.5 text-indigo-400" />
            <span>Applied Credentials</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <span className="px-2 py-1 rounded-md bg-slate-800 text-slate-300 font-semibold">
              Category: <strong className="text-indigo-300">{category}</strong>
            </span>
            <span className="px-2 py-1 rounded-md bg-slate-800 text-slate-300 font-semibold">
              Pool: <strong className="text-indigo-300">{gender}</strong>
            </span>
            <span className="px-2 py-1 rounded-md bg-slate-800 text-slate-300 font-semibold">
              State: <strong className="text-indigo-300">{homeState}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Analytical Interpretation Summary Box */}
      <div className="p-4 rounded-2xl bg-slate-900/90 border border-indigo-900/40 flex items-start gap-3 text-left">
        <Sparkles className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          <strong className="text-white font-bold block mb-0.5">
            Analytical Insight & Strategic Takeaway:
          </strong>
          {summary}
        </div>
      </div>
    </div>
  );
}

