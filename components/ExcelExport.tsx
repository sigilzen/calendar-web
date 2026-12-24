'use client';

import { useState } from 'react';
import * as XLSX from 'xlsx';

export default function ExcelExport({ year, showGanZhi, showMonthGanZhi, showLiChunBazi }: {
  year: number;
  showGanZhi: boolean;
  showMonthGanZhi: boolean;
  showLiChunBazi: boolean;
}) {
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    
    try {
      const res = await fetch(`/api/calendar?year=${year}`);
      const data = await res.json();
      
      const wb = XLSX.utils.book_new();
      
      for (let month = 1; month <= 12; month++) {
        const wsData: any[][] = [];
        const monthData = data.months.find((m: any) => m.month === month);
        
        let title = `${year}年${month}月`;
        
        if (showMonthGanZhi && monthData.monthGanZhi) {
          title += ` ${monthData.yearGanZhi}年 ${monthData.monthGanZhi}`;
        }
        
        if (showLiChunBazi && month === 1 && monthData.liChunBazi) {
          const lc = monthData.liChunBazi;
          title += `\n立春八字: ${lc.yearGanZhi}年 ${lc.monthGanZhi}月 ${lc.dayGanZhi}`;
        }
        
        wsData.push([title]);
        wsData.push([]);
        wsData.push(['一', '二', '三', '四', '五', '六', '日']);
        
        const firstDayOfWeek = new Date(year, month - 1, 1).getDay();
        const startOffset = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;
        
        let currentRow: any[] = [];
        
        for (let i = 0; i < startOffset; i++) {
          currentRow.push(['', '']);
        }
        
        for (const dayData of monthData.days) {
          let cellContent = `${dayData.day}`;
          cellContent += `\n${dayData.lunarMonth}${dayData.lunarDay}`;
          
          if (showGanZhi) {
            cellContent += `\n${dayData.ganZhi}`;
          }
          
          if (dayData.festivals.length > 0) {
            cellContent += `\n${dayData.festivals.join(',')}`;
          }
          
          currentRow.push([cellContent, '']);
          
          if (currentRow.length === 7) {
            wsData.push(currentRow);
            currentRow = [];
          }
        }
        
        let remaining = 7 - currentRow.length;
        while (remaining > 0) {
          currentRow.push(['', '']);
          remaining--;
        }
        
        if (currentRow.length > 0) {
          wsData.push(currentRow);
        }
        
        const ws = XLSX.utils.aoa_to_sheet(wsData);
        ws['!cols'] = [
          { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 12 },
          { wch: 12 }, { wch: 12 }, { wch: 12 }
        ];
        
        XLSX.utils.book_append_sheet(wb, ws, `${month}月`);
      }
      
      const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([wbout], { type: 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${year}年日历表.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('导出失败:', error);
      alert('导出失败，请重试');
    } finally {
      setExporting(false);
    }
  };

  return (
    <button
      onClick={handleExport}
      disabled={exporting}
      className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
    >
      {exporting ? '导出中...' : '导出Excel'}
    </button>
  );
}
