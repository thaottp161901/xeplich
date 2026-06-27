/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Play, FileSpreadsheet, Save, Calendar, ShieldAlert } from 'lucide-react';

interface ToolbarProps {
  selectedDayIndex: number;
  onDayChange: (index: number) => void;
  onAutoSchedule: () => void;
  onExportExcel: () => void;
  onSaveToSheets: () => void;
  scheduling: boolean;
  saving: boolean;
  hasData: boolean;
  hasToken: boolean;
}

const DAYS = [
  { index: 0, label: 'Thứ 2' },
  { index: 1, label: 'Thứ 3' },
  { index: 2, label: 'Thứ 4' },
  { index: 3, label: 'Thứ 5' },
  { index: 4, label: 'Thứ 6' },
  { index: 5, label: 'Thứ 7' },
  { index: 6, label: 'Chủ Nhật' },
];

export default function Toolbar({
  selectedDayIndex,
  onDayChange,
  onAutoSchedule,
  onExportExcel,
  onSaveToSheets,
  scheduling,
  saving,
  hasData,
  hasToken,
}: ToolbarProps) {
  return (
    <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 mb-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        {/* Day Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
            <Calendar className="h-4 w-4 text-blue-600" />
            <span>Ngày cần xếp lịch:</span>
          </label>
          <div className="flex flex-wrap bg-slate-100 p-1 rounded-lg border border-slate-200/75">
            {DAYS.map(day => (
              <button
                key={day.index}
                onClick={() => onDayChange(day.index)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-all cursor-pointer ${
                  selectedDayIndex === day.index
                    ? 'bg-white text-slate-900 shadow-sm border border-slate-200/50 font-semibold'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {day.label}
              </button>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Export Excel Button */}
          <button
            id="toolbar-export-btn"
            onClick={onExportExcel}
            disabled={!hasData}
            className="flex items-center gap-2 bg-white hover:bg-slate-50 disabled:bg-slate-50 disabled:text-slate-400 text-slate-700 border border-slate-200 px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer shadow-sm"
          >
            <FileSpreadsheet className="h-4 w-4 text-slate-500" />
            <span>Xuất Excel</span>
          </button>

          {/* Save back to Sheets Button */}
          <button
            id="toolbar-save-btn"
            onClick={onSaveToSheets}
            disabled={saving || !hasData || !hasToken}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 disabled:bg-slate-200 disabled:text-slate-400 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer shadow-sm"
          >
            <Save className="h-4 w-4 text-slate-300" />
            <span>{saving ? 'Đang lưu...' : 'Lưu lên Google Sheets'}</span>
          </button>

          {/* Schedule Button */}
          <button
            id="toolbar-schedule-btn"
            onClick={onAutoSchedule}
            disabled={scheduling || !hasData}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-300 text-white px-4 py-2 rounded-lg text-sm font-medium shadow-sm transition-all cursor-pointer"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>{scheduling ? 'Đang xếp lịch...' : 'Tự động xếp ca'}</span>
          </button>
        </div>
      </div>
      
      {!hasToken && (
        <div className="mt-4 flex items-start gap-2.5 bg-amber-50/70 text-amber-900 p-3.5 rounded-lg border border-amber-100 text-xs leading-normal">
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <span className="font-semibold">Đăng nhập tài khoản Google</span> để kích hoạt toàn bộ tính năng đồng bộ và lưu kết quả xếp ca trực tiếp vào Google Sheets.
          </div>
        </div>
      )}
    </div>
  );
}
