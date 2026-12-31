@echo off
title TrimangeesOS Max - quick try on Windows (no VirtualBox)
rem Runs the TrimangeesOS Max desktop in your normal browser, using the same files on the pendrive.
rem Needs Node.js (https://nodejs.org). Power, display size and sound only work inside the VM.
cd /d "%~dp0.."
where node >nul 2>&1 || ( echo Node.js is not installed. Get it from https://nodejs.org & pause & exit /b 1 )
set "TRI="
for /f %%d in ('powershell -NoProfile -Command "(Get-Volume -FileSystemLabel TRIMANGEES -ErrorAction SilentlyContinue).DriveLetter"') do set "TRI=%%d"
if not defined TRI ( echo Plug in the pendrive named TRIMANGEES first. & pause & exit /b 1 )
echo Using %TRI%:\TrimangeesOS-Max on the pendrive
start "" http://127.0.0.1:7777
node system\server\boot.js --data "%TRI%:\TrimangeesOS-Max"
pause
