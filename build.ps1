# 构建脚本：把 src 打包成桌面 App 目录 + Tiana 发布目录
# 用法：powershell -ExecutionPolicy Bypass -File build.ps1
$ErrorActionPreference = 'Stop'
$src = $PSScriptRoot
$root = Split-Path $src -Parent
$appDir = Join-Path $root '天气应用'
$webDist = Join-Path $src 'dist-web'
$csc = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'

# ---------- 1. 桌面 App 资源 ----------
$assets = Join-Path $appDir 'app\assets'
if (Test-Path (Join-Path $appDir 'app')) { Remove-Item (Join-Path $appDir 'app') -Recurse -Force }
New-Item -ItemType Directory -Force -Path $assets | Out-Null

Copy-Item "$src\src\index.html" (Join-Path $appDir 'app\index.html') -Force
Copy-Item "$src\src\assets\app.js"   "$assets\app.js"   -Force
Copy-Item "$src\src\assets\boot.js"  "$assets\boot.js"  -Force
Copy-Item "$src\src\assets\style.css" "$assets\style.css" -Force
Copy-Item "$src\src\assets\color-picker.js" "$assets\color-picker.js" -Force
Copy-Item "$src\src\assets\palettes.js" "$assets\palettes.js" -Force
Copy-Item "$src\src\assets\icon.png" "$assets\icon.png" -Force

Copy-Item "$src\desktop\lib\Microsoft.Web.WebView2.Core.dll" $appDir -Force
Copy-Item "$src\desktop\lib\Microsoft.Web.WebView2.WinForms.dll" $appDir -Force
Copy-Item "$src\desktop\lib\WebView2Loader.dll" $appDir -Force
Copy-Item "$src\desktop\icon.ico" $appDir -Force

# ---------- 2. 编译宿主 exe ----------
Push-Location (Join-Path $src 'desktop')
& $csc /nologo /target:winexe /platform:x64 /optimize+ `
  /out:"$appDir\WeatherApp.exe" /win32manifest:"app.manifest" /win32icon:"icon.ico" `
  /r:"lib\Microsoft.Web.WebView2.Core.dll" /r:"lib\Microsoft.Web.WebView2.WinForms.dll" `
  /r:System.dll /r:System.Core.dll /r:System.Drawing.dll /r:System.Windows.Forms.dll `
  /r:System.Net.Http.dll Host.cs AssemblyInfo.cs
$code = $LASTEXITCODE
Pop-Location
if ($code -ne 0) { throw "编译失败，退出码 $code" }

# ---------- 3. 完成 ----------
Write-Host "构建完成：$appDir"
Get-ChildItem $appDir -Recurse -File | Select-Object FullName, Length | Format-Table -AutoSize
