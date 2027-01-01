@echo off
title TrimangeesOS Max PC edition - join the ISO
cd /d "%~dp0"
set "N=TrimangeesOS-Max-2.5.0-PC.iso"
echo.
echo  Joining the three parts into %N% ...
for %%p in (0 1 2) do if not exist "%N%.part%%p.bin" ( echo  Part %%p is missing: %N%.part%%p.bin & echo  Put all three .bin parts in this folder first. & pause & exit /b 1 )
copy /b "%N%.part0.bin" + "%N%.part1.bin" + "%N%.part2.bin" "%N%" >nul || ( echo  Could not join them. Is the drive full? & pause & exit /b 1 )
echo  Checking it - this takes a minute ...
for /f "tokens=* delims=" %%h in ('certutil -hashfile "%N%" SHA256 ^| findstr /v ":"') do set "H=%%h" & goto :got
:got
set "H=%H: =%"
if /i "%H%"=="61789bbef24e2eb8c0e8e985881c27015ed169e7bcf7e00e1fbf3f6b8bf4dbdc" ( echo  Perfect - the ISO is complete. You can delete the three .bin parts now. ) else ( echo  Warning: the ISO does not match. Download the parts again. )
echo.
pause
