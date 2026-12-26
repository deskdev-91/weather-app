# 天气 · Weather

Windows 桌面天气应用。前端是一份纯 ES 模块（`src/`），桌面壳是 WinForms + WebView2 宿主（`desktop/Host.cs`），构建脚本把两者拼成一个可双击运行的目录。

![预览](docs/preview.png)

## 特性

- **无边框窗口**：去掉原生标题栏与窗框，最小化 / 最大化 / 关闭按钮自绘在右上角；顶部空白处可拖动，双击最大化，四边四角可拉伸。
- **数据源可切换**：顶栏「数据源」面板里一键切换 **自动 / 中国天气网 / Open-Meteo / 挪威气象局**，全部免注册、免密钥；失败自动换下一个，页脚显示本次实际来源。
- **左右两栏布局**：左栏逐小时（中国天气网数据时显示天气指数）+ 逐日预报；右栏天气详情（2 列 × 4 行）+ 日出日落弧线；底部空气质量与今日建议。
- **双数据源**：国内城市走中国天气网接口（宿主内置桥接，支持 15 天逐日、天气指数、生活建议），其它城市与失败回落走 Open-Meteo；挪威气象局（MET Norway）作为国家级备选源。
- **11 套主题**：深空、极光、雾雪、海盐、暮山、奶油、石墨、森林、落日、深海、晨雾，可一键切换。
- **城市管理**：常用城市标签常驻，可按名称搜索全球城市；单位切换 ℃ / ℉；数据每 10 分钟自动刷新。
- **随天气变化的背景动效**：晴昼光晕、星夜闪烁、云雾漂移；雨与雷雨是**全屏雨幕**（雨丝盖在卡片之上），**雨强跟预报走**（小雨稀疏短促、中雨正常、大雨致密、暴雨＋雷暴最猛），雨点落到卡片台面会溅开水环；雪天有**积雪堆积**（底沿越堆越高，分小雪/中雪/大雪/暴雪四档，卡片上沿也积雪）；雨天的积水从窗沿一路涨到淹满全屏、卡片上会流水。
- **免费新数据**：未来 2 小时降水（Open-Meteo 15 分钟粒度，8 根小柱显示每 15 分钟雨量，无雨时只留一条底线）；空气质量除 AQI/PM2.5/PM10 外新增 NO₂ / O₃ / SO₂ / CO；日出日落卡补日照时长、日照占白昼比例与月相（本地按朔望周期算，不额外请求）；天气详情补体感温度今日区间（体感最低~最高）、今日最大阵风、降水小时数。主源换成中国天气网或挪威气象局时，也会用 Open-Meteo 的免费接口把这几项补齐（界面上照常显示）。全部来自免注册免密钥接口。
- **点击有回弹**：按钮、城市标签、主题色块、指标卡、逐小时/逐日行、卡片本身以及雨天「放水口」被按下时会轻轻下沉一下，同时从按下的位置扩出一圈柔光水波，抬起即回收（0.6 秒）。prefers-reduced-motion 或 ?noanim=1 时自动关闭。
- **切换很轻快**：换主题 / 换城市 / 换数据源的过渡与入场动画都在 0.2–0.3 秒量级，不再有一秒多的拖沓过渡。

## 直接运行（免编译）

`dist/` 是一份已构建好的绿色版，双击 `dist/WeatherApp.exe` 即可：

- 需要系统已安装 **WebView2 Runtime**（Win11 自带；Win10 一般随 Edge 已装，缺失时到微软官网下载 Evergreen Runtime）。
- `WeatherApp.exe` 必须和同目录的 `app/`、3 个 `Microsoft.Web.WebView2*.dll`、`WebView2Loader.dll` 放在一起。
- 换目录后如需桌面快捷方式，双击 `dist/创建桌面快捷方式.cmd` 重新生成。

## 自己构建

```powershell
pwsh -File .\build.ps1
```

产物写到同级目录 `../天气应用/`：`WeatherApp.exe` + `app/` 资源 + 3 个 dll。

依赖 Windows 自带的 .NET Framework 4.x 编译器 `C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe`，以及 `desktop/lib` 内的 WebView2 SDK，无需安装 .NET SDK。

> 脚本里带中文路径，务必用 **PowerShell 7（pwsh）** 执行；Windows PowerShell 5.1 按 ANSI 读取无 BOM 脚本会把中文路径读成乱码。

## 目录结构

```
src/
  index.html          前端入口（<script type="module" src="./assets/boot.js">）
  assets/app.js       全部界面与数据逻辑，导出 mount(root)
  assets/boot.js      桌面端引导：调用 mount(#app)
  assets/style.css    样式与 11 套主题变量
  assets/icon.png     应用图标（512×512）
desktop/
  Host.cs             WinForms + WebView2 宿主（虚拟域名映射、无边框缩放、窗口命令、中国天气网桥接、崩溃日志）
  app.manifest        PerMonitorV2 高 DPI 声明
  icon.ico            可执行文件图标（16~256 多尺寸）
  lib/                WebView2 SDK 引用（Core / WinForms / WebView2Loader）
build/
  serve.js            本地静态服务器，带 /cn-api 代理，便于只调前端
build.ps1             一键构建：拷贝资源 → 编译 exe → 输出到 ../天气应用
dist/                 已构建的绿色版
```

