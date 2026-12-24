'use client';

import { useState, useEffect } from 'react';
import CalendarView from '@/components/CalendarView';
import ExcelExport from '@/components/ExcelExport';
import GoogleCalendarSync from '@/components/GoogleCalendarSync';

export default function Home() {
  const [year, setYear] = useState(new Date().getFullYear());
  const [showGanZhi, setShowGanZhi] = useState(true);
  const [showMonthGanZhi, setShowMonthGanZhi] = useState(true);
  const [showLiChunBazi, setShowLiChunBazi] = useState(true);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <h1 className="text-2xl font-bold text-gray-900">日历生成器</h1>
          <p className="text-sm text-gray-600 mt-1">公历 · 阴历 · 天干地支 · 八字</p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex flex-wrap gap-4 items-center">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">年份</label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(parseInt(e.target.value))}
                className="border rounded px-3 py-2 w-32"
                min="1900"
                max="2100"
              />
            </div>

            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={showGanZhi}
                  onChange={(e) => setShowGanZhi(e.target.checked)}
                />
                <span className="text-sm">显示日天干地支</span>
              </label>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={showMonthGanZhi}
                  onChange={(e) => setShowMonthGanZhi(e.target.checked)}
                />
                <span className="text-sm">显示月天干地支</span>
              </label>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={showLiChunBazi}
                  onChange={(e) => setShowLiChunBazi(e.target.checked)}
                />
                <span className="text-sm">显示立春八字</span>
              </label>
            </div>

            <ExcelExport year={year} showGanZhi={showGanZhi} showMonthGanZhi={showMonthGanZhi} showLiChunBazi={showLiChunBazi} />
          </div>
        </div>

        <CalendarView
          year={year}
          showGanZhi={showGanZhi}
          showMonthGanZhi={showMonthGanZhi}
          showLiChunBazi={showLiChunBazi}
        />

        <GoogleCalendarSync />
      </main>
    </div>
  );
}
