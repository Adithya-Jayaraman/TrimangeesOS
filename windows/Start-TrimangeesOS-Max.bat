@echo off
title Starting TrimangeesOS Max
cd /d "%~dp0"
set "NAME=TrimangeesOS Max"
set "ISO="
for %%f in ("%~dp0TrimangeesOS-Max*.iso") do set "ISO=%%~ff"
rem ---- find VirtualBox wherever it is installed ----
set "VBM="
if defined VBOX_MSI_INSTALL_PATH if exist "%VBOX_MSI_INSTALL_PATH%VBoxManage.exe" set "VBM=%VBOX_MSI_INSTALL_PATH%VBoxManage.exe"
if not defined VBM if defined VBOX_MSI_INSTALL_PATH if exist "%VBOX_MSI_INSTALL_PATH%\VBoxManage.exe" set "VBM=%VBOX_MSI_INSTALL_PATH%\VBoxManage.exe"
if not defined VBM if defined VBOX_INSTALL_PATH if exist "%VBOX_INSTALL_PATH%\VBoxManage.exe" set "VBM=%VBOX_INSTALL_PATH%\VBoxManage.exe"
if not defined VBM for /f "tokens=2,*" %%a in ('reg query "HKLM\SOFTWARE\Oracle\VirtualBox" /v InstallDir 2^>nul ^| findstr /i InstallDir') do if exist "%%bVBoxManage.exe" set "VBM=%%bVBoxManage.exe"
if not defined VBM for /f "tokens=2,*" %%a in ('reg query "HKLM\SOFTWARE\WOW6432Node\Oracle\VirtualBox" /v InstallDir 2^>nul ^| findstr /i InstallDir') do if exist "%%bVBoxManage.exe" set "VBM=%%bVBoxManage.exe"
if not defined VBM if defined ProgramW6432 if exist "%ProgramW6432%\Oracle\VirtualBox\VBoxManage.exe" set "VBM=%ProgramW6432%\Oracle\VirtualBox\VBoxManage.exe"
if not defined VBM if exist "%ProgramFiles%\Oracle\VirtualBox\VBoxManage.exe" set "VBM=%ProgramFiles%\Oracle\VirtualBox\VBoxManage.exe"
if not defined VBM if exist "%ProgramFiles(x86)%\Oracle\VirtualBox\VBoxManage.exe" set "VBM=%ProgramFiles(x86)%\Oracle\VirtualBox\VBoxManage.exe"
if not defined VBM for %%d in (C D E F G) do if not defined VBM if exist "%%d:\Program Files\Oracle\VirtualBox\VBoxManage.exe" set "VBM=%%d:\Program Files\Oracle\VirtualBox\VBoxManage.exe"
if not defined VBM for /f "delims=" %%p in ('where VBoxManage.exe 2^>nul') do if not defined VBM set "VBM=%%p"
if not defined VBM if exist "%~dp0VBoxManage-path.txt" for /f "usebackq delims=" %%p in ("%~dp0VBoxManage-path.txt") do if exist "%%~p" set "VBM=%%~p"
if not defined VBM (
  echo.
  echo  Could not find VirtualBox on this PC.
  echo  If it IS installed: find the file VBoxManage.exe in your VirtualBox folder,
  echo  then make a text file next to this .bat called  VBoxManage-path.txt
  echo  containing its full path, for example:  D:\Apps\VirtualBox\VBoxManage.exe
  echo.
  pause & exit /b 1
)
echo  VirtualBox: %VBM%

rem If Windows gave the pendrive a new drive letter, VirtualBox loses the machine - find it again.
for /f "tokens=2 delims={}" %%u in ('""%VBM%" list vms ^| findstr /c:"<inaccessible>""') do "%VBM%" unregistervm %%u >nul 2>&1
"%VBM%" showvminfo "%NAME%" >nul 2>&1 || "%VBM%" registervm "%~dp0VM\%NAME%\%NAME%.vbox" >nul 2>&1
"%VBM%" showvminfo "%NAME%" >nul 2>&1 || ( echo Run Create-VM.bat first. & pause & exit /b 1 )

