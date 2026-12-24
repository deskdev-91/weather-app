<#
  天气 · Weather —— 自动检查 + 自动发布流水线
  用法（必须用 pwsh 7 执行，避免中文路径乱码）：
    pwsh -NoProfile -File .\auto-publish.ps1 -CheckOnly        # 只体检：JS 语法 + HTML 引用 + 编译，不提交
    pwsh -NoProfile -File .\auto-publish.ps1 -Auto              # 定时任务用：有改动就提交并推送到 Bitbucket
    pwsh -NoProfile -File .\auto-publish.ps1                    # 有改动就提交并推送到 Bitbucket
    pwsh -NoProfile -File .\auto-publish.ps1 -Release            # 同上（GitHub Release 已停用，只推 Bitbucket）
    pwsh -NoProfile -File .\auto-publish.ps1 -Release -Version 1.0.8 -Note "改动说明"
  日志：-Auto 模式会把每一步追加到 build\autopublish.log
  退出码：0 成功/无改动；2 检查失败（需要修）；3 发布环节失败
  约定：不碰正在运行中的成品目录（..\天气应用），构建全部在 TEMP 暂存目录完成。
#>
[CmdletBinding()]
param(
  [switch]$CheckOnly,
  [switch]$Auto,
  [switch]$Release,
  [string]$Version,
  [string]$Note = '',
  [switch]$Force
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
try { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 } catch { }

$repo    = $PSScriptRoot
$zipDir  = Split-Path $repo -Parent
$stage   = Join-Path $env:TEMP 'weather-autopublish'
$pkg     = Join-Path $stage 'pkg'
$logPath = Join-Path $repo 'build\autopublish.log'
$assetName = { param($v) "WeatherApp-Windows-v$v.zip" }
$ghRepo  = 'deskdev-91/weather-app'
$appTitle = '天气 · Weather'

# 单实例锁：计划任务和手动运行撞车时，后到的一方直接退出
try {
  $lockFs = [System.IO.File]::Open((Join-Path $env:TEMP 'weather-autopublish.lock'), 'OpenOrCreate', 'ReadWrite', 'None')
} catch {
  Write-Host '[SKIP] 已有一个流水线实例在跑，本轮跳过'
  exit 0
}

function Say($msg) {
  Write-Host $msg
  if ($Auto) {
    New-Item -ItemType Directory -Force -Path (Split-Path $logPath) | Out-Null
    Add-Content -LiteralPath $logPath -Value ("[{0:yyyy-MM-dd HH:mm:ss}] {1}" -f (Get-Date), $msg) -Encoding utf8
  }
}
function Fail($msg) { Write-Host "[FAIL] $msg"; exit 2 }
function Die($msg) { Write-Host "[FAIL] $msg"; exit 3 }

$env:GIT_TERMINAL_PROMPT = '0'
Push-Location $repo

# ---------- 0. 读改动 ----------
$status = git status --porcelain
if ($LASTEXITCODE -ne 0) { Fail "git status 失败，仓库可能损坏" }
if (-not $status -and -not $Force) {
  Say '[SKIP] 工作区没有改动，不需要发布'
  Pop-Location; exit 0
}
Say "[INFO] 待处理改动：`n$status"

# ---------- 0.5 安静期：60 秒内还有源码在写，说明没改完，本轮先不动 ----------
if (-not $Force) {
  $watched = @()
  foreach ($sub in @('src', 'desktop')) {
    $p = Join-Path $repo $sub
    if (Test-Path -LiteralPath $p) { $watched += Get-ChildItem -LiteralPath $p -Recurse -File -ErrorAction SilentlyContinue }
  }
  $recent = $watched | Where-Object { $_.LastWriteTime -gt (Get-Date).AddSeconds(-60) -and $_.Extension -in '.js', '.css', '.html', '.cs' }
  if ($recent) {
    Say "[SKIP] 源码 60 秒内还在被修改（$(@($recent)[0].Name)），等改完下一轮再动"
    Pop-Location; exit 0
  }
}

# ---------- 1. 静态检查：JS 语法 ----------
$jsFiles = @(Get-ChildItem (Join-Path $repo 'src\assets') -Filter *.js -File)
if ($jsFiles.Count -eq 0) { Fail 'src\assets 下没有找到 js 文件' }
$node = Get-Command node -ErrorAction SilentlyContinue
if ($node) {
  foreach ($f in $jsFiles) {
    $out = & node --check $f.FullName 2>&1
    if ($LASTEXITCODE -ne 0) { Fail "JS 语法错误：$($f.Name)`n$out" }
  }
  Say "[OK] JS 语法检查通过（$($jsFiles.Count) 个文件）"
} else {
  # 本机没装 node：退回括号配对粗检，至少能抓住「改了一半」
  foreach ($f in $jsFiles) {
    $txt = Get-Content -LiteralPath $f.FullName -Raw
    foreach ($pair in @(@('{', '}'), @('(', ')'), @('[', ']'))) {
      $o = ([regex]::Matches($txt, [regex]::Escape($pair[0]))).Count
      $c = ([regex]::Matches($txt, [regex]::Escape($pair[1]))).Count
      if ($o -ne $c) { Fail "$($f.Name) 括号不配对：$($pair[0])=$o $($pair[1])=$c（大概率改了一半）" }
    }
  }
  Say '[OK] 本机没有 node，已改用括号配对粗检并通过'
}

# ---------- 2. 静态检查：HTML 引用 ----------
$htmlPath = Join-Path $repo 'src\index.html'
$html = Get-Content -LiteralPath $htmlPath -Raw
$refs = [regex]::Matches($html, '(?:src|href)="\./([^"?]+)') | ForEach-Object { $_.Groups[1].Value } | Select-Object -Unique
foreach ($r in $refs) {
  $p = Join-Path $repo ('src\' + ($r -replace '/', '\'))
  if (-not (Test-Path -LiteralPath $p)) { Fail "index.html 引用了不存在的文件：$r" }
}
# boot.js 里 import 的模块也要存在
foreach ($f in $jsFiles) {
  $txt = Get-Content -LiteralPath $f.FullName -Raw
  foreach ($m in [regex]::Matches($txt, "from\s+'\./([^'?]+)")) {
    $dep = Join-Path $f.DirectoryName $m.Groups[1].Value
    if (-not (Test-Path -LiteralPath $dep)) { Fail "$($f.Name) 引用了不存在的模块：$($m.Groups[1].Value)" }
  }
}
Say "[OK] HTML / 模块引用检查通过"

# ---------- 3. 编译宿主 exe（输出到 TEMP，不动成品目录） ----------
if (Test-Path -LiteralPath $stage) { Remove-Item -LiteralPath $stage -Recurse -Force }
New-Item -ItemType Directory -Force -Path (Join-Path $pkg 'app\assets') | Out-Null

Copy-Item (Join-Path $repo 'src\index.html')        (Join-Path $pkg 'app\index.html') -Force
Copy-Item (Join-Path $repo 'src\assets\app.js')     (Join-Path $pkg 'app\assets\app.js') -Force
Copy-Item (Join-Path $repo 'src\assets\boot.js')    (Join-Path $pkg 'app\assets\boot.js') -Force
Copy-Item (Join-Path $repo 'src\assets\style.css')  (Join-Path $pkg 'app\assets\style.css') -Force
Copy-Item (Join-Path $repo 'src\assets\icon.png')   (Join-Path $pkg 'app\assets\icon.png') -Force
Copy-Item (Join-Path $repo 'desktop\lib\Microsoft.Web.WebView2.Core.dll')     $pkg -Force
Copy-Item (Join-Path $repo 'desktop\lib\Microsoft.Web.WebView2.WinForms.dll') $pkg -Force
Copy-Item (Join-Path $repo 'desktop\lib\WebView2Loader.dll')                  $pkg -Force
Copy-Item (Join-Path $repo 'desktop\icon.ico')                                $pkg -Force

$csc = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path $csc)) { Fail '找不到 csc.exe（.NET Framework 4.0 编译器）' }
$cscArgs = @(
  '/nologo','/target:winexe','/platform:x64','/optimize+',
  "/out:$pkg\WeatherApp.exe",
  "/win32manifest:$(Join-Path $repo 'desktop\app.manifest')",
  "/win32icon:$(Join-Path $repo 'desktop\icon.ico')",
  "/r:$(Join-Path $repo 'desktop\lib\Microsoft.Web.WebView2.Core.dll')",
  "/r:$(Join-Path $repo 'desktop\lib\Microsoft.Web.WebView2.WinForms.dll')",
  '/r:System.dll','/r:System.Core.dll','/r:System.Drawing.dll','/r:System.Windows.Forms.dll','/r:System.Net.Http.dll',
  (Join-Path $repo 'desktop\Host.cs')
)
$buildOut = & $csc $cscArgs 2>&1
if ($LASTEXITCODE -ne 0) { Fail "宿主 exe 编译失败：`n$($buildOut -join "`n")" }
if (-not (Test-Path (Join-Path $pkg 'WeatherApp.exe'))) { Fail '编译完成但没生成 WeatherApp.exe' }
Say "[OK] 宿主 exe 编译通过（$([math]::Round((Get-Item (Join-Path $pkg 'WeatherApp.exe')).Length/1KB))KB）"

if ($CheckOnly) {
  Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue
  Say '[OK] 体检结束：语法、引用、编译全部通过'
  Pop-Location; exit 0
}

# ---------- 4. 版本号 ----------
$readmePath = Join-Path $repo 'README.md'

# 已发布版本 = 远端 tag 里最大的 vX.Y.Z
$remoteLatest = [version]'0.0.0'
try {
  foreach ($t in @(git ls-remote --tags origin 2>$null)) {
    $name = (($t -split "`t")[1]) -replace '^refs/tags/', '' -replace '\^\{\}$', ''
    if ($name -match '^v?(\d+\.\d+\.\d+)$') {
      $v = [version]$Matches[1]
      if ($v -gt $remoteLatest) { $remoteLatest = $v }
    }
  }
} catch { }

