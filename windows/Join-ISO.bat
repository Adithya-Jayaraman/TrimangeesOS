@echo off
title TrimangeesOS Max - join the ISO
cd /d "%~dp0"
echo.
echo  Joining the two ISO parts into TrimangeesOS-Max-2.0.0.iso ...
if not exist "TrimangeesOS-Max-2.0.0.iso.part0.bin" ( echo  Put both .part0.bin and .part1.bin files in this folder first. & pause & exit /b 1 )
if not exist "TrimangeesOS-Max-2.0.0.iso.part1.bin" ( echo  The second part ^(.part1.bin^) is missing. & pause & exit /b 1 )
copy /b "TrimangeesOS-Max-2.0.0.iso.part0.bin" + "TrimangeesOS-Max-2.0.0.iso.part1.bin" "TrimangeesOS-Max-2.0.0.iso" >nul || ( echo  Could not join them. Is the pendrive full? & pause & exit /b 1 )
echo  Checking it ...
for /f "tokens=* delims=" %%h in ('certutil -hashfile "TrimangeesOS-Max-2.0.0.iso" SHA256 ^| findstr /v ":"') do set "H=%%h" & goto :got
:got
set "H=%H: =%"
if /i "%H%"=="e3d78d9cbda6b2604790c0ae54e7f730d724b068739066fcd8fd0a63776ddacd" ( echo  Perfect - the ISO is complete. You can delete the two .part files now. ) else ( echo  Warning: the ISO does not match. Download the parts again. )
echo.
pause
