'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Lock,
  User,
  KeyRound,
  ShieldCheck,
  ShieldAlert,
  Eye,
  EyeOff,
  Users,
  Phone,
  Mail,
  School,
  MapPin,
  Calendar,
  Download,
  RefreshCw,
  Search,
  LogOut,
  ArrowLeft,
  Filter,
} from 'lucide-react';
import type { StudentLead } from '@/lib/predictor/types';
import { toast } from 'sonner';

export default function LeedsAdminPage() {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Login form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Leads table state
  const [students, setStudents] = useState<StudentLead[]>([]);
  const [isLoadingLeads, setIsLoadingLeads] = useState(false);
  const [search, setSearch] = useState('');
  const [examFilter, setExamFilter] = useState('ALL');

  // Verify existing admin session on mount
  useEffect(() => {
    checkSession();
  }, []);

  const checkSession = async () => {
    setIsCheckingAuth(true);
    try {
      const res = await fetch('/api/admin/verify', { cache: 'no-store' });
      const data = await res.json();
      if (data.authenticated) {
        setIsAuthenticated(true);
        fetchLeads();
      } else {
        setIsAuthenticated(false);
      }
    } catch {
      setIsAuthenticated(false);
    } finally {
      setIsCheckingAuth(false);
    }
  };

  const fetchLeads = async () => {
    setIsLoadingLeads(true);
    try {
      const res = await fetch('/api/students', { cache: 'no-store' });
      if (res.status === 401) {
        setIsAuthenticated(false);
        toast.error('Session expired. Please log in again.');
        return;
      }
      const data = await res.json();
      if (data.students) {
        setStudents(data.students);
      }
    } catch {
      toast.error('Failed to load registered student leads.');
    } finally {
      setIsLoadingLeads(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setIsLoggingIn(true);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed. Access denied.');
        return;
      }

      toast.success('Admin login successful!');
      setIsAuthenticated(true);
      fetchLeads();
    } catch (err: any) {
      setAuthError('Connection error. Please try again.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
    } catch {
      // Ignore
    }
    setIsAuthenticated(false);
    setStudents([]);
    setPassword('');
    setAuthError('');
    toast.info('Admin session logged out.');
    window.location.href = '/';
  };

  const filteredStudents = students.filter((s) => {
    const q = search.toLowerCase();
    const matchesSearch =
      s.fullName.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.phone.includes(q) ||
      s.city.toLowerCase().includes(q) ||
      s.schoolOrCoaching.toLowerCase().includes(q);

    const matchesExam = examFilter === 'ALL' || s.exam.toLowerCase() === examFilter.toLowerCase();

    return matchesSearch && matchesExam;
  });

  const handleExportCSV = () => {
    if (students.length === 0) {
      toast.error('No student leads available to export.');
      return;
    }

    const headers = [
      'Lead ID',
      'Student Name',
      'Mobile/WhatsApp',
      'Email Address',
      'Academic Status',
      'Target Year',
      'City',
      'State',
      'School or Coaching',
      'Exam',
      'Score/Rank Entered',
      'Category',
      'Predicted Rank',
      'Registration Timestamp',
    ];

    const rows = students.map((s) => [
      `"${s.id}"`,
      `"${s.fullName}"`,
      `"${s.phone}"`,
      `"${s.email}"`,
      `"${s.academicStatus}"`,
      `"${s.targetYear}"`,
      `"${s.city}"`,
      `"${s.state}"`,
      `"${s.schoolOrCoaching}"`,
      `"${s.exam}"`,
      `"${s.scoreOrRank}"`,
      `"${s.category}"`,
      `"${s.predictedRank || 'N/A'}"`,
      `"${s.createdAt}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `student_leads_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${students.length} student records to CSV.`);
  };

  // Loading initial session check
  if (isCheckingAuth) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 rounded-full border-3 border-indigo-600 border-t-transparent animate-spin" />
          <span className="text-xs font-bold text-slate-500">Verifying secure admin session...</span>
        </div>
      </div>
    );
  }

  // 1. Unauthenticated Login Gate (Zero Loophole)
  if (!isAuthenticated) {
    return (
      <div className="min-h-[85vh] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl p-8 border border-slate-200/90 shadow-2xl text-left space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="h-12 w-12 rounded-2xl bg-slate-950 text-white flex items-center justify-center shadow-md">
              <Lock className="h-6 w-6 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 tracking-tight">
                Restricted Admin Console
              </h2>
              <p className="text-xs text-slate-500">
                Authorized Personnel Only • IP Monitored
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Admin Username
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setAuthError('');
                  }}
                  placeholder="Enter admin username"
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Admin Password
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setAuthError('');
                  }}
                  placeholder="Enter admin password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
                <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3 px-4 rounded-xl font-bold text-xs text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 transition shadow-lg shadow-indigo-600/20 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isLoggingIn ? (
                <>
                  <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <span>Log In to Admin Console</span>
              )}
            </button>
          </form>

          <div className="pt-2 flex items-center justify-between text-[11px] text-slate-400">
            <span className="flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>HMAC-SHA256 Encrypted Session</span>
            </span>
            <Link href="/" className="hover:text-slate-700 underline">
              Return to Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 2. Authenticated Admin Dashboard View
  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 text-left py-4 px-2 sm:px-4">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
              Authenticated Admin
            </span>
            <span className="text-slate-300">•</span>
            <span className="text-xs text-slate-500 font-semibold">Route: /leeds</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 flex items-center gap-2.5">
            <Users className="h-7 w-7 text-indigo-600" />
            <span>Student Registration Leads</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            All details captured from students before unlocking their predicted rank and colleges.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={fetchLeads}
            disabled={isLoadingLeads}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition shadow-xs"
            title="Refresh database"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoadingLeads ? 'animate-spin text-indigo-600' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV ({students.length})</span>
          </button>

          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 border border-slate-200 transition"
            title="Securely log out of admin"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Log Out</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
          {/* Search Box */}
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, phone, email, city..."
              className="w-full pl-10 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Exam Filter */}
          <select
            value={examFilter}
            onChange={(e) => setExamFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="ALL">All Exams</option>
            <option value="jee-main">JEE Main</option>
            <option value="jee-advanced">JEE Advanced</option>
            <option value="neet-ug">NEET UG</option>
            <option value="cuet-ug">CUET UG</option>
            <option value="clat-ug">CLAT UG</option>
          </select>
        </div>

        <div className="text-xs font-bold text-slate-500">
          Showing: <strong className="text-indigo-600">{filteredStudents.length}</strong> of{' '}
          <strong className="text-slate-800">{students.length}</strong> total leads
        </div>
      </div>

      {/* Leads Table Container */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto max-h-[68vh]">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10 text-slate-600 font-bold">
              <tr>
                <th className="p-3 whitespace-nowrap">Student Name</th>
                <th className="p-3 whitespace-nowrap">Mobile / WhatsApp</th>
                <th className="p-3 whitespace-nowrap">Email Address</th>
                <th className="p-3 whitespace-nowrap">City &amp; State</th>
                <th className="p-3 whitespace-nowrap">School / Coaching</th>
                <th className="p-3 whitespace-nowrap">Status</th>
                <th className="p-3 whitespace-nowrap">Exam &amp; Score</th>
                <th className="p-3 whitespace-nowrap">Predicted Rank</th>
                <th className="p-3 whitespace-nowrap">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length > 0 ? (
                filteredStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70 transition">
                    <td className="p-3 font-bold text-slate-900 whitespace-nowrap">
                      {s.fullName}
                    </td>
                    <td className="p-3 font-mono font-semibold text-slate-800 whitespace-nowrap">
                      <a
                        href={`https://wa.me/91${s.phone}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 hover:text-emerald-600 transition"
                        title="Chat on WhatsApp"
                      >
                        <Phone className="h-3 w-3 text-emerald-600" />
                        +91 {s.phone}
                      </a>
                    </td>
                    <td className="p-3 text-slate-600 whitespace-nowrap">
                      <a href={`mailto:${s.email}`} className="hover:underline">
                        {s.email}
                      </a>
                    </td>
                    <td className="p-3 text-slate-600 whitespace-nowrap">
                      {s.city}, {s.state}
                    </td>
                    <td className="p-3 text-slate-700 font-medium">
                      {s.schoolOrCoaching}
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-bold text-slate-700">
                        {s.academicStatus}
                      </span>
                    </td>
                    <td className="p-3 font-semibold text-indigo-700 whitespace-nowrap">
                      <span className="uppercase text-[10px] block text-slate-400">{s.exam}</span>
                      {s.scoreOrRank} ({s.mode})
                    </td>
                    <td className="p-3 font-black text-slate-900 whitespace-nowrap">
                      {s.predictedRank ? `#${s.predictedRank.toLocaleString('en-IN')}` : '-'}
                    </td>
                    <td className="p-3 text-[10px] text-slate-400 whitespace-nowrap">
                      {new Date(s.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9} className="p-10 text-center text-slate-400 text-xs">
                    {isLoadingLeads
                      ? 'Fetching student records from database...'
                      : 'No student registration leads found.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