# 待发布版本 = README 版本记录里最大的 vX.Y.Z
$readme = Get-Content -LiteralPath $readmePath -Raw
$readmeMax = [version]'0.0.0'
foreach ($m in [regex]::Matches($readme, '\*\*v(\d+\.\d+\.\d+)\*\*')) {
  $v = [version]$m.Groups[1].Value
  if ($v -gt $readmeMax) { $readmeMax = $v }
}

if ($Auto -and -not $Version) {
  if ($readmeMax -gt $remoteLatest) {
    $Version = $readmeMax.ToString()
    $Release = [switch]::new($true)
    Say "[INFO] 检测到新版本记录 v$Version（已发布最新 v$remoteLatest），本轮发版"
  } else {
    $Release = [switch]::new($false)
    Say '[INFO] README 版本号未超过已发布版本，本轮只提交推送、不发 Release'
  }
}

if (-not $Version) {
  if ($readmeMax -eq [version]'0.0.0') { Fail 'README 里找不到历史版本号，请用 -Version 指定' }
  $Version = "{0}.{1}.{2}" -f $readmeMax.Major, $readmeMax.Minor, ($readmeMax.Build + 1)
}
if ($Release -or -not $Auto) { Say "[INFO] 目标版本：v$Version" }

# ---------- 5. README 更新记录 ----------
if ($Note) {
  $readme = Get-Content -LiteralPath $readmePath -Raw
  if ($readme -notmatch [regex]::Escape("**v$Version**")) {
    $entry = "- **v$Version**：$Note"
    $readme = $readme -replace '(?m)^(## 版本记录\s*\r?\n\r?\n)', "`$1$entry`r`n"
    Set-Content -LiteralPath $readmePath -Value $readme -NoNewline -Encoding utf8
    Say "[OK] README 版本记录已写入 v$Version"
  }
}

