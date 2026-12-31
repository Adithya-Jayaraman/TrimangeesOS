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

rem Only if Windows gave the pendrive a NEW drive letter: point the shared pendrive folder at it again.
rem (Nothing else about the machine is changed - your VirtualBox settings stay exactly as you set them.)
"%VBM%" showvminfo "%NAME%" --machinereadable | findstr /i "SharedFolderPath" | findstr /i /l "%~d0" >nul && goto :sharedok
"%VBM%" sharedfolder remove "%NAME%" --name TRIMANGEES >nul 2>&1
"%VBM%" sharedfolder add "%NAME%" --name TRIMANGEES --hostpath "%~d0\." >nul 2>&1
:sharedok

rem Machines made with an older Create-VM.bat have no data disk - offer to add one (it keeps the programs you install)
if exist "%~dp0VM\%NAME%\TrimangeesOS-data.vdi" goto :hasdisk
"%VBM%" showvminfo "%NAME%" --machinereadable | findstr /i "\.vdi" >nul && goto :hasdisk
echo.
echo  This machine has no data disk, so programs you install (Chrome, Windows apps) vanish at shutdown.
choice /c YN /m "  Add a 40 GB data disk now - it only uses the space it needs"
if errorlevel 2 goto :hasdisk
"%VBM%" storagectl "%NAME%" --name SATA --add sata --controller IntelAhci --portcount 1 >nul 2>&1
"%VBM%" createmedium disk --filename "%~dp0VM\%NAME%\TrimangeesOS-data.vdi" --size 40960 --format VDI >nul
"%VBM%" storageattach "%NAME%" --storagectl SATA --port 0 --device 0 --type hdd --medium "%~dp0VM\%NAME%\TrimangeesOS-data.vdi" >nul
:hasdisk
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
