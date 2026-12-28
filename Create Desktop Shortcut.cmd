@echo off
setlocal
set "APP_DIR=%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws = New-Object -ComObject WScript.Shell; $lnk = Join-Path ([Environment]::GetFolderPath('Desktop')) 'Summit IELTS Academy.lnk'; $s = $ws.CreateShortcut($lnk); $s.TargetPath = Join-Path '%APP_DIR%' 'Summit Desktop.exe'; $s.WorkingDirectory = '%APP_DIR%'; $icon = Join-Path '%APP_DIR%' 'src-tauri\icons\icon.ico'; if (Test-Path $icon) { $s.IconLocation = $icon }; $s.Description = 'Summit IELTS Academic'; $s.Save(); Write-Host ('Shortcut created: ' + $lnk)"
pause
