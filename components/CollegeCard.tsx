'use client';

import React, { useState } from 'react';
import {
  CollegePredictionItem,
  ChanceLabel,
} from '@/lib/predictor/types';
import { getWhyThisCollege, getCutoffTrend } from '@/lib/predictor/engine';
import {
  Check,
  Target,
  Award,
  ArrowUpRight,
  Plus,
  BookmarkCheck,
  TrendingDown,
  TrendingUp,
  Minus,
} from 'lucide-react';

interface CollegeCardProps {
  item: CollegePredictionItem;
  candidateRank: number;
  selectedCompareList: CollegePredictionItem[];
  onToggleCompare: (item: CollegePredictionItem) => void;
  preferenceList: string[]; // ids of preference items
  onTogglePreference: (item: CollegePredictionItem) => void;
}

// Sparkline SVG component for 3-year cutoff trend
function Sparkline({
  points,
  direction,
}: {
  points: number[];
  direction: 'tougher' | 'easier' | 'stable';
}) {
  if (!points || points.length < 2) return null;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const width = 44;
  const height = 16;

  // In rank terms: lower number is tougher/higher
  const coords = points
    .map((p, idx) => {
      const x = (idx / (points.length - 1)) * (width - 8) + 4;
      const y = height - 4 - ((p - min) / range) * (height - 8);
      return `${x},${y}`;
    })
    .join(' ');

  const strokeColor =
    direction === 'tougher'
      ? '#d97706' // amber
      : direction === 'easier'
      ? '#059669' // emerald
      : '#64748b'; // slate

  return (
    <svg width={width} height={height} className="overflow-visible inline-block shrink-0">
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords}
      />
      {points.map((p, idx) => {
        const x = (idx / (points.length - 1)) * (width - 8) + 4;
        const y = height - 4 - ((p - min) / range) * (height - 8);
        return <circle key={idx} cx={x} cy={y} r="2" fill={strokeColor} />;
      })}
    </svg>
  );
}

