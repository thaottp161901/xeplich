/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { initAuth, googleSignIn, logout } from './firebase';
import { Employee, DayRequirement, CellValue, SchedulingLog, ShiftType } from './types';
import { loadFromGoogleSheets, saveToGoogleSheets } from './utils/googleSheets';
import { runAutoScheduler } from './utils/scheduler';
import Navbar from './components/Navbar';
import Toolbar from './components/Toolbar';
import RequirementsPanel from './components/RequirementsPanel';
import RosterGrid from './components/RosterGrid';
import AnalyticsPanel from './components/AnalyticsPanel';
import { Calendar, CheckCircle2, AlertTriangle, Info, Terminal, AlertCircle, Sparkles, HelpCircle } from 'lucide-react';
import * as XLSX from 'xlsx';

// Fallback initial data when sheet is not synced or loaded yet
const DEFAULT_EMPLOYEES: Employee[] = [
  { id: '8152', name: 'Lê Thị Ngọc Lý', schedule: { 0: 'OFF', 1: 'P', 2: 'CH', 3: '', 4: '', 5: '', 6: '' } },
  { id: '8113', name: 'Phạm Thị Thúy Nga', schedule: { 0: '', 1: 'OFF', 2: '', 3: '', 4: '', 5: '', 6: 'OFF' } },
  { id: '8181', name: 'Nguyễn Thị Thảo Ngân', schedule: { 0: '', 1: '', 2: '', 3: 'OFF', 4: '', 5: '', 6: '' } },
  { id: '8150', name: 'Lê Thị Vân Anh', schedule: { 0: '', 1: 'OFF', 2: 'OFF', 3: 'OFF', 4: 'P', 5: '', 6: '' } },
  { id: '8109', name: 'Nguyễn Thị Kim Ngọc', schedule: { 0: '', 1: '', 2: '', 3: '', 4: '', 5: '', 6: 'OFF' } },
  { id: '8815', name: 'Nguyễn Thị Như Thảo', schedule: { 0: '', 1: '', 2: 'OFF', 3: 'CH', 4: '', 5: '', 6: 'OFF' } },
  { id: '8816', name: 'Trần Thị Thanh Tuyền', schedule: { 0: '', 1: 'OFF', 2: '', 3: '', 4: '', 5: '', 6: 'OFF' } },
  { id: '8820', name: 'Nhan Thị Ngọc Bích', schedule: { 0: '', 1: '', 2: '', 3: '', 4: '', 5: 'OFF', 6: '' } },
  { id: '8131', name: 'Lê Thị Trúc Linh', schedule: { 0: '', 1: '', 2: 'OFF', 3: '', 4: '', 5: 'CH', 6: '' } },
  { id: '8171', name: 'Nguyễn Thị Ngọc Trâm', schedule: { 0: '', 1: '', 2: '', 3: '', 4: '', 5: '', 6: 'OFF' } },
  { id: '8116', name: 'Lưu Cẩm Tú', schedule: { 0: '', 1: '', 2: '', 3: '', 4: '', 5: '', 6: '' } },
  { id: '8177', name: 'Hồ Hồng Nhi', schedule: { 0: 'OFF', 1: '', 2: '', 3: '', 4: '', 5: 'OFF', 6: '' } },
  { id: '8163', name: 'Ngô Trương Bích Trâm', schedule: { 0: '', 1: '', 2: '', 3: '', 4: '', 5: '', 6: 'OFF' } },
  { id: '8817', name: 'Nguyễn Thanh Tố Trân', schedule: { 0: '', 1: '', 2: '', 3: 'OFF', 4: '', 5: '', 6: '' } },
  { id: '8818', name: 'Đoàn Thị Ngọc Duyên', schedule: { 0: 'OFF', 1: '', 2: '', 3: '', 4: 'CH', 5: '', 6: '' } },
  { id: '8607', name: 'Nguyễn Thị Việt Trinh', schedule: { 0: 'CH', 1: '', 2: '', 3: '', 4: 'OFF', 5: '', 6: '' } },
];

