/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Employee, ShiftType } from '../types';
import { BarChart3, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface AnalyticsPanelProps {
  employees: Employee[];
}

export default function AnalyticsPanel({ employees }: AnalyticsPanelProps) {
  if (employees.length === 0) return null;

  // Let's compute statistics for each employee
  const stats = employees.map(emp => {
    const vals = Object.values(emp.schedule);
    
    // Total working shifts: S, S+, Tr, T, N
    const totalShifts = vals.filter(v => ['S', 'S+', 'Tr', 'T', 'N'].includes(v)).length;
    
    // Total N shifts
    const totalN = vals.filter(v => v === 'N').length;
    
    // Total OFF days
    const totalOFF = vals.filter(v => v === 'OFF').length;

    // Total Leave/P days
    const totalP = vals.filter(v => v === 'P').length;

    // Total CH days
    const totalCH = vals.filter(v => v === 'CH').length;

    // Check Rule 4: Max 3 N shifts
    const isNLimitViolated = totalN > 3;

    return {
      emp,
      totalShifts,
      totalN,
      totalOFF,
      totalP,
      totalCH,
      isNLimitViolated,
    };
  });

  // Calculate overall metrics
  const avgShifts = (stats.reduce((acc, s) => acc + s.totalShifts, 0) / stats.length).toFixed(1);
  const maxShifts = Math.max(...stats.map(s => s.totalShifts));
  const minShifts = Math.min(...stats.map(s => s.totalShifts));
  const totalViolationsCount = stats.filter(s => s.isNLimitViolated).length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
      {/* Overview Cards */}
      <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex flex-col justify-between">
        <div className="flex items-center gap-2 mb-3">
          <div className="p-1.5 bg-slate-100 text-slate-800 rounded-lg border border-slate-200">
            <BarChart3 className="h-4 w-4 text-blue-600" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 font-display">Phân tích công bằng</h3>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center my-3">
          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
            <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider">Trung bình</span>
            <span className="text-xl font-bold text-slate-800">{avgShifts}</span>
            <span className="block text-[9px] text-slate-400">ca / tuần</span>
          </div>
          <div className="bg-green-50/70 p-2.5 rounded-lg border border-green-100">
            <span className="block text-[10px] text-green-700 font-bold uppercase tracking-wider">Thấp nhất</span>
            <span className="text-xl font-bold text-green-800">{minShifts}</span>
            <span className="block text-[9px] text-green-600/70">ca / tuần</span>
          </div>
          <div className="bg-orange-50/70 p-2.5 rounded-lg border border-orange-100">
            <span className="block text-[10px] text-orange-700 font-bold uppercase tracking-wider">Cao nhất</span>
            <span className="text-xl font-bold text-orange-800">{maxShifts}</span>
            <span className="block text-[9px] text-orange-600/70">ca / tuần</span>
          </div>
        </div>

        <div className="text-xs text-slate-500 leading-normal mt-2">
          {maxShifts - minShifts <= 2 ? (
            <div className="flex items-center gap-1.5 text-green-700 font-medium bg-green-50/50 p-2 rounded-lg border border-green-100/50">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600" />
              <span>Phân bổ tốt! Chênh lệch ca giữa các nhân viên rất thấp (≤ 2 ca).</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-amber-700 font-medium bg-amber-50/50 p-2 rounded-lg border border-amber-100/50">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>Chênh lệch ca hơi cao ({maxShifts - minShifts} ca). Cân nhắc điều phối lại để công bằng hơn.</span>
            </div>
          )}
        </div>
      </div>

      {/* Violations and warnings panel */}
      <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 lg:col-span-2">
        <div className="flex items-center gap-2 mb-4">
          <div className={`p-1.5 rounded-lg border ${totalViolationsCount > 0 ? 'bg-red-50 border-red-200 text-red-600' : 'bg-slate-100 border-slate-200 text-slate-800'}`}>
            <AlertTriangle className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 font-display">Kiểm tra giới hạn ca Đêm (Quy tắc N ≤ 3)</h3>
        </div>

        <div className="max-h-[140px] overflow-y-auto pr-2 divide-y divide-slate-100 scrollbar-thin">
          {stats.map(s => {
            return (
              <div key={s.emp.id} className="py-2.5 flex items-center justify-between text-xs hover:bg-slate-50/50 px-1 rounded transition-colors">
                <div className="flex items-center space-x-2.5">
                  <span className="font-mono text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded text-[10px]">{s.emp.id}</span>
                  <span className="font-semibold text-slate-800">{s.emp.name}</span>
                </div>

                <div className="flex items-center space-x-4">
                  <div className="text-slate-500 text-[11px]">
                    Tổng: <span className="font-bold text-slate-800">{s.totalShifts} ca</span>
                  </div>
                  
                  <div className="flex items-center space-x-1.5 text-[11px]">
                    <span className="text-slate-400">Ca Đêm:</span>
                    <span
                      className={`px-2 py-0.5 rounded font-bold border text-[11px] ${
                        s.isNLimitViolated
                          ? 'bg-red-50 text-red-700 border-red-200 animate-pulse'
                          : s.totalN === 3
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {s.totalN} / 3
                    </span>
                  </div>

                  {s.isNLimitViolated && (
                    <span className="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded border border-red-200 font-bold uppercase tracking-wider flex items-center gap-0.5">
                      <AlertTriangle className="h-3 w-3" /> Vượt định mức
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