# ---------- 6. 打包（只有要发 Release 才打包） ----------
$zipPath = $null
$zipSize = 0
if ($Release) {
  $zipPath = Join-Path $zipDir (& $assetName $Version)
  if (Test-Path -LiteralPath $zipPath) { Remove-Item -LiteralPath $zipPath -Force }
  Compress-Archive -Path (Join-Path $pkg '*') -DestinationPath $zipPath -CompressionLevel Optimal
  $zipSize = (Get-Item -LiteralPath $zipPath).Length
  Say "[OK] 便携包已生成：$(Split-Path $zipPath -Leaf)（$([math]::Round($zipSize/1KB))KB）"
} else {
  Say '[INFO] 本轮不发 Release，跳过打包'
}

# ---------- 7. 提交 + 推送 ----------
$branch = (git rev-parse --abbrev-ref HEAD).Trim()
git add -A src dist README.md auto-publish.ps1 2>&1 | Out-Null
$msg = if ($Release) { "v$Version" + $(if ($Note) { "：$Note" } else { '' }) } else { '自动提交：同步最新源码改动' }
$cOut = git commit -m $msg 2>&1
if ($LASTEXITCODE -ne 0 -and (($cOut -join "`n") -notmatch 'nothing to commit')) { Fail "提交失败：`n$($cOut -join "`n")" }
Say "[OK] 已提交（$branch）：$msg"

$tok = ''
try {
  $credIn = "protocol=https`nhost=github.com`n`n"
  $credOut = $credIn | git credential fill 2>$null
  $tok = ($credOut | Where-Object { $_ -like 'password=*' }) -replace '^password=', ''
} catch { }
void $tok

