@echo off
rem Create a desktop shortcut for the weather app in this folder.
set "APP=%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$n=[string][char]0x5929+[string][char]0x6C14; $l=[Environment]::GetFolderPath('Desktop')+'\'+$n+'.lnk';" ^
  "$s=(New-Object -ComObject WScript.Shell).CreateShortcut($l);" ^
  "$s.TargetPath='%APP%WeatherApp.exe'; $s.WorkingDirectory='%APP%'; $s.IconLocation='%APP%icon.ico,0'; $s.Save(); Write-Host ('OK -> '+$l)"
echo.
pause
