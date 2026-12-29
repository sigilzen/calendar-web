# 电子日历牌

纯前端静态应用：可在 1900–2100 年间自由切换年份，月视图同时展示公历、农历与干支历，可切换中国 / 欧洲 / 美国节假日，并支持 A4 对折台历打印与独立 HTML 导出。

## 本地开发

```bash
npm install
npm run dev
```

## 生产构建

```bash
npm run build
```

构建产物位于 `dist/`，可直接部署到 Vercel 等静态托管。

## 立春实盘记录与 Google Drive 同步

「立春年运」页的实际走势记录默认保存在浏览器 `localStorage`，并支持 JSON 导入导出。可选连接 Google Drive 后，全部年份会写入用户自己云端硬盘中的一份可读文件 `calendar-web-records.json`。

- 仅申请最小权限 `https://www.googleapis.com/auth/drive.file`，应用只能访问自己创建或打开的这一份 JSON。
- 使用 Google Identity Services 浏览器端 OAuth 令牌流，不需要服务器数据库或 Client Secret。
- Client ID 读取 `VITE_GOOGLE_CLIENT_ID`；若尚未配置，可在记录区的同步设置中填写。
- Google Cloud Console 需创建 Web 应用 OAuth 客户端、启用 Google Drive API，并把站点来源加入已授权的 JavaScript 来源。
- 多设备同步按年份比较 `updatedAt`，保留较新的一侧，避免静默覆盖。未登录访客仍只看到本机记录。

## Tushare 多设备同步

站点对公众开放。服务端 Token 必须同时配置访问密钥，否则拒绝使用，避免公开访客消耗站长的 Tushare 额度。

在 Vercel 项目的 Environment Variables 中配置：

- `TUSHARE_TOKEN`：Tushare Pro Token（仅服务端可见，不会返回给浏览器）
- `TUSHARE_ACCESS_KEY`：站长访问密钥。未配置时，即使已设置 `TUSHARE_TOKEN` 也不会向公众开放服务端 Token
- `TUSHARE_API_URL`：可选，默认 `https://api.tushare.pro`
- `TUSHARE_DEFAULT_INDEX`：可选，默认 `000001.SH`

站长在每台设备的 Tushare 设置中输入访问密钥一次即可解锁；密钥校验通过后写入 HttpOnly Cookie。可随时在设置中锁定本机。公开访客无需访问密钥，仍可浏览全部日历，并填写自己的 Tushare Token 通过 `/api/tushare` 查询。若某台设备保存了本地 Token，则优先使用该本地覆盖配置。

## 历法说明

- 农历、二十四节气、干支使用 `lunar-javascript`。
- 年柱按立春精确交节时刻换年，不以公历 1 月 1 日或农历正月初一换年；月柱按十二节令精确交节；日柱按当日干支。
- 天克地冲：日柱或月柱与当日 / 当段立春年柱同时满足天干五行相克（双向、同性）与地支六冲。月历标题、日格、日课详览、全年概览与 A4 打印 / HTML 导出均按此标注。
- 每年顶部展示该年立春精确时刻（北京时间）排出的四柱八字：年柱 · 月柱 · 日柱 · 时柱。
- 顶部页签在保留原日历的同时，提供年干支·五行·火、立春年运、节气节律、周天与周期、八卦时空律等研究页。相关推演仅供文化与历史研究及个人记录，不构成投资建议。
- 中国节假日：2027 年依据国务院办公厅放假安排（国办发明电〔2026〕10号），含调休补班；其他年份按法定节日当天及农历/节气日期标注，不编造调休。
- 欧洲节假日按复活节公式推算移动节日；美国联邦节假日按固定日期与第几个星期规则计算，并含 OPM 周末补休。
