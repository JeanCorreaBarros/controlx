@echo off
setlocal
set "D=%LOCALAPPDATA%\Programs\ControlX"
echo Instalando ControlX...
taskkill /im ControlX.exe /f >nul 2>&1
if not exist "%D%" mkdir "%D%"
copy /y "ControlX.exe" "%D%\ControlX.exe" >nul
copy /y "desinstalar.cmd" "%D%\desinstalar.cmd" >nul

powershell -NoProfile -ExecutionPolicy Bypass -Command "$s=New-Object -ComObject WScript.Shell; foreach($p in @([Environment]::GetFolderPath('Desktop'),[Environment]::GetFolderPath('Programs'))){ $l=$s.CreateShortcut((Join-Path $p 'ControlX.lnk')); $l.TargetPath=Join-Path $env:LOCALAPPDATA 'Programs\ControlX\ControlX.exe'; $l.Description='Tu telefono como mando'; $l.Save() }"

set "K=HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\ControlX"
reg add "%K%" /v DisplayName /d "ControlX" /f >nul
reg add "%K%" /v DisplayIcon /d "%D%\ControlX.exe" /f >nul
reg add "%K%" /v Publisher /d "ControlX" /f >nul
reg add "%K%" /v DisplayVersion /d "1.0" /f >nul
reg add "%K%" /v InstallLocation /d "%D%" /f >nul
reg add "%K%" /v UninstallString /d "\"%D%\desinstalar.cmd\"" /f >nul
reg add "%K%" /v NoModify /t REG_DWORD /d 1 /f >nul

start "" "%D%\ControlX.exe"
