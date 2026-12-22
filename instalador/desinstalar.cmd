@echo off
taskkill /im ControlX.exe /f >nul 2>&1
del /q "%USERPROFILE%\Desktop\ControlX.lnk" >nul 2>&1
powershell -NoProfile -Command "Remove-Item -ErrorAction SilentlyContinue (Join-Path ([Environment]::GetFolderPath('Desktop')) 'ControlX.lnk'), (Join-Path ([Environment]::GetFolderPath('Programs')) 'ControlX.lnk')"
reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\ControlX" /f >nul 2>&1
echo ControlX se desinstalo.
start "" /b cmd /c "timeout /t 1 >nul & rd /s /q "%LOCALAPPDATA%\Programs\ControlX""
