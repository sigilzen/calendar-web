'use client';

import { useEffect, useState } from 'react';

interface DayData {
  date: Date;
  solar: any;
  lunar: any;
  dayOfWeek: number;
  isCurrentMonth: boolean;
  dayData?: any;
}

interface MonthData {
  month: number;
  days: DayData[];
  monthGanZhi?: string;
  liChunBazi?: string;
}

export default function CalendarView({ year, showGanZhi, showMonthGanZhi, showLiChunBazi }: {
  year: number;
  showGanZhi: boolean;
  showMonthGanZhi: boolean;
  showLiChunBazi: boolean;
}) {
  const [months, setMonths] = useState<MonthData[]>([]);

  useEffect(() => {
    const fetchCalendar = async () => {
      const res = await fetch(`/api/calendar?year=${year}`);
      const data = await res.json();
      
      const monthsData: MonthData[] = [];
      
      for (let month = 1; month <= 12; month++) {
        const monthData = data.months.find((m: any) => m.month === month);
        
        // 获取立春八字
        let liChunBazi = '';
        if (showLiChunBazi && month === 1 && monthData.liChunBazi) {
          const lc = monthData.liChunBazi;
          liChunBazi = `${lc.yearGanZhi}年 ${lc.monthGanZhi}月 ${lc.dayGanZhi}`;
        }

        // 获取月天干地支
        let monthGanZhi = '';
        if (showMonthGanZhi) {
          const firstDay = monthData.days[0];
          monthGanZhi = `${monthData.yearGanZhi}年 ${monthData.monthGanZhi}`;
        }

        // 生成月份日历
        const days: DayData[] = [];
        const startDate = new Date(year, month - 1, 1);
        const startDayOfWeek = startDate.getDay();
        
        // 添加上个月的日期以填满第一周
        for (let i = startDayOfWeek; i > 0; i--) {
          const date = new Date(year, month - 1, 1 - i);
          days.push({
            date,
            solar: null as any,
            lunar: null as any,
            dayOfWeek: date.getDay(),
            isCurrentMonth: false,
            dayData: null
          });
        }

        // 添加本月日期
        monthData.days.forEach((dayData: any) => {
          const date = new Date(year, month - 1, dayData.day);
          days.push({
            date,
            solar: null as any,
            lunar: null as any,
            dayOfWeek: date.getDay(),
            isCurrentMonth: true,
            dayData
          });
        });

        // 添加下个月的日期以填满最后一周
        const remainingDays = 42 - days.length;
        for (let i = 1; i <= remainingDays; i++) {
          const date = new Date(year, month, i);
          days.push({
            date,
            solar: null as any,
            lunar: null as any,
            dayOfWeek: date.getDay(),
            isCurrentMonth: false,
            dayData: null
          });
        }

        monthsData.push({
          month,
          days,
          monthGanZhi,
          liChunBazi
        });
      }

      setMonths(monthsData);
    };
    
    fetchCalendar();
  }, [year, showGanZhi, showMonthGanZhi, showLiChunBazi]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {months.map((monthData) => (
        <div key={monthData.month} className="bg-white rounded-lg shadow-sm border p-4">
          <h3 className="text-lg font-bold text-center mb-2">
            {year}年{monthData.month}月
            {showMonthGanZhi && monthData.monthGanZhi && (
              <span className="ml-2 text-sm text-gray-600">{monthData.monthGanZhi}</span>
            )}
          </h3>
          
          {showLiChunBazi && monthData.liChunBazi && monthData.month === 1 && (
            <p className="text-xs text-center text-blue-600 mb-2">
              立春八字: {monthData.liChunBazi}
            </p>
          )}

          <div className="grid grid-cols-7 gap-1 text-xs">
            {['一', '二', '三', '四', '五', '六', '日'].map((day, i) => (
              <div key={i} className="text-center font-medium text-gray-600 py-1">
                {day}
              </div>
            ))}
            
            {monthData.days.map((day, idx) => {
              const dayData = day.dayData;
              return (
              <div
                key={idx}
                className={`min-h-[80px] border rounded p-1 ${
                  day.isCurrentMonth ? 'bg-white' : 'bg-gray-50'
                }`}
              >
                <div className={`text-xs font-medium ${
                  day.dayOfWeek === 0 || day.dayOfWeek === 6 ? 'text-red-600' : 'text-gray-900'
                }`}>
                  {day.date.getDate()}
                </div>
                
                {dayData && (
                  <>
                    <div className="text-[10px] text-gray-600 mt-1">
                      {dayData.lunarMonth}{dayData.lunarDay}
                    </div>

                    {showGanZhi && (
                      <div className="text-[9px] text-blue-600 mt-0.5">
                        {dayData.ganZhi}
                      </div>
                    )}

                    {/* 节日 */}
                    {dayData.festivals.length > 0 && (
                      <div className="text-[9px] text-red-600 mt-0.5 truncate">
                        {dayData.festivals[0]}
                      </div>
                    )}
                  </>
                )}
              </div>
            )})}
          </div>
        </div>
      ))}
    </div>
  );
}
