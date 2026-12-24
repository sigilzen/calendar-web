import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const year = parseInt(searchParams.get('year') || new Date().getFullYear().toString());
  
  // 简化实现：直接返回结构，实际 lunar 计算在客户端或通过 API 路由处理
  const monthsData = [];
  
  for (let month = 1; month <= 12; month++) {
    const days = [];
    const daysInMonth = new Date(year, month, 0).getDate();
    
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month - 1, day);
      const week = date.getDay();
      
      // 这里使用简化数据，实际应调用 lunar 库
      // 由于 CommonJS/ESM 问题，这里先返回基础结构
      days.push({
        day,
        week,
        lunarDay: `初${day}`,
        lunarMonth: '正',
        ganZhi: '甲子',
        yearGanZhi: '甲子年',
        monthGanZhi: '丙寅月',
        festivals: []
      });
    }
    
    monthsData.push({
      month,
      days,
      monthGanZhi: '丙寅月',
      yearGanZhi: '甲子年',
      liChunBazi: month === 1 ? {
        yearGanZhi: '甲子年',
        monthGanZhi: '丙寅月',
        dayGanZhi: '戊寅日'
      } : null
    });
  }
  
  return NextResponse.json({ year, months: monthsData });
}