## 只调前端

前端不依赖任何打包器，任意静态服务器直接打开 `src/` 即可：

```powershell
node build\serve.js src 4174     # 然后访问 http://127.0.0.1:4174/index.html
```

URL 参数：`?noanim=1` 关闭动画（截图用）、`?ui=search|theme` 直接展开对应面板、`?debug=1` 把溢出元素写进标题。

## 数据接口

- 中国天气网（国内城市）：`http://t.weather.itboy.net/api/weather/city/<code>`，由宿主 `CnBridge` 通过 `AddHostObjectToScript` 暴露给页面，页面侧走 `fetchCN` 取数；城市编码如赣州大余县 `101240705`。
- 挪威气象局 MET Norway：`api.met.no/weatherapi/locationforecast/2.0/compact?lat=&lon=`，逐小时 + 逐日；日出日落由前端按 NOAA 简化算法本地推算。
- Open-Meteo（免密钥）：
  - `api.open-meteo.com/v1/forecast` 实时 / 逐小时 / 逐日
  - `air-quality-api.open-meteo.com/v1/air-quality` AQI、PM2.5、PM10、NO₂ / O₃ / SO₂ / CO
  - 同一次 forecast 请求带 `minutely_15=precipitation,precipitation_probability`（未来 2 小时）与 `daily` 的 sunshine_duration / daylight_duration / wind_gusts_10m_max / precipitation_hours / apparent_temperature_max·min
  - `geocoding-api.open-meteo.com/v1/search` 城市搜索（`language=zh`）
- 所有请求在桌面壳里都经宿主 `NetBridge.Get(url)` 代理（白名单 + 自定义 UA + TLS 1.2），浏览器预览时直接走 `fetch`。调试参数：`--src=metno` / `--ui=source` / `--theme=rain` / `--lv=1..4`（强制雨强）。

## 版本记录

- **v2.0.0**（对外称 2.0）：新增一批免注册免费数据——未来 2 小时降水（15 分钟一档的小柱图）、空气质量气态污染物（NO₂ / O₃ / SO₂ / CO）、日照时长与占白昼比例、月相、体感温度今日区间、今日最大阵风、降水小时数。
- **v1.0.9**：雪堆到顶以后会停 3 秒，然后慢慢化掉（小雪≈30 秒 / 中雪≈33 秒 / 大雪≈38 秒 / 暴雪≈45 秒化干净），化雪时雪体发灰发湿、雪面往下退、雪片落到近地就化掉，化干净后重新从薄开始堆。
- **v1.0.8**：雪天也有堆积动画——积雪从窗口底沿往上堆、按雪量分档（小雪≈4 分 / 中雪≈2 分 / 大雪≈1 分 15 秒 / 暴雪≈45 秒堆满），雪片落到雪面会停住堆出小雪包；雪面是松软的雪垄而不是一条直边，带雪垄明暗、贴面冷影和细雪粒；卡片上沿跟着积雪（最厚 16px），被雪埋掉后雪盖收起。
- **v1.0.7**：积水改成默认"一直涨"——从窗沿起不封顶，约 40–80 秒（随雨强）涨到淹满整个窗口，满了停在满屏；雨点打在卡片上沿会顺着卡面流成水线，流到卡底滴下去，落进水面再溅开涟漪；卡片整体带一层被打湿的水膜和上沿亮边；水面很深时放水口只贴着口子往下泄，不再拉一根到水面。
- **v1.0.6**：窗沿积水慢慢涨满、可按雨强变水深，窗口下沿加放水口（右下角开关），开口后积水从缺口漏下去排空。
- **v1.0.5**：雨强跟随天气预报（小雨/中雨/大雨/暴雨·雷暴四档，中国天气网文案优先）；雨幕全屏覆盖卡片，落在卡片台面与窗口底沿溅水花；雨天背景整体压暗，修掉"上黑下白"；主题与入场过渡提速到 0.2–0.3 秒。
- **v1.0.4**：新增数据源切换面板（自动 / 中国天气网 / Open-Meteo / 挪威气象局，全部免注册）；新增 MET Norway 适配与日出日落本地推算；宿主增加通用取数桥（白名单 + TLS 1.2）；页脚显示实际来源与回落情况。
- **v1.0.3**：无边框窗口（自绘窗口按钮、可拖动/双击最大化/边缘缩放）；主体改左右两栏；逐日显示 10 天；默认常驻 大余县 / 赣州市 / 南康区 / 崇义县；新应用图标。
- **v1.0.2**：单列纵向流布局，字号整体放大，卡片间距修正。
- **v1.0.1**：中国天气网接口失败自动回落 Open-Meteo。
- **v1.0.0**：首个可运行版本。

## 说明

- 天气数据来自第三方公开接口，仅供个人参考，不保证实时性与准确性。
- 本项目仅包含本地桌面版；此前的云端（Tiana）版本已删除，`src/assets/app.js` 的 `mount(root)` 出口可以直接作为任意 Web 应用入口模块复用。
