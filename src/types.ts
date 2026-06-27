/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ShiftType = 'S' | 'S+' | 'Tr' | 'T' | 'N';
export type StatusType = 'OFF' | 'P' | 'CH';
export type CellValue = ShiftType | StatusType | '';

export interface Employee {
  id: string;
  name: string;
  // Schedule maps day of week (0 to 6 representing Monday to Sunday) to cell value
  schedule: { [dayIndex: number]: CellValue };
}

export interface DayRequirement {
  dayIndex: number; // 0 = Thứ 2, ..., 6 = Chủ Nhật
  dayLabel: string; // e.g. "Thứ 2", "Thứ 3", etc.
  requirements: { [key in ShiftType]: number };
}

export interface SchedulingLog {
  type: 'info' | 'warning' | 'success' | 'error';
  message: string;
  timestamp: string;
}

export interface RosterState {
  employees: Employee[];
  requirements: DayRequirement[];
  spreadsheetId: string;
  selectedDayIndex: number; // 0 to 6
}
