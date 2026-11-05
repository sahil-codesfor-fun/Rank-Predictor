'use client';

import React, { useState } from 'react';
import {
  CollegePredictionItem,
  ChanceLabel,
} from '@/lib/predictor/types';
import { getWhyThisCollege, getCutoffTrend } from '@/lib/predictor/engine';
import {
  Building2,
  Award,
  Wallet,
  Briefcase,
  CheckSquare,
  Square,
  MapPin,
  TrendingDown,
  TrendingUp,
  Minus,
  HelpCircle,
  Plus,
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';

export interface CollegeGroupData {
  institute: string;
  nirfRank: number;
  city: string;
  state: string;
  type: string;
  tuitionFee: string;
  avgPackage: string;
  counselingAuthority?: string;
  items: CollegePredictionItem[];
  primaryChanceLabel: ChanceLabel;
}

interface CollegeCardProps {
  group: CollegeGroupData;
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
  group,
  candidateRank,
  selectedCompareList,
  onToggleCompare,
  preferenceList,
  onTogglePreference,
}: CollegeCardProps) {
  const [showAllBranches, setShowAllBranches] = useState(false);

  // Distinct color palettes with meaningful tiers:
  // Green for Safe, Amber for Likely/Target, Purple/Red for Reach/Dream, Slate for Long shot
  const tierBadges: Record<ChanceLabel, { badge: string; dot: string }> = {
    Safe: {
      badge: 'bg-emerald-50 text-emerald-800 border-emerald-300 font-extrabold',
      dot: 'bg-emerald-500',
    },
    Likely: {
      badge: 'bg-amber-50 text-amber-800 border-amber-300 font-extrabold',
      dot: 'bg-amber-500',
    },
    Reach: {
      badge: 'bg-purple-50 text-purple-800 border-purple-300 font-extrabold',
      dot: 'bg-purple-500',
    },
    'Long shot': {
      badge: 'bg-slate-100 text-slate-700 border-slate-300 font-extrabold',
      dot: 'bg-slate-500',
    },
  };

  const displayedBranches = showAllBranches ? group.items : group.items.slice(0, 3);
  const hiddenBranchesCount = group.items.length - displayedBranches.length;

  // Curated one-line "Why this college?"
  const whyCollegeText = getWhyThisCollege(group.items[0].record, group.primaryChanceLabel);

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all text-left">
      {/* College Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200">
              {group.type}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600">
              <Award className="h-3.5 w-3.5" />
              NIRF #{group.nirfRank}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
              <MapPin className="h-3.5 w-3.5 text-slate-400" />
              {group.city}, {group.state}
            </span>
            {group.counselingAuthority && (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                {group.counselingAuthority}
              </span>
            )}
          </div>

          <h3 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
            {group.institute}
          </h3>

          {/* One-line "Why this college?" */}
          <div className="flex items-start gap-1.5 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100 mt-2">
            <Info className="h-3.5 w-3.5 text-indigo-600 shrink-0 mt-0.5" />
            <span>
              <strong className="text-slate-800">Why this college:</strong> {whyCollegeText}
            </span>
          </div>
        </div>

        {/* Overview Stats: Avg Package & Tuition */}
        <div className="flex sm:flex-col items-end justify-between sm:justify-start gap-1 sm:text-right shrink-0 pt-2 sm:pt-0">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Avg Package</span>
            <span className="text-sm sm:text-base font-black text-emerald-600">
              {group.avgPackage}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block">Tuition Fee</span>
            <span className="text-xs font-semibold text-slate-600">
              {group.tuitionFee}
            </span>
          </div>
        </div>
      </div>

      {/* Eligible Branches Inside this College */}
      <div className="mt-4 space-y-3">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Eligible Branches for Your Rank ({group.items.length})
        </div>

        <div className="divide-y divide-slate-100">
          {displayedBranches.map((item) => {
            const { record, effectiveClosingRank, chanceLabel, bufferDelta } = item;
            const isCompareSelected = selectedCompareList.some((c) => c.record.id === record.id);
            const isInPrefList = preferenceList.includes(record.id);
            const trend = getCutoffTrend(record);
            const trendPoints = [
              record.closingRank2023 || effectiveClosingRank,
              record.closingRank2024 || effectiveClosingRank,
              record.closingRank2025 || effectiveClosingRank,
            ];

            const isHomeState = record.quota === 'HS';
            const quotaLabel = isHomeState ? 'Home State seat (HS)' : 'Other State seat (OS)';
            const quotaTooltip = isHomeState
              ? 'Home State quota: ~50% seats reserved for students who completed Class 12 in this state.'
              : 'Other State quota: Open to students from all other states across India.';

            const aheadRankCount = bufferDelta >= 0 ? bufferDelta : Math.abs(bufferDelta);
            const rankStatusSentence =
              bufferDelta >= 0
                ? `You’re ${aheadRankCount.toLocaleString('en-IN')} ranks ahead of last year’s cutoff`
                : `You’re ${aheadRankCount.toLocaleString('en-IN')} ranks behind last year’s cutoff`;

            const currentTier = tierBadges[chanceLabel] || tierBadges.Safe;

            return (
              <div
                key={record.id}
                className="py-3.5 first:pt-1 last:pb-1 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                {/* Left Branch Info */}
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold border ${currentTier.badge}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${currentTier.dot}`} />
                      {chanceLabel}
                    </span>

                    <h4 className="text-sm font-bold text-slate-900">
                      {record.branch}
                    </h4>

                    {/* Quota with plain English title */}
                    <span
                      title={quotaTooltip}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 cursor-help"
                    >
                      {quotaLabel}
                      <HelpCircle className="h-3 w-3 text-slate-400" />
                    </span>
                  </div>

                  {/* Plain English Cutoff & Safety Explanation */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">
                      Last year this branch closed at rank{' '}
                      <strong className="text-slate-900">{effectiveClosingRank.toLocaleString('en-IN')}</strong>
                    </span>
                    <span className="hidden sm:inline text-slate-300">•</span>
                    <span className={`font-semibold ${bufferDelta >= 0 ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {rankStatusSentence}
                    </span>
                  </div>

                  {/* Cutoff Trend with Sparkline */}
                  <div className="flex items-center gap-2 text-xs pt-0.5">
                    <span className="text-[11px] text-slate-400">Cutoff Trend (23/24/25):</span>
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

                {/* Right Branch Actions: Add to preferences & Compare */}
                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                  {/* Compare button */}
                  <button
                    type="button"
                    onClick={() => onToggleCompare(item)}
                    className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg border transition-all ${
                      isCompareSelected
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-400'
                    }`}
                    title="Select to compare up to 4 branches"
                  >
                    {isCompareSelected ? (
                      <CheckSquare className="h-3.5 w-3.5" />
                    ) : (
                      <Square className="h-3.5 w-3.5" />
                    )}
                    <span className="text-[11px]">Compare</span>
                  </button>

                  {/* Add to preference list */}
                  <button
                    type="button"
                    onClick={() => onTogglePreference(item)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      isInPrefList
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100'
                        : 'bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200'
                    }`}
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
          })}
        </div>

        {/* Show More Branches Toggle if college has > 3 eligible branches */}
        {group.items.length > 3 && (
          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => setShowAllBranches(!showAllBranches)}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 border border-indigo-100 transition"
            >
              {showAllBranches ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  <span>Show fewer branches</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" />
                  <span>Show {hiddenBranchesCount} more branch{hiddenBranchesCount > 1 ? 'es' : ''} at {group.institute}</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
