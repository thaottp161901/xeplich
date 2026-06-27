/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { User } from 'firebase/auth';
import { LogIn, LogOut, Calendar, Database, RefreshCw } from 'lucide-react';

interface NavbarProps {
  user: User | null;
  onLogin: () => void;
  onLogout: () => void;
  isLoggingIn: boolean;
  syncing: boolean;
  onSync: () => void;
  hasToken: boolean;
}

export default function Navbar({
  user,
  onLogin,
  onLogout,
  isLoggingIn,
  syncing,
  onSync,
  hasToken,
}: NavbarProps) {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Logo and Name */}
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center shadow-sm">
              <Calendar className="h-5 w-5 text-white" id="navbar-calendar-icon" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-950 tracking-tight font-display" id="app-title">
                Hệ Thống Xếp Lịch Tự Động
              </h1>
              <p className="text-[10px] text-slate-400 font-mono hidden sm:block uppercase tracking-wider">
                Google Sheets Sync • Auto Roster Engine
              </p>
            </div>
          </div>

          {/* User Section / Actions */}
          <div className="flex items-center space-x-4">
            {user && hasToken && (
              <button
                id="sync-button"
                onClick={onSync}
                disabled={syncing}
                className="flex items-center space-x-2 text-sm bg-gray-50 hover:bg-gray-100 text-gray-700 px-3 py-2 rounded-lg border border-gray-200 transition-colors cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
                <span>{syncing ? 'Đang đồng bộ...' : 'Đồng bộ Sheets'}</span>
              </button>
            )}

            {user ? (
              <div className="flex items-center space-x-3 bg-gray-50 p-1.5 pr-3 rounded-full border border-gray-200">
                {user.photoURL ? (
                  <img
                    referrerPolicy="no-referrer"
                    src={user.photoURL}
                    alt={user.displayName || 'User'}
                    className="h-8 w-8 rounded-full border border-gray-300"
                    id="user-avatar"
                  />
                ) : (
                  <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-sm">
                    {user.displayName?.charAt(0) || 'U'}
                  </div>
                )}
                <div className="hidden md:block text-left">
                  <p className="text-xs font-semibold text-gray-800 leading-none">
                    {user.displayName || 'Người dùng'}
                  </p>
                  <p className="text-[10px] text-gray-500 leading-none">
                    {user.email}
                  </p>
                </div>
                <button
                  id="logout-button"
                  onClick={onLogout}
                  className="text-gray-400 hover:text-red-500 p-1 rounded-full transition-colors cursor-pointer"
                  title="Đăng xuất"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                id="login-button"
                onClick={onLogin}
                disabled={isLoggingIn}
                className="gsi-material-button hover:shadow-md transition-shadow cursor-pointer"
                style={{ margin: 0 }}
              >
                <div className="gsi-material-button-state"></div>
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
                    <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }}>
                      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                      <path fill="none" d="M0 0h48v48H0z"></path>
                    </svg>
                  </div>
                  <span className="gsi-material-button-contents font-sans font-medium">Đăng nhập Google</span>
                </div>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