export function CollegeCard({
  item,
  candidateRank,
  selectedCompareList,
  onToggleCompare,
  preferenceList,
  onTogglePreference,
}: CollegeCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const { record, effectiveClosingRank, chanceLabel, bufferDelta } = item;
  const isCompareSelected = selectedCompareList?.some((c) => c?.record?.id === record.id) ?? false;
  const isInPrefList = preferenceList?.includes(record.id) ?? false;

  // Safe opening rank fallback
  const openingRank = record.openingRank || Math.round(effectiveClosingRank * 0.35);

  // Buffer calculation & visual progress percentage
  const isAhead = bufferDelta >= 0;
  const aheadRankCount = isAhead ? bufferDelta : Math.abs(bufferDelta);
  const bufferText = isAhead
    ? `+${aheadRankCount.toLocaleString('en-IN')} buffer`
    : `-${aheadRankCount.toLocaleString('en-IN')} buffer`;

  // Dynamic progress fill percentage (matches visual reference)
  const bufferPercent = Math.min(
    100,
    Math.max(
      15,
      isAhead
        ? Math.min(96, Math.round(55 + (aheadRankCount / (effectiveClosingRank || 1)) * 40))
        : Math.max(20, Math.round(45 - (aheadRankCount / (candidateRank || 1)) * 30))
    )
  );

  // Quota & Gender labels
  const quotaLabel =
    record.quota === 'HS'
      ? 'Home State'
      : record.quota === 'AI'
      ? 'All India'
      : 'Other State';

  const genderLabel =
    record.gender === 'Female-only'
      ? 'Female-only'
      : 'GN (Gender-Neutral)';

  // Why this college & trend
  const whyReason = getWhyThisCollege(record, chanceLabel);
  const trend = getCutoffTrend(record);
  const rawPoints = [
    record.closingRank2023,
    record.closingRank2024,
    record.closingRank2025 ?? effectiveClosingRank,
  ];
  const trendPoints = rawPoints.filter(
    (n): n is number => typeof n === 'number' && !isNaN(n) && n > 0
  );

  // Tier Badge & Color Styling
  const renderTierBadge = () => {
    switch (chanceLabel) {
      case 'Safe':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Check className="h-3 w-3 stroke-[3]" />
            <span>Safe</span>
          </span>
        );
      case 'Likely':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold bg-amber-50 text-amber-700 border border-amber-200">
            <Target className="h-3 w-3 stroke-[2.5]" />
            <span>Target</span>
          </span>
        );
      case 'Reach':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold bg-purple-50 text-purple-700 border border-purple-200">
            <Award className="h-3 w-3 stroke-[2.5]" />
            <span>Dream</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold bg-slate-100 text-slate-600 border border-slate-200">
            <span>Low Chance</span>
          </span>
        );
    }
  };

  const barColor =
    chanceLabel === 'Safe'
      ? 'bg-emerald-500'
      : chanceLabel === 'Likely'
      ? 'bg-amber-500'
      : chanceLabel === 'Reach'
      ? 'bg-purple-500'
      : 'bg-slate-400';

  const bufferTextColor =
    chanceLabel === 'Safe'
      ? 'text-emerald-600'
      : chanceLabel === 'Likely'
      ? 'text-amber-600'
      : chanceLabel === 'Reach'
      ? 'text-purple-600'
      : 'text-slate-600';

  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl p-5 border border-slate-200/90 shadow-xs hover:shadow-md transition-all flex flex-col justify-between h-full group text-left">
      <div>
        {/* Top Header Row: College Type, Tier Badge, and Compare Checkbox */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200/70 uppercase tracking-wide">
              {record.type}
            </span>
            {renderTierBadge()}
          </div>

          {/* Top Right Compare Checkbox matching reference image */}
          <button
            type="button"
            onClick={() => onToggleCompare(item)}
            className={`h-5 w-5 rounded-md border flex items-center justify-center transition-all ${
              isCompareSelected
                ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                : 'border-slate-300 hover:border-slate-400 bg-white text-transparent'
            }`}
            title={isCompareSelected ? 'Selected for comparison' : 'Click to compare up to 4 colleges'}
            aria-label={`Compare ${record.institute}`}
          >
            <Check className="h-3.5 w-3.5 stroke-[3]" />
          </button>
        </div>

        {/* Institute Title */}
        <h3 className="font-extrabold text-slate-900 text-base sm:text-lg leading-snug line-clamp-2 mt-3 group-hover:text-indigo-600 transition">
          {record.institute}
        </h3>

        {/* Branch / Course Name */}
        <p className="text-xs sm:text-[13px] text-slate-500 font-medium line-clamp-2 mt-1 min-h-[34px]">
          {record.branch}
        </p>

        {/* Metadata Pills Row (Quota, Gender, NIRF) */}
        <div className="flex items-center gap-1.5 flex-wrap mt-3">
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-semibold">
            {quotaLabel}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-semibold">
            {genderLabel}
          </span>
          {record.nirfRank > 0 ? (
            <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-100 text-[11px] font-bold">
              NIRF #{record.nirfRank}
            </span>
          ) : (
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-semibold">
              {record.city}
            </span>
          )}
        </div>

        {/* Rank vs Cutoff Buffer & Smooth Progress Bar */}
        <div className="mt-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Your rank vs cutoff</span>
            <span className={`font-bold text-xs sm:text-sm ${bufferTextColor}`}>
              {bufferText}
            </span>
          </div>

          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${barColor}`}
              style={{ width: `${bufferPercent}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
            <span>Open: ~{openingRank.toLocaleString('en-IN')}</span>
            <span>Close: ~{effectiveClosingRank.toLocaleString('en-IN')}</span>
          </div>
        </div>

        {/* Bottom Stat Container with 3 Columns */}
        <div className="mt-4 bg-slate-50 rounded-2xl p-2.5 sm:p-3 border border-slate-100 grid grid-cols-3 gap-2 text-center">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Your Rank</span>
            <span className="text-sm sm:text-base font-black text-slate-900">
              {candidateRank.toLocaleString('en-IN')}
            </span>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Closing</span>
            <span className="text-sm sm:text-base font-black text-slate-900">
              {effectiveClosingRank.toLocaleString('en-IN')}
            </span>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Category</span>
            <span className="text-sm sm:text-base font-black text-slate-900">
              {record.category}
            </span>
          </div>
        </div>

        {/* Expandable Details Container */}
        {isExpanded && (
          <div className="mt-4 pt-3.5 border-t border-slate-100 space-y-2.5 text-xs text-slate-600 animate-in fade-in duration-200">
            {/* Why this college */}
            <div className="p-2.5 rounded-xl bg-indigo-50/60 border border-indigo-100 text-indigo-950">
              <strong className="block text-[11px] font-bold text-indigo-700 uppercase mb-0.5">
                Why this college?
              </strong>
              <span>{whyReason}</span>
            </div>

            {/* Salary & Annual fee */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Avg Salary</span>
                <span className="text-sm font-black text-emerald-600">{record.avgPackage}</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Annual Fee</span>
                <span className="text-xs font-bold text-slate-700">{record.tuitionFee}</span>
              </div>
            </div>

            {/* Past 3-year cutoff trend */}
            <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500">Past Trend:</span>
              <div className="flex items-center gap-1.5">
                <Sparkline points={trendPoints} direction={trend.direction} />
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded border inline-flex items-center gap-1 ${trend.badgeClass}`}
                >
                  {trend.direction === 'tougher' ? (
                    <TrendingUp className="h-3 w-3" />
                  ) : trend.direction === 'easier' ? (
                    <TrendingDown className="h-3 w-3" />
                  ) : (
                    <Minus className="h-3 w-3" />
                  )}
                  {trend.label}
                </span>
              </div>
            </div>

            {/* Location & Authority */}
            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
              <span>📍 {record.city}, {record.state}</span>
              {record.counselingAuthority && (
                <span className="font-semibold text-slate-500">🏛️ {record.counselingAuthority}</span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Card Footer: More details ↗ & Add Choice Button */}
      <div className="pt-3.5 mt-4 border-t border-slate-100 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 transition"
        >
          <span>{isExpanded ? 'Less details' : 'More details'}</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onTogglePreference(item)}
          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
            isInPrefList
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100'
              : 'bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200'
          }`}
          title="Save to your Counselling Preferences in navbar"
        >
          {isInPrefList ? (
            <>
              <BookmarkCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>Saved</span>
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5 text-indigo-600" />
              <span>Add Choice</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
