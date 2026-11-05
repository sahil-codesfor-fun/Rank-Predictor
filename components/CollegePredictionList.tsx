'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  CollegePredictionItem,
  ChanceLabel,
  CollegeType,
  Quota,
} from '@/lib/predictor/types';
import { CollegeCard, CollegeGroupData } from './CollegeCard';
import {
  Search,
  Filter,
  SlidersHorizontal,
  Building,
  GraduationCap,
  Sparkles,
  ArrowUpDown,
  X,
  ChevronDown,
  ShieldAlert,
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

  // Show top 3 colleges initially per tier, expandable
  const [visibleCount, setVisibleCount] = useState(3);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  // Reset pagination when tier or search query changes
  useEffect(() => {
    setVisibleCount(3);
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

  // Group by College, with branches inside so the page doesn't show 18 separate cards
  const collegeGroups = useMemo(() => {
    const map = new Map<string, CollegeGroupData>();

    for (const item of filteredItems) {
      const key = item.record.institute;
      if (!map.has(key)) {
        map.set(key, {
          institute: item.record.institute,
          nirfRank: item.record.nirfRank,
          city: item.record.city,
          state: item.record.state,
          type: item.record.type,
          tuitionFee: item.record.tuitionFee,
          avgPackage: item.record.avgPackage,
          counselingAuthority: item.record.counselingAuthority,
          items: [],
          primaryChanceLabel: item.chanceLabel,
        });
      }
      map.get(key)!.items.push(item);
    }

    return Array.from(map.values());
  }, [filteredItems]);

  const displayedGroups = collegeGroups.slice(0, visibleCount);
  const remainingGroupsCount = collegeGroups.length - displayedGroups.length;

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

      {/* Tier Category Tabs - Single horizontally scrollable row that never wraps */}
      <div className="flex items-center justify-between gap-3 p-1.5 sm:p-2 bg-slate-100 rounded-2xl border border-slate-200">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth flex-nowrap w-full sm:w-auto py-0.5">
          <button
            onClick={() => setSelectedTier('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition-all ${
              selectedTier === 'ALL'
                ? 'bg-white text-indigo-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Eligible ({tierCounts.ALL})
          </button>
          <button
            onClick={() => setSelectedTier('Reach')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition-all ${
              selectedTier === 'Reach'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-purple-700'
            }`}
          >
            Reach / Dream ({tierCounts.Reach})
          </button>
          <button
            onClick={() => setSelectedTier('Likely')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition-all ${
              selectedTier === 'Likely'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'text-slate-600 hover:text-amber-700'
            }`}
          >
            Likely / Target ({tierCounts.Likely})
          </button>
          <button
            onClick={() => setSelectedTier('Safe')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition-all ${
              selectedTier === 'Safe'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-emerald-700'
            }`}
          >
            Safe ({tierCounts.Safe})
          </button>
          <button
            onClick={() => setSelectedTier('Long shot')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition-all ${
              selectedTier === 'Long shot'
                ? 'bg-slate-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Long shot ({tierCounts['Long shot']})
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
            <option value="quality">College Quality (Aspirational &amp; NIRF)</option>
            <option value="nirf">NIRF Ranking (Top First)</option>
            <option value="package">Average Package (High to Low)</option>
            <option value="cutoff">Closing Rank (Most Competitive First)</option>
            <option value="cushion">Safe First (Largest Rank Cushion)</option>
          </select>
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
            <span className="h-5 w-5 rounded-full bg-indigo-600 text-white text-[10px] font-black inline-flex items-center justify-center">
              {activeFiltersCount}
            </span>
          )}
        </button>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          className="flex-1 py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs font-bold focus:outline-none"
        >
          <option value="quality">Quality Sort</option>
          <option value="nirf">NIRF Top First</option>
          <option value="package">Highest Avg CTC</option>
          <option value="cushion">Safe First</option>
        </select>
      </div>

      {/* Desktop Filter and Search Bar */}
      <div className="hidden sm:grid sm:grid-cols-12 gap-3">
        {/* Search Input */}
        <div className="sm:col-span-6 relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by college name, branch, or city..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* College Type Dropdown */}
        <div className="sm:col-span-3">
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value as any)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="ALL">All College Types</option>
            {availableTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        {/* Quota Dropdown */}
        <div className="sm:col-span-3">
          <select
            value={selectedQuota}
            onChange={(e) => setSelectedQuota(e.target.value as any)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="ALL">All Quotas (HS / OS / AI)</option>
            <option value="HS">Home State Quota (HS)</option>
            <option value="OS">Other State Quota (OS)</option>
            <option value="AI">All India Quota (AI)</option>
          </select>
        </div>
      </div>

      {/* Results Count Banner */}
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>
          Showing <strong>{displayedGroups.length}</strong> of <strong>{collegeGroups.length}</strong> eligible colleges ({filteredItems.length} branch options)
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

      {/* College Cards List - Light cards grouped by college */}
      {collegeGroups.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 border border-slate-200 text-center space-y-3">
          <GraduationCap className="h-10 w-10 text-slate-300 mx-auto" />
          <h4 className="text-base font-bold text-slate-800">
            No matching colleges found
          </h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try adjusting your search criteria, switching between tiers (Reach, Likely, Safe), or clearing active filters.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {displayedGroups.map((group) => (
            <CollegeCard
              key={group.institute}
              group={group}
              candidateRank={candidateRank}
              selectedCompareList={selectedCompareList}
              onToggleCompare={onToggleCompare}
              preferenceList={preferenceList}
              onTogglePreference={onTogglePreference}
            />
          ))}

          {/* Show More Colleges Pagination Button */}
          {remainingGroupsCount > 0 ? (
            <div className="pt-4 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 5)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-600/20 active:scale-95 transition"
              >
                <span>Show all {collegeGroups.length} colleges ({remainingGroupsCount} more)</span>
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>
          ) : collegeGroups.length > 3 ? (
            <div className="pt-4 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount(3)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 transition"
              >
                <span>Show fewer colleges (top 3)</span>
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
                {availableTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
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
                <option value="ALL">All Quotas (HS / OS / AI)</option>
                <option value="HS">Home State Quota (HS)</option>
                <option value="OS">Other State Quota (OS)</option>
                <option value="AI">All India Quota (AI)</option>
              </select>
            </div>

            <div className="pt-2">
              <button
                onClick={() => setIsMobileFilterOpen(false)}
                className="w-full py-3 rounded-xl bg-indigo-600 text-white font-bold text-xs"
              >
                Apply Filters ({filteredItems.length} matches)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
