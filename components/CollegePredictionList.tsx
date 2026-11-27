'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  CollegePredictionItem,
  ChanceLabel,
  CollegeType,
  Quota,
} from '@/lib/predictor/types';
import { CollegeCard } from './CollegeCard';
import {
  Search,
  Filter,
  SlidersHorizontal,
  Building,
  GraduationCap,
  ArrowUpDown,
  X,
  ChevronDown,
} from 'lucide-react';

interface CollegePredictionListProps {
  items: CollegePredictionItem[];
  candidateRank: number;
  selectedCompareList: CollegePredictionItem[];
  onToggleCompare: (item: CollegePredictionItem) => void;
  preferenceList: string[]; // array of collegeIds
  onTogglePreference: (item: CollegePredictionItem) => void;
}

export function CollegePredictionList({
  items,
  candidateRank,
  selectedCompareList,
  onToggleCompare,
  preferenceList,
  onTogglePreference,
}: CollegePredictionListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTier, setSelectedTier] = useState<ChanceLabel | 'ALL'>('ALL');
  const [selectedType, setSelectedType] = useState<CollegeType | 'ALL'>('ALL');
  const [selectedQuota, setSelectedQuota] = useState<Quota | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<'quality' | 'nirf' | 'package' | 'cutoff' | 'cushion'>('quality');

  // Show top 6 cards initially (2 rows of 3), expandable
  const [visibleCount, setVisibleCount] = useState(6);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  // Reset pagination when tier or search query changes
  useEffect(() => {
    setVisibleCount(6);
  }, [selectedTier, searchQuery, selectedType, selectedQuota, sortBy]);

  // Count items by tier - ensures Reach + Likely + Safe + Long shot == ALL
  const tierCounts = useMemo(() => {
    const counts = { ALL: items.length, Reach: 0, Likely: 0, Safe: 0, 'Long shot': 0 };
    for (const item of items) {
      if (counts[item.chanceLabel] !== undefined) {
        counts[item.chanceLabel]++;
      }
    }
    return counts;
  }, [items]);

  // Check if any college has JAC Delhi counseling
  const hasJacDelhiColleges = useMemo(() => {
    return items.some((i) => i.record.counselingAuthority?.includes('JAC Delhi'));
  }, [items]);

  // Extract distinct college types
  const availableTypes = useMemo(() => {
    const set = new Set<CollegeType>();
    items.forEach((i) => set.add(i.record.type));
    return Array.from(set);
  }, [items]);

  // Priority ranking for tiers: Reach (aiming high) -> Likely -> Safe -> Long shot
  const tierRankMap: Record<ChanceLabel, number> = {
    Reach: 0,
    Likely: 1,
    Safe: 2,
    'Long shot': 3,
  };

  // Filtered items
  const filteredItems = useMemo(() => {
    return items
      .filter((item) => {
        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchesName = item.record.institute.toLowerCase().includes(q);
          const matchesBranch = item.record.branch.toLowerCase().includes(q);
          const matchesCity = item.record.city.toLowerCase().includes(q);
          const matchesAuthority = item.record.counselingAuthority?.toLowerCase().includes(q);
          if (!matchesName && !matchesBranch && !matchesCity && !matchesAuthority) return false;
        }

        // Tier filter
        if (selectedTier !== 'ALL' && item.chanceLabel !== selectedTier) {
          return false;
        }

        // College Type filter
        if (selectedType !== 'ALL' && item.record.type !== selectedType) {
          return false;
        }

        // Quota filter
        if (selectedQuota !== 'ALL' && item.record.quota !== selectedQuota) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'quality') {
          if (selectedTier === 'ALL') {
            const tierDiff = tierRankMap[a.chanceLabel] - tierRankMap[b.chanceLabel];
            if (tierDiff !== 0) return tierDiff;
          }
          return a.record.nirfRank - b.record.nirfRank;
        }
        if (sortBy === 'nirf') {
          return a.record.nirfRank - b.record.nirfRank;
        }
        if (sortBy === 'cutoff') {
          return a.effectiveClosingRank - b.effectiveClosingRank;
        }
        if (sortBy === 'cushion') {
          return b.bufferDelta - a.bufferDelta;
        }
        if (sortBy === 'package') {
          const parseP = (str: string) => parseFloat(str.replace(/[^0-9.]/g, '')) || 0;
          return parseP(b.record.avgPackage) - parseP(a.record.avgPackage);
        }
        return 0;
      });
  }, [items, searchQuery, selectedTier, selectedType, selectedQuota, sortBy]);

  const displayedItems = filteredItems.slice(0, visibleCount);
  const remainingCount = filteredItems.length - displayedItems.length;

  const activeFiltersCount =
    (selectedTier !== 'ALL' ? 1 : 0) +
    (selectedType !== 'ALL' ? 1 : 0) +
    (selectedQuota !== 'ALL' ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  return (
    <div className="w-full space-y-6 text-left">
      {/* Delhi Domicile Information Banner */}
      {hasJacDelhiColleges && (
        <div className="p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
          <Building className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong>Delhi Aspirants Note:</strong> NIT Delhi seats are allocated via <strong>JoSAA / CSAB</strong>, whereas DTU, NSUT, IIIT-D &amp; IGDTUW admissions run via <strong>JAC Delhi</strong> (85% Delhi Domicile Quota). Look for the counseling badge on each card.
          </div>
        </div>
      )}

      {/* Tier Category Tabs */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3 p-1.5 sm:p-2 bg-slate-100 rounded-2xl border border-slate-200">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth flex-nowrap w-full sm:w-auto py-0.5">
            <button
              onClick={() => setSelectedTier('ALL')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition-all ${
                selectedTier === 'ALL'
                  ? 'bg-white text-indigo-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Colleges ({tierCounts.ALL})
            </button>
            <button
              onClick={() => setSelectedTier('Safe')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition-all ${
                selectedTier === 'Safe'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-emerald-700'
              }`}
            >
              Safe ({tierCounts.Safe})
            </button>
            <button
              onClick={() => setSelectedTier('Likely')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition-all ${
                selectedTier === 'Likely'
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'text-slate-600 hover:text-amber-700'
              }`}
            >
              Target ({tierCounts.Likely})
            </button>
            <button
              onClick={() => setSelectedTier('Reach')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition-all ${
                selectedTier === 'Reach'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-purple-700'
              }`}
            >
              Dream ({tierCounts.Reach})
            </button>
            <button
              onClick={() => setSelectedTier('Long shot')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition-all ${
                selectedTier === 'Long shot'
                  ? 'bg-slate-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Low Chance ({tierCounts['Long shot']})
            </button>
          </div>

          {/* Desktop Sort selector */}
          <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-600 shrink-0">
            <ArrowUpDown className="h-3.5 w-3.5" />
            <span>Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="quality">Best Colleges First (NIRF)</option>
              <option value="package">Highest Average Salary</option>
              <option value="cushion">Safest Options First (Highest Buffer)</option>
              <option value="cutoff">Highest Cutoff First</option>
            </select>
          </div>
        </div>

        {/* Friendly explanation note for school students */}
        <div className="flex items-center gap-3 px-2 text-[11px] text-slate-500">
          <span>🟢 <strong>Safe</strong>: Very high chance</span>
          <span>•</span>
          <span>🟡 <strong>Target</strong>: Realistic goal</span>
          <span>•</span>
          <span>🟣 <strong>Dream</strong>: Ambitious / aim high</span>
        </div>
      </div>

      {/* Mobile Filters Trigger + Sort */}
      <div className="sm:hidden flex items-center justify-between gap-2">
        <button
          onClick={() => setIsMobileFilterOpen(true)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 shadow-xs"
        >
          <Filter className="h-3.5 w-3.5 text-indigo-600" />
          <span>Filters &amp; Search</span>
          {activeFiltersCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-indigo-600 text-white">
              {activeFiltersCount}
            </span>
          )}
        </button>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          className="py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 shadow-xs"
        >
          <option value="quality">Best (NIRF)</option>
          <option value="package">Highest Salary</option>
          <option value="cushion">Safest Buffer</option>
          <option value="cutoff">Cutoff</option>
        </select>
      </div>

      {/* Desktop Filter Controls Bar */}
      <div className="hidden sm:grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by college name, branch, or city..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* College Type Filter */}
        <div>
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value as any)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="ALL">All College Types</option>
            {availableTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        {/* Quota Filter */}
        <div>
          <select
            value={selectedQuota}
            onChange={(e) => setSelectedQuota(e.target.value as any)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="ALL">All Seat Types (Home &amp; All-India)</option>
            <option value="HS">Home State Seats Only</option>
            <option value="OS">Outside Home State Seats</option>
            <option value="AI">All-India Open Seats</option>
          </select>
        </div>
      </div>

      {/* Results Count Banner */}
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>
          Showing <strong>{displayedItems.length}</strong> of <strong>{filteredItems.length}</strong> eligible colleges
        </span>
        {activeFiltersCount > 0 && (
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedTier('ALL');
              setSelectedType('ALL');
              setSelectedQuota('ALL');
            }}
            className="text-indigo-600 hover:underline font-semibold"
          >
            Reset Filters
          </button>
        )}
      </div>

      {/* College Cards Grid Layout matching student-focused design */}
      {filteredItems.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 border border-slate-200 text-center space-y-3">
          <GraduationCap className="h-10 w-10 text-slate-300 mx-auto" />
          <h4 className="text-base font-bold text-slate-800">
            No matching colleges found
          </h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try adjusting your search criteria, switching between tiers (Safe, Target, Dream), or clearing active filters.
          </p>
        </div>
      ) : (
        <div>
          {/* 3-Column Responsive Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {displayedItems.map((item) => (
              <CollegeCard
                key={item.record.id}
                item={item}
                candidateRank={candidateRank}
                selectedCompareList={selectedCompareList}
                onToggleCompare={onToggleCompare}
                preferenceList={preferenceList}
                onTogglePreference={onTogglePreference}
              />
            ))}
          </div>

          {/* Show More Colleges Pagination Button */}
          {remainingCount > 0 ? (
            <div className="pt-6 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 6)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-600/20 active:scale-95 transition"
              >
                <span>Show all {filteredItems.length} colleges ({remainingCount} more)</span>
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>
          ) : filteredItems.length > 6 ? (
            <div className="pt-6 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount(6)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 transition"
              >
                <span>Show fewer (top 6)</span>
              </button>
            </div>
          ) : null}
        </div>
      )}

      {/* Mandatory Official Data Finality Disclaimer */}
      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
        ⚖️ <strong>Official Notice:</strong> Predictions are estimates calculated from historical 2023–2025 opening and closing trends. Official seat allotment conducted by <strong>JoSAA &amp; CSAB</strong>, <strong>JAC Delhi</strong>, <strong>MCC</strong>, and <strong>State Counseling Authorities</strong> is final.
      </div>

      {/* Mobile Filters Drawer Modal */}
      {isMobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:hidden bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full bg-white rounded-t-3xl p-5 space-y-4 max-h-[85vh] overflow-y-auto animate-in slide-in-from-bottom duration-200 text-left">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
                <h4 className="text-sm font-bold text-slate-900">Filter Colleges</h4>
              </div>
              <button
                onClick={() => setIsMobileFilterOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Search */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Search</label>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="College, branch, or city..."
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900"
              />
            </div>

            {/* Type */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">College Type</label>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value as any)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900"
              >
                <option value="ALL">All College Types</option>
                {availableTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {/* Quota */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Quota</label>
              <select
                value={selectedQuota}
                onChange={(e) => setSelectedQuota(e.target.value as any)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900"
              >
                <option value="ALL">All Seat Types (Home &amp; All-India)</option>
                <option value="HS">Home State Seats Only</option>
                <option value="OS">Outside Home State Seats</option>
                <option value="AI">All-India Open Seats</option>
              </select>
            </div>

            <button
              onClick={() => setIsMobileFilterOpen(false)}
              className="w-full py-3 rounded-xl bg-indigo-600 text-white font-bold text-xs"
            >
              Apply Filters ({filteredItems.length} Colleges)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
