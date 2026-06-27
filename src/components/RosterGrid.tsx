/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Employee, CellValue, ShiftType, StatusType } from '../types';
import { Sparkles, Edit2, AlertCircle } from 'lucide-react';

interface RosterGridProps {
  employees: Employee[];
  selectedDayIndex: number;
  onCellEdit: (employeeId: string, dayIndex: number, value: CellValue) => void;
  onAddEmployee?: (id: string, name: string) => void;
  onRemoveEmployee?: (id: string) => void;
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

const CELL_STYLING: { [key in CellValue]: { text: string; bg: string; border: string } } = {
  OFF: { text: 'text-slate-700 font-bold', bg: 'bg-slate-100', border: 'border-slate-300' },
  P: { text: 'text-amber-800 font-bold', bg: 'bg-amber-50', border: 'border-amber-200' },
  CH: { text: 'text-purple-700 font-bold', bg: 'bg-purple-50', border: 'border-purple-200' },
  S: { text: 'text-green-700 font-bold', bg: 'bg-green-50', border: 'border-green-200' },
  'S+': { text: 'text-indigo-700 font-bold', bg: 'bg-indigo-50', border: 'border-indigo-200' },
  Tr: { text: 'text-orange-700 font-bold', bg: 'bg-orange-50', border: 'border-orange-200' },
  T: { text: 'text-blue-700 font-bold', bg: 'bg-blue-50', border: 'border-blue-200' },
  N: { text: 'text-red-700 font-bold', bg: 'bg-red-50', border: 'border-red-200' },
  '': { text: 'text-slate-400', bg: 'bg-white', border: 'border-slate-200/50' },
};

const CELL_LABELS: { [key in CellValue]: string } = {
  OFF: 'OFF',
  P: 'P',
  CH: 'CH',
  S: 'S',
  'S+': 'S+',
  Tr: 'Tr',
  T: 'T',
  N: 'N',
  '': '-',
};

export default function RosterGrid({
  employees,
  selectedDayIndex,
  onCellEdit,
  onAddEmployee,
  onRemoveEmployee,
}: RosterGridProps) {
  // Local state for tracking which cell is being edited
  const [editingCell, setEditingCell] = useState<{ employeeId: string; dayIndex: number } | null>(null);
  const [newEmpId, setNewEmpId] = useState('');
  const [newEmpName, setNewEmpName] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [addError, setAddError] = useState('');

  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setEditingCell(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleCellClick = (employeeId: string, dayIndex: number) => {
    setEditingCell({ employeeId, dayIndex });
  };

  const handleSelectValue = (value: CellValue) => {
    if (editingCell) {
      onCellEdit(editingCell.employeeId, editingCell.dayIndex, value);
      setEditingCell(null);
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAddError('');

    if (!newEmpId || !newEmpName) {
      setAddError('Vui lòng điền đầy đủ Mã NV và Họ tên!');
      return;
    }

    if (!/^\d+$/.test(newEmpId)) {
      setAddError('Mã NV phải là một dãy số!');
      return;
    }

    if (employees.some(emp => emp.id === newEmpId)) {
      setAddError('Mã NV này đã tồn tại trong danh sách!');
      return;
    }

    if (onAddEmployee) {
      onAddEmployee(newEmpId, newEmpName);
      setNewEmpId('');
      setNewEmpName('');
      setShowAddForm(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden mb-6">
      {/* Title block */}
      <div className="p-5 bg-slate-50/75 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 font-display">
            <Sparkles className="h-4.5 w-4.5 text-blue-600" />
            Bảng phân ca làm việc tuần
          </h3>
          <p className="text-[11px] text-slate-400">
            Bấm chọn trực tiếp vào từng ô để thay đổi ca làm việc hoặc thiết lập trạng thái nghỉ phép
          </p>
        </div>

        {onAddEmployee && (
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="text-[11px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 px-3 py-2 rounded border border-slate-200 hover:bg-slate-200/80 transition-colors cursor-pointer"
          >
            {showAddForm ? 'Hủy bỏ' : '+ Thêm nhân viên'}
          </button>
        )}
      </div>

      {/* Add Employee Form */}
      {showAddForm && (
        <form onSubmit={handleAddSubmit} className="p-4 bg-indigo-50/50 border-b border-gray-200">
          <div className="flex flex-col sm:flex-row gap-3 items-end">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-gray-700 mb-1">Mã nhân viên (ID):</label>
              <input
                type="text"
                placeholder="Ví dụ: 8819"
                value={newEmpId}
                onChange={e => setNewEmpId(e.target.value)}
                className="w-full text-sm bg-white border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div className="flex-[2]">
              <label className="block text-xs font-semibold text-gray-700 mb-1">Họ và tên:</label>
              <input
                type="text"
                placeholder="Ví dụ: Nguyễn Văn A"
                value={newEmpName}
                onChange={e => setNewEmpName(e.target.value)}
                className="w-full text-sm bg-white border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
            >
              Lưu nhân viên
            </button>
          </div>
          {addError && (
            <div className="mt-2 text-xs text-red-600 flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              <span>{addError}</span>
            </div>
          )}
        </form>
      )}

      {/* Table grid wrapper */}
      <div className="overflow-x-auto relative">
        <table className="min-w-full divide-y divide-slate-200 text-sm text-left table-fixed">
          <thead className="bg-slate-50/70">
            <tr>
              <th scope="col" className="w-16 px-3 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-center">
                Mã NV
              </th>
              <th scope="col" className="w-48 px-3 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Họ và tên
              </th>
              {DAYS.map(day => (
                <th
                  key={day.index}
                  scope="col"
                  className={`px-2 py-3 text-[10px] font-bold uppercase tracking-wider text-center ${
                    selectedDayIndex === day.index ? 'bg-blue-50/60 text-blue-700' : 'text-slate-400'
                  }`}
                >
                  <div className="flex flex-col items-center justify-center">
                    <span>{day.label}</span>
                    {selectedDayIndex === day.index && (
                      <span className="text-[8px] bg-blue-100 text-blue-700 px-1 py-0.5 rounded mt-0.5 font-semibold scale-90 uppercase tracking-wider">
                        Đang chọn
                      </span>
                    )}
                  </div>
                </th>
              ))}
              {onRemoveEmployee && (
                <th scope="col" className="w-16 px-3 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-center">
                  Xóa
                </th>
              )}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-100">
            {employees.length === 0 ? (
              <tr>
                <td colSpan={10} className="px-6 py-12 text-center text-gray-400 font-medium">
                  Chưa có dữ liệu nhân viên. Vui lòng đồng bộ dữ liệu từ Google Sheets!
                </td>
              </tr>
            ) : (
              employees.map(emp => {
                return (
                  <tr key={emp.id} className="hover:bg-gray-50/50 transition-colors">
                    {/* Employee ID */}
                    <td className="px-3 py-2.5 font-mono text-xs text-gray-500 text-center select-all">
                      {emp.id}
                    </td>
                    {/* Employee Name */}
                    <td className="px-3 py-2.5 font-semibold text-gray-800 truncate">
                      {emp.name}
                    </td>
                    {/* Monday to Sunday Cells */}
                    {DAYS.map(day => {
                      const value = emp.schedule[day.index] || '';
                      const style = CELL_STYLING[value];
                      const isSelectedDay = selectedDayIndex === day.index;

                      return (
                        <td
                          key={day.index}
                          onClick={() => handleCellClick(emp.id, day.index)}
                          className={`px-1 py-1.5 text-center relative border-r border-slate-100 cursor-pointer group transition-all ${
                            isSelectedDay ? 'bg-blue-50/10' : ''
                          }`}
                        >
                          <div
                            className={`inline-flex items-center justify-center w-full min-h-[36px] max-w-[80px] rounded-lg border text-xs select-none transition-all duration-150 ${style.bg} ${style.border} ${style.text} hover:scale-102 active:scale-98`}
                          >
                            <span>{CELL_LABELS[value]}</span>
                            <Edit2 className="h-2 w-2 absolute bottom-2 right-2 opacity-0 group-hover:opacity-50 text-slate-400 transition-opacity" />
                          </div>

                          {/* Cell Value Change Dropdown */}
                          {editingCell?.employeeId === emp.id && editingCell?.dayIndex === day.index && (
                            <div
                              ref={dropdownRef}
                              className="absolute z-40 left-1/2 -translate-x-1/2 top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-xl p-2 grid grid-cols-3 gap-1 min-w-[150px]"
                            >
                              <div className="col-span-3 text-[10px] font-bold text-gray-400 mb-1 uppercase tracking-wider text-left pl-1">
                                Chọn ca/trạng thái:
                              </div>
                              {(Object.keys(CELL_STYLING) as CellValue[]).map(val => {
                                const optStyle = CELL_STYLING[val];
                                return (
                                  <button
                                    key={val}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleSelectValue(val);
                                    }}
                                    className={`py-1 text-center rounded text-xs font-bold border transition-all hover:scale-105 active:scale-95 cursor-pointer ${optStyle.bg} ${optStyle.border} ${optStyle.text}`}
                                  >
                                    {val === '' ? 'None' : val}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </td>
                      );
                    })}

                    {/* Remove button */}
                    {onRemoveEmployee && (
                      <td className="px-3 py-2.5 text-center">
                        <button
                          onClick={() => {
                            if (window.confirm(`Xác nhận xóa nhân viên [${emp.id} - ${emp.name}]?`)) {
                              onRemoveEmployee(emp.id);
                            }
                          }}
                          className="text-xs text-red-500 hover:text-red-700 font-semibold cursor-pointer"
                        >
                          Xóa
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
