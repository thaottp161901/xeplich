/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Employee, ShiftType, CellValue, SchedulingLog } from '../types';

/**
 * Run the automated scheduling algorithm for a selected day
 */
export function runAutoScheduler(
  employees: Employee[],
  requiredShifts: { [key in ShiftType]: number },
  selectedDayIndex: number
): {
  updatedEmployees: Employee[];
  logs: SchedulingLog[];
  success: boolean;
} {
  const logs: SchedulingLog[] = [];
  const log = (type: 'info' | 'warning' | 'success' | 'error', message: string) => {
    logs.push({
      type,
      message,
      timestamp: new Date().toLocaleTimeString('vi-VN'),
    });
  };

  log('info', `Bắt đầu xếp lịch tự động cho ngày ${getDayLabel(selectedDayIndex)}...`);

  // Clone employees to prevent mutation of props
  const updatedEmployees: Employee[] = JSON.parse(JSON.stringify(employees));

  // Determine previous day index
  const prevDayIndex = (selectedDayIndex - 1 + 7) % 7;
  log('info', `Lịch ngày trước đó: ${getDayLabel(prevDayIndex)}`);

  // Step 1: Identify and categorize employees
  const availableEmployees = updatedEmployees.filter(emp => {
    const status = emp.schedule[selectedDayIndex];
    const isExcluded = status === 'OFF' || status === 'P' || status === 'CH';
    if (isExcluded) {
      log('info', `Nhân viên ${emp.id} - ${emp.name} được bỏ qua do có trạng thái ${status}`);
    }
    return !isExcluded;
  });

  log('info', `Tổng số nhân viên đủ điều kiện xếp ca ngày hôm nay: ${availableEmployees.length}/${updatedEmployees.length}`);

  // Clear existing shifts (S, S+, Tr, T, N) for available employees on selected day
  availableEmployees.forEach(emp => {
    emp.schedule[selectedDayIndex] = '';
  });

  // Track who has been assigned a shift on the selected day
  const assignedEmployeeIds = new Set<string>();

  // Shift assignment order (Constraint Satisfaction: N is most constrained, assign first, then T, Tr, S+, S)
  const shiftTypesOrder: ShiftType[] = ['N', 'T', 'Tr', 'S+', 'S'];

  let allShiftsScheduledSuccessfully = true;

  for (const shiftType of shiftTypesOrder) {
    const needed = requiredShifts[shiftType] || 0;
    if (needed === 0) continue;

    log('info', `Cần xếp ${needed} người cho ca ${shiftType}`);

    // Filter available employees who are eligible for this specific shift type
    const eligiblePool = availableEmployees.filter(emp => {
      // 1. Must not have been assigned another shift today
      if (assignedEmployeeIds.has(emp.id)) return false;

      // 2. Rule 3: If previous day was T or N, cannot do S or S+
      if (shiftType === 'S' || shiftType === 'S+') {
        const prevShift = emp.schedule[prevDayIndex];
        if (prevShift === 'T' || prevShift === 'N') {
          return false; // Violates Rule 3
        }
      }

      // 3. Rule 4: Max 3 N shifts in the week
      if (shiftType === 'N') {
        const nShiftsCount = Object.values(emp.schedule).filter(val => val === 'N').length;
        if (nShiftsCount >= 3) {
          return false; // Violates Rule 4
        }
      }

      return true;
    });

    // Score and sort eligible pool for fair distribution (Rule 6)
    // Heuristic:
    // - Prioritize employees with FEWER total shifts assigned in the other 6 days of the week.
    // - If tied, prioritize employees with FEWER N shifts in the other 6 days.
    const scoredPool = eligiblePool.map(emp => {
      const otherDaysShifts = Object.entries(emp.schedule)
        .filter(([dayStr]) => parseInt(dayStr) !== selectedDayIndex)
        .map(([, val]) => val);
      
      const totalOtherShiftsCount = otherDaysShifts.filter(val => 
        ['S', 'S+', 'Tr', 'T', 'N'].includes(val as string)
      ).length;

      const totalOtherNCount = otherDaysShifts.filter(val => val === 'N').length;

      return {
        emp,
        totalOtherShiftsCount,
        totalOtherNCount,
      };
    });

    // Sort by totalOtherShiftsCount (ascending) then totalOtherNCount (ascending)
    scoredPool.sort((a, b) => {
      if (a.totalOtherShiftsCount !== b.totalOtherShiftsCount) {
        return a.totalOtherShiftsCount - b.totalOtherShiftsCount;
      }
      return a.totalOtherNCount - b.totalOtherNCount;
    });

    // Assign shift to the top candidates
    const toAssignCount = Math.min(needed, scoredPool.length);
    for (let i = 0; i < toAssignCount; i++) {
      const candidate = scoredPool[i].emp;
      candidate.schedule[selectedDayIndex] = shiftType;
      assignedEmployeeIds.add(candidate.id);
    }

    if (toAssignCount < needed) {
      const missing = needed - toAssignCount;
      allShiftsScheduledSuccessfully = false;
      log('warning', `Thiếu nhân sự cho ca [${shiftType}]: Cần ${needed}, chỉ xếp được ${toAssignCount} (thiếu ${missing} người). Nguyên nhân: Các nhân viên khác bận OFF/P/CH hoặc vi phạm quy tắc nghỉ ngơi sau ca T/N hoặc đã đạt giới hạn ca N.`);
    } else {
      log('success', `Đã xếp đủ ${needed} nhân viên cho ca [${shiftType}]`);
    }
  }

  if (allShiftsScheduledSuccessfully) {
    log('success', `Xếp lịch tự động thành công cho ngày ${getDayLabel(selectedDayIndex)}! Toàn bộ quy tắc được tuân thủ.`);
    return { updatedEmployees, logs, success: true };
  } else {
    log('warning', `Xếp lịch hoàn tất cho ngày ${getDayLabel(selectedDayIndex)} nhưng còn một số ca chưa thể xếp đủ do thiếu nhân lực đáp ứng quy tắc.`);
    return { updatedEmployees, logs, success: false };
  }
}

function getDayLabel(dayIndex: number): string {
  const labels = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ Nhật'];
  return labels[dayIndex] || `Ngày ${dayIndex}`;
}
