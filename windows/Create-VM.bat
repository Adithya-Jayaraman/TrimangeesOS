@echo off
title TrimangeesOS Max - create the VirtualBox machine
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

echo.
echo  =====  TrimangeesOS Max - VirtualBox setup  =====
echo.
if not defined ISO ( echo  Put the TrimangeesOS-Max ISO file in this folder first: & echo  %~dp0 & echo. & pause & exit /b 1 )
"%VBM%" showvminfo "%NAME%" >nul 2>&1 && ( echo  The machine already exists. Just use Start-TrimangeesOS-Max.bat & echo. & pause & exit /b 0 )

echo  ISO:      %ISO%
echo  Machine:  %~dp0VM   (on your pendrive, nothing goes on C: or D:)
echo  Files:    %~d0\TrimangeesOS-Max   (your Desktop, Documents, apps, updates)
echo.

"%VBM%" createvm --name "%NAME%" --ostype Ubuntu_64 --basefolder "%~dp0VM" --register || goto :fail
"%VBM%" modifyvm "%NAME%" --memory 4096 --cpus 2 --ioapic on --vram 128 --graphicscontroller vmsvga --nic1 nat --mouse usbtablet --keyboard ps2 --rtc-use-utc on --boot1 dvd --boot2 none --boot3 none --boot4 none || goto :fail
"%VBM%" modifyvm "%NAME%" --accelerate-3d on >nul 2>&1 || "%VBM%" modifyvm "%NAME%" --accelerate3d on >nul 2>&1
rem sound (VirtualBox 7 and 6 use different switches, try both)
"%VBM%" modifyvm "%NAME%" --audio-enabled on --audio-controller hda --audio-out on >nul 2>&1 || "%VBM%" modifyvm "%NAME%" --audio dsound --audiocontroller hda --audioout on >nul 2>&1
"%VBM%" modifyvm "%NAME%" --clipboard-mode bidirectional >nul 2>&1
"%VBM%" storagectl "%NAME%" --name IDE --add ide || goto :fail
"%VBM%" storageattach "%NAME%" --storagectl IDE --port 0 --device 0 --type dvddrive --medium "%ISO%" || goto :fail
rem the data disk: Chrome, Windows programs and everything you install are kept here (it grows as needed, up to 40 GB)
"%VBM%" storagectl "%NAME%" --name SATA --add sata --controller IntelAhci --portcount 1 || goto :fail
"%VBM%" createmedium disk --filename "%~dp0VM\%NAME%\TrimangeesOS-data.vdi" --size 40960 --format VDI || goto :fail
"%VBM%" storageattach "%NAME%" --storagectl SATA --port 0 --device 0 --type hdd --medium "%~dp0VM\%NAME%\TrimangeesOS-data.vdi" || goto :fail
rem share the whole pendrive with the VM as "TRIMANGEES" (TrimangeesOS Max saves into TrimangeesOS-Max\ on it)
"%VBM%" sharedfolder add "%NAME%" --name TRIMANGEES --hostpath "%~d0\." || goto :fail
if not exist "%~d0\TrimangeesOS-Max" mkdir "%~d0\TrimangeesOS-Max"

echo.
echo  All set!  Double-click Start-TrimangeesOS-Max.bat to start it.
echo.
pause
exit /b 0
:fail
echo.
echo  Something went wrong (see the message above). Take a screenshot and ask Claude for help.
pause
exit /b 1