const DEFAULT_REQUIREMENTS: DayRequirement[] = [
  { dayIndex: 0, dayLabel: 'Thứ 2', requirements: { S: 3, 'S+': 0, Tr: 4, T: 0, N: 6 } },
  { dayIndex: 1, dayLabel: 'Thứ 3', requirements: { S: 3, 'S+': 0, Tr: 4, T: 0, N: 6 } },
  { dayIndex: 2, dayLabel: 'Thứ 4', requirements: { S: 3, 'S+': 0, Tr: 4, T: 0, N: 6 } },
  { dayIndex: 3, dayLabel: 'Thứ 5', requirements: { S: 3, 'S+': 0, Tr: 4, T: 0, N: 6 } },
  { dayIndex: 4, dayLabel: 'Thứ 6', requirements: { S: 3, 'S+': 0, Tr: 4, T: 0, N: 6 } },
  { dayIndex: 5, dayLabel: 'Thứ 7', requirements: { S: 3, 'S+': 0, Tr: 4, T: 0, N: 6 } },
  { dayIndex: 6, dayLabel: 'Chủ Nhật', requirements: { S: 3, 'S+': 0, Tr: 4, T: 0, N: 6 } },
];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  
  const [employees, setEmployees] = useState<Employee[]>(DEFAULT_EMPLOYEES);
  const [requirements, setRequirements] = useState<DayRequirement[]>(DEFAULT_REQUIREMENTS);
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const [logs, setLogs] = useState<SchedulingLog[]>([]);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Load auth state
  useEffect(() => {
    initAuth(
      (currentUser, currentToken) => {
        setUser(currentUser);
        setToken(currentToken);
        // Automatically sync from Google Sheets on successful login
        handleSync(currentToken);
      },
      () => {
        setUser(null);
        setToken(null);
        addLog('info', 'Chưa có phiên đăng nhập Google Sheets. Hệ thống hiện hiển thị dữ liệu lịch làm việc mẫu.');
      }
    );
  }, []);

  const addLog = (type: 'info' | 'warning' | 'success' | 'error', message: string) => {
    setLogs(prev => [
      {
        type,
        message,
        timestamp: new Date().toLocaleTimeString('vi-VN'),
      },
      ...prev,
    ]);
  };

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setToken(result.accessToken);
        setSuccessMsg('Đăng nhập Google thành công!');
        handleSync(result.accessToken);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(`Đăng nhập thất bại: ${err.message || err}`);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      setUser(null);
      setToken(null);
      setEmployees(DEFAULT_EMPLOYEES);
      setRequirements(DEFAULT_REQUIREMENTS);
      setSuccessMsg('Đã đăng xuất tài khoản Google.');
      addLog('info', 'Đã đăng xuất tài khoản Google. Trả về dữ liệu lịch mẫu ban đầu.');
    } catch (err: any) {
      setErrorMsg(`Đăng xuất thất bại: ${err.message}`);
    }
  };

  const handleSync = async (accessTokenToUse?: string) => {
    const activeToken = accessTokenToUse || token;
    if (!activeToken) {
      setErrorMsg('Vui lòng đăng nhập Google để đồng bộ dữ liệu!');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    addLog('info', 'Đang kết nối để đồng bộ dữ liệu từ Google Sheet...');

    try {
      const { employees: fetchedEmployees, requirements: fetchedRequirements, sheetName } =
        await loadFromGoogleSheets(activeToken);

      setEmployees(fetchedEmployees);
      setRequirements(fetchedRequirements);
      setSuccessMsg(`Đồng bộ Google Sheets thành công! Đã lấy dữ liệu từ sheet "${sheetName}".`);
      addLog('success', `Đồng bộ thành công! Đã tải danh sách ${fetchedEmployees.length} nhân viên và thiết lập ca làm việc.`);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(`Lỗi đồng bộ: ${err.message || err}`);
      addLog('error', `Lỗi đồng bộ từ Google Sheets: ${err.message || err}`);
    } finally {
      setLoading(false);
    }
  };

  // Run auto scheduling
  const handleAutoSchedule = () => {
    setLoading(true);
    setSuccessMsg(null);
    setErrorMsg(null);
    
    // Introduce a tiny delay so loading spinner is visible and provides great UX
    setTimeout(() => {
      try {
        const dayReqObj = requirements.find(r => r.dayIndex === selectedDayIndex);
        if (!dayReqObj) {
          throw new Error('Không tìm thấy thiết lập ca cho ngày đã chọn');
        }

        const { updatedEmployees, logs: schedLogs, success } = runAutoScheduler(
          employees,
          dayReqObj.requirements,
          selectedDayIndex
        );

        setEmployees(updatedEmployees);
        // Prepend scheduling logs
        setLogs(prev => [...schedLogs, ...prev]);

        if (success) {
          setSuccessMsg(`Tự động xếp ca thành công cho ngày ${dayReqObj.dayLabel}!`);
        } else {
          setErrorMsg(`Xếp lịch có cảnh báo: Một số ca chưa thể xếp đủ người do thiếu nhân sự hoặc vi phạm quy tắc.`);
        }
      } catch (err: any) {
        setErrorMsg(`Lỗi xếp lịch: ${err.message}`);
        addLog('error', `Lỗi xếp ca làm việc: ${err.message}`);
      } finally {
        setLoading(false);
      }
    }, 600);
  };

  // Save changes back to Google Sheets
  const handleSaveToSheets = async () => {
    if (!token) {
      setErrorMsg('Bạn cần đăng nhập Google để lưu dữ liệu ngược lại!');
      return;
    }

    const confirmed = window.confirm(
      'Hệ thống sẽ ghi đè kết quả phân ca hiện tại của tuần lên Google Sheets. Bạn có chắc chắn muốn tiếp tục?'
    );
    if (!confirmed) return;

    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    addLog('info', 'Đang tiến hành ghi đè dữ liệu lịch làm việc lên Google Sheet...');

    try {
      await saveToGoogleSheets(token, employees);
      setSuccessMsg('Ghi lại kết quả lên Google Sheets thành công!');
      addLog('success', 'Ghi dữ liệu thành công! Toàn bộ lịch làm việc đã được lưu giữ trên Google Sheets.');
    } catch (err: any) {
      console.error(err);
      setErrorMsg(`Lỗi lưu dữ liệu: ${err.message || err}`);
      addLog('error', `Lỗi ghi đè dữ liệu lên Google Sheets: ${err.message || err}`);
    } finally {
      setSaving(false);
    }
  };

  // Export to Excel using XLSX
  const handleExportExcel = () => {
    try {
      addLog('info', 'Đang xuất lịch làm việc ra file Excel...');
      const headers = ['Mã NV', 'Họ và tên', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ Nhật'];
      const data = employees.map(emp => [
        emp.id,
        emp.name,
        emp.schedule[0] || '',
        emp.schedule[1] || '',
        emp.schedule[2] || '',
        emp.schedule[3] || '',
        emp.schedule[4] || '',
        emp.schedule[5] || '',
        emp.schedule[6] || '',
      ]);

      const wsData = [headers, ...data];
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.aoa_to_sheet(wsData);
      XLSX.utils.book_append_sheet(wb, ws, 'Lịch Làm Việc');

      // Add Requirements sheet too
      const reqHeaders = ['Ngày', 'S (Sáng)', 'S+ (Sáng+)', 'Tr (Trực/Trưa)', 'T (Tối)', 'N (Đêm)'];
      const reqData = requirements.map(r => [
        r.dayLabel,
        r.requirements.S,
        r.requirements['S+'],
        r.requirements.Tr,
        r.requirements.T,
        r.requirements.N,
      ]);
      const wsReq = XLSX.utils.aoa_to_sheet([reqHeaders, ...reqData]);
      XLSX.utils.book_append_sheet(wb, wsReq, 'Nhu Cầu Ca');

      XLSX.writeFile(wb, 'Lich_Lam_Viec_Nhan_Vien_Tu_Dong.xlsx');
      setSuccessMsg('Xuất Excel thành công!');
      addLog('success', 'Xuất file Excel thành công! Vui lòng tải xuống file kết quả.');
    } catch (err: any) {
      setErrorMsg(`Không thể xuất Excel: ${err.message}`);
      addLog('error', `Lỗi xuất file Excel: ${err.message}`);
    }
  };

  // Modify individual cell manually
  const handleCellEdit = (employeeId: string, dayIndex: number, value: CellValue) => {
    setEmployees(prev =>
      prev.map(emp => {
        if (emp.id === employeeId) {
          const updatedSched = { ...emp.schedule, [dayIndex]: value };
          return { ...emp, schedule: updatedSched };
        }
        return emp;
      })
    );
    addLog('info', `Đã cập nhật thủ công ô của nhân viên [ID: ${employeeId}] vào ${getDayName(dayIndex)} thành "${value || '-'}"`);
  };

  // Change specific shift requirement count
  const handleRequirementChange = (shiftType: ShiftType, value: number) => {
    setRequirements(prev =>
      prev.map(r => {
        if (r.dayIndex === selectedDayIndex) {
          return {
            ...r,
            requirements: {
              ...r.requirements,
              [shiftType]: value,
            },
          };
        }
        return r;
      })
    );
  };

  // Add custom employee manually on web client
  const handleAddEmployee = (id: string, name: string) => {
    const newEmp: Employee = {
      id,
      name,
      schedule: { 0: '', 1: '', 2: '', 3: '', 4: '', 5: '', 6: '' },
    };
    setEmployees(prev => [...prev, newEmp]);
    addLog('success', `Đã thêm nhân viên mới: [${id}] - ${name}`);
  };

  // Remove employee manually on web client
  const handleRemoveEmployee = (id: string) => {
    setEmployees(prev => prev.filter(emp => emp.id !== id));
    addLog('warning', `Đã xóa nhân viên mã [${id}] khỏi danh sách xếp ca hiện tại.`);
  };

  const getDayName = (dayIndex: number): string => {
    const names = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ Nhật'];
    return names[dayIndex] || `Ngày ${dayIndex}`;
  };

  const selectedDayLabel = getDayName(selectedDayIndex);
  const currentRequirements = requirements.find(r => r.dayIndex === selectedDayIndex)?.requirements || {
    S: 0,
    'S+': 0,
    Tr: 0,
    T: 0,
    N: 0,
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col text-gray-800">
      <Navbar
        user={user}
        onLogin={handleLogin}
        onLogout={handleLogout}
        isLoggingIn={isLoggingIn}
        syncing={loading}
        onSync={() => handleSync()}
        hasToken={!!token}
      />

      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Banner header */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-white shadow-sm mb-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
            <Calendar className="h-40 w-40 transform rotate-12 text-slate-400" />
          </div>
          <div className="relative z-10 max-w-2xl">
            <span className="bg-blue-600 border border-blue-500 text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded">
              Hệ thống xếp lịch tự động v1.0
            </span>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-3 font-display">
              Xếp ca làm việc tự động & công bằng
            </h2>
            <p className="text-slate-400 text-xs mt-2 leading-relaxed">
              Thuật toán tự động xếp ca dựa trên trạng thái OFF/Phép/CH từ Google Sheets, đảm bảo tổng số ca cân bằng và tuân thủ tuyệt đối quy định không đi ca Sáng ngay sau ca Tối/Đêm hôm trước.
            </p>
          </div>
        </div>

        {/* Global Success / Error Alerts */}
        {successMsg && (
          <div className="mb-6 p-4 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-100 text-xs font-semibold flex items-center gap-2 shadow-sm animate-fadeIn">
            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="mb-6 p-4 bg-amber-50 text-amber-800 rounded-xl border border-amber-100 text-xs font-semibold flex items-start gap-2 shadow-sm animate-fadeIn">
            <AlertTriangle className="h-4.5 w-4.5 text-amber-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Loading Spinner */}
        {loading && (
          <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center">
            <div className="bg-white p-6 rounded-xl shadow-xl border border-slate-200 flex flex-col items-center max-w-xs text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-4 border-slate-100 border-t-blue-600 mb-4"></div>
              <h4 className="font-bold text-slate-900 text-sm">Đang xếp lịch tự động</h4>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">Đang quét ràng buộc nghỉ, kiểm tra giới hạn ca Đêm và tính toán phương án phân phối ca tối ưu nhất...</p>
            </div>
          </div>
        )}

        {/* Toolbar */}
        <Toolbar
          selectedDayIndex={selectedDayIndex}
          onDayChange={setSelectedDayIndex}
          onAutoSchedule={handleAutoSchedule}
          onExportExcel={handleExportExcel}
          onSaveToSheets={handleSaveToSheets}
          scheduling={loading}
          saving={saving}
          hasData={employees.length > 0}
          hasToken={!!token}
        />

        {/* Grid Responsive Container: Left Sidebar & Right Main Work Content */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          
          {/* Sidebar Left Column */}
          <div className="lg:col-span-1 flex flex-col gap-6">
            
            {/* Legend card */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-3.5 font-display">Ký hiệu phân loại</h4>
              <div className="grid grid-cols-2 gap-x-2 gap-y-3 text-[10px] font-bold uppercase text-slate-600">
                <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 bg-slate-100 border border-slate-300 rounded"></div> OFF</div>
                <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 bg-amber-50 border border-amber-200 rounded"></div> P (Phép)</div>
                <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 bg-purple-50 border border-purple-200 rounded"></div> CH</div>
                <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 bg-green-50 border border-green-200 rounded"></div> S (Sáng)</div>
                <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 bg-indigo-50 border border-indigo-200 rounded"></div> S+ (Sáng+)</div>
                <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 bg-orange-50 border border-orange-200 rounded"></div> Tr (Trực)</div>
                <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 bg-blue-50 border border-blue-200 rounded"></div> T (Tối)</div>
                <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 bg-red-50 border border-red-200 rounded"></div> N (Đêm)</div>
              </div>
            </div>

            {/* Quick Rules guidelines */}
            <div className="bg-slate-800 text-white rounded-xl p-5 shadow-sm border border-slate-700">
              <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-3 font-display">Quy tắc phân lịch</h4>
              <ul className="text-[10px] text-slate-300 space-y-2.5 leading-relaxed list-disc list-inside">
                <li><strong className="text-white">Q1:</strong> Làm ca Đêm (N) hoặc Tối (T) hôm trước ➜ Khóa S/S+ hôm sau.</li>
                <li><strong className="text-white">Q2:</strong> Giới hạn tối đa <span className="text-amber-300">3 ca Đêm (N)</span>/tuần/người.</li>
                <li><strong className="text-white">Q3:</strong> Giữ nguyên ngày nghỉ đã đăng ký (OFF, P, CH).</li>
                <li><strong className="text-white">Q4:</strong> Phân phối số lượng công bằng, giảm thiểu độ lệch ca.</li>
              </ul>
            </div>

            {/* Quick Tips */}
            <div className="bg-blue-50/50 rounded-xl p-5 border border-blue-100/60 text-xs text-blue-900 leading-normal">
              <span className="font-bold block mb-1">💡 Mẹo nhỏ</span>
              Bạn hoàn toàn có thể nhấp chuột trực tiếp vào các ô trên bảng phân ca bất cứ lúc nào để chỉnh sửa thủ công nếu muốn thay đổi cục bộ sau khi tự động xếp lịch!
            </div>

          </div>

          {/* Right Main Work Column */}
          <div className="lg:col-span-3 flex flex-col gap-6">
            
            {/* Requirements Panel */}
            <RequirementsPanel
              dayLabel={selectedDayLabel}
              requirements={currentRequirements}
              onRequirementChange={handleRequirementChange}
            />

            {/* Roster Grid */}
            <RosterGrid
              employees={employees}
              selectedDayIndex={selectedDayIndex}
              onCellEdit={handleCellEdit}
              onAddEmployee={handleAddEmployee}
              onRemoveEmployee={handleRemoveEmployee}
            />

            {/* Analytics and Violations Dashboard */}
            <AnalyticsPanel employees={employees} />

            {/* Logging and Terminal Console */}
            <div className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden shadow-sm">
              <div className="p-3.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs font-bold text-slate-300">
                <div className="flex items-center gap-2">
                  <Terminal className="h-4 w-4 text-emerald-400" />
                  <span className="font-display text-[11px] tracking-wider uppercase">Nhật ký xử lý thuật toán xếp ca</span>
                </div>
                <button
                  onClick={() => setLogs([])}
                  className="text-slate-400 hover:text-slate-200 text-[10px] uppercase font-bold tracking-wider cursor-pointer bg-slate-800/60 px-2 py-0.5 rounded hover:bg-slate-800 transition-colors"
                >
                  Xóa nhật ký
                </button>
              </div>
              <div className="p-4 font-mono text-[10px] text-slate-300 max-h-[160px] overflow-y-auto leading-relaxed flex flex-col gap-1">
                {logs.length === 0 ? (
                  <span className="text-slate-500 italic text-center py-4">Nhật ký hiện tại đang trống. Nhấp vào nút "Tự động xếp ca" để xem tiến trình tối ưu hóa.</span>
                ) : (
                  logs.map((lg, i) => (
                    <div key={i} className="flex items-start gap-1.5 border-b border-slate-900/40 py-1 font-mono">
                      <span className="text-slate-500 shrink-0">[{lg.timestamp}]</span>
                      <span
                        className={`${
                          lg.type === 'success'
                            ? 'text-emerald-400 font-bold'
                            : lg.type === 'warning'
                            ? 'text-amber-400 font-bold'
                            : lg.type === 'error'
                            ? 'text-red-400 font-bold'
                            : 'text-slate-300'
                        }`}
                      >
                        {lg.type === 'success' ? '✔' : lg.type === 'warning' ? '⚠' : lg.type === 'error' ? '✖' : 'ℹ'} {lg.message}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-xs text-slate-500">
            © 2026 Google AI Studio Build • Công cụ Tếp Lịch Làm Việc Nhân Viên Tự Động
          </p>
          <p className="text-[10px] text-slate-400 mt-1">
            Kết nối trực tiếp dữ liệu danh sách và ca đăng ký từ Google Sheets thời gian thực.
          </p>
        </div>
      </footer>
    </div>
  );
}
