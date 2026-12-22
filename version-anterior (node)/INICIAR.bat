@echo off
chcp 65001 >nul
title Control del telefono
cd /d "%~dp0"
node servidor.js "%~1"
pause
