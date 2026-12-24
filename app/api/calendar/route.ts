import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const year = parseInt(searchParams.get('year') || new Date().getFullYear().toString());
  
  // 简化实现，直接返回结构
  const monthsData = [];
  
  for (let month = 1; month <= 12; month++) {
    const days = [];
    const daysInMonth = new Date(year, month, 0).getDate();
    
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month - 1, day);
      const week = date.getDay();
      
      // 这里简化，实际应使用 lunar 库
      days.push({
        day,
        week,
        lunarDay: `初${day}`,
        lunarMonth: '正',
        ganZhi: '甲子',
        festivals: []
      });
    }
    
    monthsData.push({
      month,
      days
    });
  }
  
  return NextResponse.json({ year, months: monthsData });
}
