'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ListOrdered,
  ArrowRight,
  Menu,
  X,
} from 'lucide-react';

interface HeaderProps {
  preferenceCount?: number;
  onOpenPreferences?: () => void;
}

export function Header({ preferenceCount = 0, onOpenPreferences }: HeaderProps) {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/jee-main-college-predictor', label: 'JEE Main' },
    { href: '/jee-advanced-college-predictor', label: 'JEE Adv' },
    { href: '/neet-college-predictor', label: 'NEET UG' },
    { href: '/cuet-college-predictor', label: 'CUET UG' },
    { href: '/clat-college-predictor', label: 'CLAT UG' },
  ];

  const scrollToCalculator = () => {
    setIsMobileMenuOpen(false);
    const el = document.getElementById('predictor-engine');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="h-9 w-9 rounded-xl bg-slate-950 text-white flex items-center justify-center font-black text-sm shadow-sm group-hover:scale-105 transition-transform">
              RP
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-base tracking-tight text-slate-950">
                  RankPredictor
                </span>
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  2027
                </span>
              </div>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 lg:gap-1.5">
            {navLinks.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-600 font-bold border border-indigo-200/60'
                      : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2">
            {/* Preference List Trigger with Red Dot / Count Badge */}
            <button
              onClick={onOpenPreferences}
              className="relative inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-bold bg-slate-50 border border-slate-200 text-slate-700 hover:text-slate-900 hover:border-slate-300 hover:bg-slate-100 transition shadow-2xs"
              title="View Counselling Preference List"
            >
              <ListOrdered className="h-4 w-4 text-indigo-600" />
              <span className="hidden sm:inline">Preferences</span>
              {preferenceCount > 0 && (
                <span className="inline-flex items-center justify-center px-1.5 min-w-[20px] h-[20px] rounded-full text-[11px] font-black bg-rose-600 text-white shadow-xs">
                  {preferenceCount}
                </span>
              )}
            </button>

            {/* Shortened Predict button */}
            <button
              onClick={scrollToCalculator}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20 active:scale-95 transition"
            >
              <span>Predict</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            {/* Mobile Hamburger Toggle */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition relative"
              aria-label="Toggle mobile menu"
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              {preferenceCount > 0 && !isMobileMenuOpen && (
                <span className="absolute top-1 right-1 h-2.5 w-2.5 rounded-full bg-rose-600 ring-2 ring-white" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-5 space-y-2 shadow-lg animate-in slide-in-from-top duration-200">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-3">
            Select Entrance Exam
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {navLinks.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-600 border border-indigo-200'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          {/* Mobile Preferences Trigger */}
          <button
            onClick={() => {
              setIsMobileMenuOpen(false);
              onOpenPreferences?.();
            }}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition border border-slate-200 mt-2"
          >
            <div className="flex items-center gap-2">
              <ListOrdered className="h-4 w-4 text-indigo-600" />
              <span>Counselling Preference List</span>
            </div>
            {preferenceCount > 0 ? (
              <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[11px] font-black bg-rose-600 text-white">
                {preferenceCount}
              </span>
            ) : (
              <span className="text-slate-400 font-normal">0 saved</span>
            )}
          </button>
        </div>
      )}
    </header>
  );
}