foreach ($r in @('bitbucket')) {
  if (-not ((git remote) -contains $r)) { continue }
  $pOut = git push $r "HEAD:$branch" 2>&1
  if ($LASTEXITCODE -ne 0) { Die "推送到 $r 失败：`n$($pOut -join "`n")" }
  Say "[OK] 已推送到 $r"
}

# ---------- 8. GitHub Release ----------
if (-not $Release) {
  Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue
  Say '[DONE] 已提交推送（未发 Release）'
  Pop-Location; exit 0
}
Say '[SKIP] 按当前设置只推送 Bitbucket，不再自动发 GitHub Release'
Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue
Pop-Location; exit 0
if (-not $tok) { Die '拿不到 GitHub 凭据，无法创建 Release' }

$hdr = @{
  Authorization = "token $tok"
  'User-Agent'  = 'weather-autopublish'
  Accept        = 'application/vnd.github+json'
}
$body = @{
  tag_name   = "v$Version"
  name       = "$appTitle v$Version"
  body       = $(if ($Note) { $Note } else { "自动发布 v$Version" })
  draft      = $false
  prerelease = $false
} | ConvertTo-Json -Compress

$relApi = "https://api.github.com/repos/$ghRepo/releases"
$existing = $null
try { $existing = Invoke-RestMethod -Uri "$relApi/tags/v$Version" -Headers $hdr -Method Get } catch { }
if ($existing) {
  $relId = $existing.id
  Say "[INFO] v$Version 的 Release 已存在，复用"
} else {
  try { $rel = Invoke-RestMethod -Uri $relApi -Headers $hdr -Method Post -Body $body -ContentType 'application/json' }
  catch { Die "创建 Release 失败：$($_.Exception.Message)" }
  $relId = $rel.id
  Say "[OK] Release v$Version 已创建"
}

$up = "https://uploads.github.com/repos/$ghRepo/releases/$relId/assets?name=$([uri]::EscapeDataString((Split-Path $zipPath -Leaf)))"
if ($existing) {
  try { $oldAssets = Invoke-RestMethod -Uri "$relApi/$relId/assets" -Headers $hdr -Method Get } catch { $oldAssets = @() }
  foreach ($a in @($oldAssets)) {
    if ($a -and $a.name -eq (Split-Path $zipPath -Leaf)) {
      Invoke-RestMethod -Uri "$relApi/assets/$($a.id)" -Headers $hdr -Method Delete | Out-Null
      Say "[INFO] 已移除同名旧资产：$($a.name)"
    }
  }
}
try {
  $asset = Invoke-RestMethod -Uri $up -Headers $hdr -Method Post -InFile $zipPath -ContentType 'application/zip'
} catch { Die "上传安装包失败：$($_.Exception.Message)" }
Say "[OK] 安装包已上传：$($asset.name)（$([math]::Round($asset.size/1KB))KB）"

# ---------- 9. 公开下载实测 ----------
$url = $asset.browser_download_url
try {
  $head = Invoke-WebRequest -Uri $url -Method Head -MaximumRedirection 5
  $len = [int64](@($head.Headers['Content-Length'])[0])
} catch { Die "公开下载实测失败：$url`n$($_.Exception.Message)" }
if ($len -ne $zipSize) { Die "下载体积不一致：远端 $len / 本地 $zipSize" }
Say "[OK] 公开下载实测通过：$url（$len 字节）"

Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue
Say "[DONE] v$Version 已发布：https://github.com/$ghRepo/releases"
Pop-Location
exit 0
