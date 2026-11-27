'use client';

import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Header } from './Header';
import { Footer } from './Footer';
import { PreferenceListDrawer } from './PreferenceListDrawer';
import { PreferenceItem } from '@/lib/predictor/types';

export function LayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLeedsRoute = pathname === '/leeds' || pathname?.startsWith('/leeds');

  const [preferenceItems, setPreferenceItems] = useState<PreferenceItem[]>([]);
  const [isPreferenceModalOpen, setIsPreferenceModalOpen] = useState(false);

  useEffect(() => {
    const loadPrefs = () => {
      try {
        const stored = localStorage.getItem('counseling_preferences_v1');
        if (stored) {
          setPreferenceItems(JSON.parse(stored));
        } else {
          setPreferenceItems([]);
        }
      } catch (err) {
        console.error(err);
      }
    };

    loadPrefs();

    const handleCustomEvent = (e: Event) => {
      const custom = e as CustomEvent<PreferenceItem[]>;
      if (custom.detail && Array.isArray(custom.detail)) {
        setPreferenceItems(custom.detail);
      } else {
        loadPrefs();
      }
    };

    window.addEventListener('storage', loadPrefs);
    window.addEventListener('counseling_preferences_updated', handleCustomEvent);

    return () => {
      window.removeEventListener('storage', loadPrefs);
      window.removeEventListener('counseling_preferences_updated', handleCustomEvent);
    };
  }, []);

  const savePreferences = (items: PreferenceItem[]) => {
    setPreferenceItems(items);
    try {
      localStorage.setItem('counseling_preferences_v1', JSON.stringify(items));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('counseling_preferences_updated', { detail: items })
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Dedicated, isolated layout for Admin /leeds route (No student UI, purely standalone)
  if (isLeedsRoute) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <main className="flex-1 w-full">
          {children}
        </main>
      </div>
    );
  }

  // Student public site layout (Purely student focused, 0 admin elements)
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 transition-colors">
      <Header
        preferenceCount={preferenceItems.length}
        onOpenPreferences={() => setIsPreferenceModalOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {children}
      </main>

      <Footer />

      <PreferenceListDrawer
        isOpen={isPreferenceModalOpen}
        onClose={() => setIsPreferenceModalOpen(false)}
        items={preferenceItems}
        onReorder={savePreferences}
        onRemove={(id) => savePreferences(preferenceItems.filter((p) => p.id !== id))}
        onClear={() => savePreferences([])}
      />
    </div>
  );
}


