/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ShiftType } from '../types';
import { Users, Info } from 'lucide-react';

interface RequirementsPanelProps {
  dayLabel: string;
  requirements: { [key in ShiftType]: number };
  onRequirementChange: (shiftType: ShiftType, value: number) => void;
}

const SHIFT_METADATA: {
  [key in ShiftType]: { label: string; desc: string; colorClass: string; bgClass: string };
} = {
  S: {
    label: 'S (Sáng)',
    desc: 'Ca sáng sớm, không làm sau ca T/N hôm trước',
    colorClass: 'text-green-700 border-green-300',
    bgClass: 'bg-green-50 hover:bg-green-100',
  },
  'S+': {
    label: 'S+ (Sáng+)',
    desc: 'Ca sáng tăng cường, không làm sau ca T/N hôm trước',
    colorClass: 'text-indigo-700 border-indigo-300',
    bgClass: 'bg-indigo-50 hover:bg-indigo-100',
  },
  Tr: {
    label: 'Tr (Trưa/Trực)',
    desc: 'Ca trực trưa bận rộn',
    colorClass: 'text-orange-700 border-orange-300',
    bgClass: 'bg-orange-50 hover:bg-orange-100',
  },
  T: {
    label: 'T (Tối)',
    desc: 'Ca tối, ngày hôm sau không xếp ca S/S+',
    colorClass: 'text-blue-700 border-blue-300',
    bgClass: 'bg-blue-50 hover:bg-blue-100',
  },
  N: {
    label: 'N (Đêm)',
    desc: 'Ca đêm trực, tối đa 3 ca/tuần, ngày sau không xếp S/S+',
    colorClass: 'text-red-700 border-red-300',
    bgClass: 'bg-red-50 hover:bg-red-100',
  },
};

export default function RequirementsPanel({
  dayLabel,
  requirements,
  onRequirementChange,
}: RequirementsPanelProps) {
  return (
    <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 mb-6">
      <div className="flex items-center gap-2 mb-4">
        <div className="p-1.5 bg-slate-100 text-slate-800 rounded-lg border border-slate-200">
          <Users className="h-4.5 w-4.5" />
        </div>
        <div>
          <h2 className="text-sm font-bold text-slate-900 font-display">
            Nhu cầu ca kíp — {dayLabel}
          </h2>
          <p className="text-[11px] text-slate-400">
            Số lượng nhân sự tối thiểu cần bố trí cho từng ca làm việc trong ngày
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {(Object.keys(SHIFT_METADATA) as ShiftType[]).map(shift => {
          const meta = SHIFT_METADATA[shift];
          const val = requirements[shift] ?? 0;

          return (
            <div
              key={shift}
              className={`p-3 rounded-lg border border-slate-100 transition-all ${meta.bgClass} flex flex-col justify-between`}
            >
              <div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded border bg-white ${meta.colorClass}`}>
                  {meta.label}
                </span>
                <p className="text-[10px] text-slate-500 mt-2.5 leading-tight">
                  {meta.desc}
                </p>
              </div>

              <div className="flex items-center justify-between mt-4">
                <span className="text-[11px] font-medium text-slate-500">Cần có:</span>
                <div className="flex items-center space-x-1.5">
                  <button
                    onClick={() => onRequirementChange(shift, Math.max(0, val - 1))}
                    className="w-5.5 h-5.5 flex items-center justify-center rounded bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs select-none transition-colors cursor-pointer"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min="0"
                    value={val}
                    onChange={e => {
                      const num = parseInt(e.target.value);
                      onRequirementChange(shift, isNaN(num) ? 0 : Math.max(0, num));
                    }}
                    className="w-8 text-center font-bold text-xs bg-white border border-slate-200 rounded py-0.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <button
                    onClick={() => onRequirementChange(shift, val + 1)}
                    className="w-5.5 h-5.5 flex items-center justify-center rounded bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs select-none transition-colors cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-start gap-2 bg-slate-50 p-3 rounded-lg text-[10px] text-slate-500 leading-normal border border-slate-200/50">
        <Info className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
        <span>
          <strong>Ràng buộc logic:</strong> Nhân viên sau khi hoàn thành ca Đêm (N) hoặc ca Tối (T) sẽ tự động bị loại khỏi danh sách ca Sáng (S) hoặc Sáng+ (S+) của ngày hôm sau để đảm bảo sức khỏe và tuân thủ quy định nghỉ ngơi tối thiểu.
        </span>
      </div>
    </div>
  );
}
