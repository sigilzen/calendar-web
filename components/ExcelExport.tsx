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
      // 动态导入 lunar
      const { Solar } = await import('@/lib/lunar-dist/index.js');
      
      const wb = XLSX.utils.book_new();
      
      for (let month = 1; month <= 12; month++) {
        const wsData: any[][] = [];
        
        // 月份标题
        const firstDay = new Solar(year, month, 1);
        const lunarYear = firstDay.getLunar();
        let title = `${year}年${month}月`;
        
        if (showMonthGanZhi) {
          title += ` ${lunarYear.getYearInGanZhiExact()}年 ${lunarYear.getMonthInGanZhiExact()}`;
        }
        
        if (showLiChunBazi && month === 1) {
          const jieQi = lunarYear.getJieQi();
          const liChun = jieQi.get('立春');
          if (liChun) {
            const liChunLunar = liChun.getLunar();
            title += `\n立春八字: ${liChunLunar.getYearInGanZhiExact()}年 ${liChunLunar.getMonthInGanZhiExact()}月 ${liChunLunar.getDayInGanZhiExact()}`;
          }
        }
        
        wsData.push([title]);
        wsData.push([]);
        
        // 星期标题
        wsData.push(['一', '二', '三', '四', '五', '六', '日']);
        
        // 生成日历数据
        const daysInMonth = new Date(year, month, 0).getDate();
        const firstDayOfWeek = new Date(year, month - 1, 1).getDay();
        const startOffset = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;
        
        let currentRow: any[] = [];
        // 填充空白
        for (let i = 0; i < startOffset; i++) {
          currentRow.push(['', '']);
        }
        
        for (let day = 1; day <= daysInMonth; day++) {
          const date = new Date(year, month - 1, day);
          const solar = Solar.fromDate(date);
          const lunar = solar.getLunar();
          
          let cellContent = `${day}`;
          
          // 阴历
          const lunarDay = lunar.getDayInChinese();
          const lunarMonth = lunar.getMonthInChinese();
          cellContent += `\n${lunarMonth}${lunarDay}`;
          
          // 天干地支
          if (showGanZhi) {
            cellContent += `\n${lunar.getDayInGanZhiExact()}`;
          }
          
          // 节日
          const festivals = solar.getFestivals();
          if (festivals.length > 0) {
            cellContent += `\n${festivals.join(',')}`;
          }
          
          currentRow.push([cellContent, '']);
          
          if (currentRow.length === 7) {
            wsData.push(currentRow);
            currentRow = [];
          }
        }
        
        // 填充剩余空白
        while (currentRow.length < 7) {
          currentRow.push(['', '']);
        }
        if (currentRow.length > 0) {
          wsData.push(currentRow);
        }
        
        const ws = XLSX.utils.aoa_to_sheet(wsData);
        
        // 设置列宽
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
