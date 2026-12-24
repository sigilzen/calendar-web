'use client';

import { useState } from 'react';

export default function GoogleCalendarSync() {
  const [connected, setConnected] = useState(false);
  const [events, setEvents] = useState<any[]>([]);

  const handleConnect = () => {
    // 这里需要实现 Google Calendar API 连接
    // 由于需要 OAuth，实际部署时需要后端支持
    alert('Google Calendar 集成需要配置 OAuth 客户端。\n\n请在 Vercel 环境变量中设置：\nGOOGLE_CLIENT_ID\nGOOGLE_CLIENT_SECRET\nGOOGLE_REDIRECT_URI');
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border p-6 mt-6">
      <h3 className="text-lg font-bold mb-4">Google Calendar 同步</h3>
      
      {!connected ? (
        <div>
          <p className="text-gray-600 mb-4">
            连接您的 Google Calendar 以显示日历事件
          </p>
          <button
            onClick={handleConnect}
            className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
          >
            连接 Google Calendar
          </button>
        </div>
      ) : (
        <div>
          <p className="text-green-600 mb-4">已连接</p>
          <div className="space-y-2">
            {events.map((event, idx) => (
              <div key={idx} className="border-l-4 border-blue-500 pl-3 py-1">
                <div className="font-medium">{event.summary}</div>
                <div className="text-sm text-gray-600">{event.start}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded text-sm">
        <p className="font-medium text-yellow-800">配置说明：</p>
        <ol className="list-decimal list-inside mt-2 text-yellow-700 space-y-1">
          <li>在 Google Cloud Console 创建 OAuth 客户端</li>
          <li>启用 Google Calendar API</li>
          <li>设置重定向 URI 为 https://your-domain.vercel.app/api/auth/callback/google</li>
          <li>在 Vercel 中配置环境变量</li>
        </ol>
      </div>
    </div>
  );
}