rem Always point the shared folder and the ISO at this pendrive's current letter (and the newest ISO here)
"%VBM%" sharedfolder remove "%NAME%" --name TRIMANGEES >nul 2>&1
"%VBM%" sharedfolder add "%NAME%" --name TRIMANGEES --hostpath "%~d0\." >nul 2>&1
if defined ISO "%VBM%" storageattach "%NAME%" --storagectl IDE --port 0 --device 0 --type dvddrive --medium "%ISO%" >nul 2>&1

rem Machines made with an older Create-VM.bat have no data disk yet - add one (it keeps the programs you install)
if not exist "%~dp0VM\%NAME%\TrimangeesOS-data.vdi" (
  echo Adding the data disk - one time only...
  "%VBM%" storagectl "%NAME%" --name SATA --add sata --controller IntelAhci --portcount 1 >nul 2>&1
  "%VBM%" createmedium disk --filename "%~dp0VM\%NAME%\TrimangeesOS-data.vdi" --size 40960 --format VDI >nul
  "%VBM%" storageattach "%NAME%" --storagectl SATA --port 0 --device 0 --type hdd --medium "%~dp0VM\%NAME%\TrimangeesOS-data.vdi" >nul
)
rem Best settings for this PC: 3D graphics, half the processor cores (2 to 8), more memory on big PCs.
rem (Only works while the machine is switched off - otherwise these quietly do nothing.)
set /a "CPUS=%NUMBER_OF_PROCESSORS%/2"
if %CPUS% LSS 2 set "CPUS=2"
if %CPUS% GTR 8 set "CPUS=8"
set "RAMGB=8"
for /f %%m in ('powershell -NoProfile -Command "[math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory/1GB)" 2^>nul') do set "RAMGB=%%m"
set "MEM=4096"
if %RAMGB% GEQ 12 set "MEM=5120"
if %RAMGB% GEQ 16 set "MEM=6144"
"%VBM%" modifyvm "%NAME%" --cpus %CPUS% --memory %MEM% --vram 128 --graphicscontroller vmsvga >nul 2>&1
"%VBM%" modifyvm "%NAME%" --accelerate-3d on >nul 2>&1 || "%VBM%" modifyvm "%NAME%" --accelerate3d on >nul 2>&1
echo  Starting TrimangeesOS Max...
set "LOG=%~dp0start-log.txt"
> "%LOG%" echo TrimangeesOS Max start log
>> "%LOG%" echo VirtualBox: %VBM%
>> "%LOG%" echo ISO: %ISO%
"%VBM%" --version >> "%LOG%" 2>&1
"%VBM%" startvm "%NAME%" --type gui >> "%LOG%" 2>&1
if errorlevel 1 goto :startfail
echo  Started. The TrimangeesOS window should appear in a few seconds.
echo  If you cannot see it, look on the taskbar for VirtualBox, or check your other screen.
echo.
echo  The very first start shows a black screen for 1-2 minutes and restarts once by itself.
echo  That is normal - it is setting up your data disk. After that it starts much faster.
timeout /t 15 >nul
exit /b 0

:startfail
"%VBM%" showvminfo "%NAME%" --machinereadable >> "%LOG%" 2>&1
cls
echo.
echo  =====  VirtualBox could not start TrimangeesOS Max  =====
echo.
type "%LOG%" | findstr /i /c:"error" /c:"VERR_" /c:"failed" /c:"not" /c:"cannot"
echo.
echo  Common reasons:
echo   * VT-x or AMD-V is disabled, or VERR_VMX / VERR_SVM:
echo       turn on Virtualization in the PC's BIOS. Also try turning OFF
echo       Windows Security - Device security - Core isolation - Memory integrity, then restart.
echo   * "is already locked" or "already running": the machine is already open.
echo       Look for the VirtualBox window on the taskbar, or open VirtualBox and close it.
echo   * "medium" or "inaccessible": run Create-VM.bat again from THIS folder.
echo.
echo  The full message is saved in start-log.txt in this folder.
echo  Send a photo of this window to Claude if you are stuck.
echo.
pause
exit /b 1
