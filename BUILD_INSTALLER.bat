@echo off
rem ============================================================================
rem  OsteoAtlas : BUILD_INSTALLER.bat
rem  Builds the installer (.exe) and the portable (.exe) on Windows 10 22H2 / 11 (x64).
rem  Plain, readable script: no encoded commands, no hidden downloads.
rem  Network use (all from official sources):
rem    - winget (only if Node.js is missing) installs OpenJS.NodeJS.LTS
rem    - npm downloads packages from the npm registry
rem    - the electron and electron-builder packages fetch their official binaries from GitHub releases
rem    - creativecommons.org and raw.githubusercontent.com: official license texts (npm run fetch-licenses, optional)
rem  The app itself never uses the network. No tokens or secrets are used by this script.
rem  Everything that happens is written to build.log in this folder.
rem ============================================================================
setlocal EnableExtensions EnableDelayedExpansion

rem --- Work from the folder that contains this script
cd /d "%~dp0"
set "LOG=%~dp0build.log"
set "FAILSTEP="

> "%LOG%" echo ===== BUILD START %DATE% %TIME% =====
call :say "============================================================"
call :say " OsteoAtlas : installer build"
call :say " Full log: %LOG%"
call :say "============================================================"

rem ---------------------------------------------------------------------------
rem STEP 1: pre-flight checks
rem ---------------------------------------------------------------------------
call :say "[1/9] Pre-flight checks..."

rem 1a. 64-bit Windows required
set "ARCH=%PROCESSOR_ARCHITECTURE%"
if /i "%PROCESSOR_ARCHITEW6432%"=="AMD64" set "ARCH=AMD64"
if /i not "%ARCH%"=="AMD64" (
  set "FAILSTEP=Pre-flight: this build needs 64-bit Windows (x64)."
  goto :fail
)

rem 1b. Windows version: build 19045 (Windows 10 22H2) or newer; Windows 11 is 22000 or newer
set "WINBUILD="
for /f "usebackq" %%b in (`powershell -NoProfile -Command "[Environment]::OSVersion.Version.Build"`) do set "WINBUILD=%%b"
if not defined WINBUILD (
  set "FAILSTEP=Pre-flight: could not read the Windows build number."
  goto :fail
)
if %WINBUILD% LSS 19045 (
  set "FAILSTEP=Pre-flight: Windows build %WINBUILD% is too old. Windows 10 22H2 or Windows 11 is required."
  goto :fail
)
call :say "      Windows build %WINBUILD% - OK"

rem 1c. Free disk space on this drive: at least 5 GB (3D models and build output are large)
set "BUILD_DRIVE=%~d0"
set "BUILD_DRIVE=%BUILD_DRIVE::=%"
set "FREEGB="
for /f "usebackq tokens=1 delims=.," %%f in (`powershell -NoProfile -Command "$d = Get-PSDrive -Name $env:BUILD_DRIVE; $d.Free / 1GB"`) do set "FREEGB=%%f"
if not defined FREEGB (
  set "FAILSTEP=Pre-flight: could not read free disk space. Run this script from a local drive, not a network path."
  goto :fail
)
if %FREEGB% LSS 5 (
  set "FAILSTEP=Pre-flight: only %FREEGB% GB free on drive %BUILD_DRIVE%. At least 5 GB is required."
  goto :fail
)
call :say "      Free space on %BUILD_DRIVE%: %FREEGB% GB - OK"

rem 1d. winget (only needed when Node.js has to be installed)
set "HAVE_WINGET=0"
where winget >nul 2>&1
if not errorlevel 1 set "HAVE_WINGET=1"

rem ---------------------------------------------------------------------------
rem STEP 2: Node.js LTS
rem ---------------------------------------------------------------------------
call :say "[2/9] Checking Node.js..."
set "NODEMAJOR=0"
where node >nul 2>&1
if not errorlevel 1 (
  for /f "tokens=1 delims=v." %%a in ('node --version') do set "NODEMAJOR=%%a"
)
if %NODEMAJOR% GEQ 20 goto :node_ok

if "%HAVE_WINGET%"=="0" (
  set "FAILSTEP=Node.js 20 or newer is missing and winget is not available. Install App Installer from the Microsoft Store, or install Node.js LTS from https://nodejs.org, then run this script again."
  goto :fail
)
call :say "      Node.js not found. Installing Node.js LTS with winget (silent)..."
winget install --id OpenJS.NodeJS.LTS -e --silent --accept-package-agreements --accept-source-agreements >> "%LOG%" 2>&1
rem The current window does not know the new PATH yet, so add the default install folder for this session.
if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
where node >nul 2>&1
if errorlevel 1 (
  set "FAILSTEP=Node.js was installed but is not yet on PATH. Close this window and run BUILD_INSTALLER.bat again."
  goto :fail
)
:node_ok
for /f "delims=" %%v in ('node --version') do set "NODEVER=%%v"
call :say "      Node.js %NODEVER% - OK"

rem ---------------------------------------------------------------------------
rem STEP 3: dependencies from the npm registry
rem ---------------------------------------------------------------------------
call :say "[3/9] Installing dependencies (npm registry). This can take several minutes..."
if exist package-lock.json (
  call npm ci >> "%LOG%" 2>&1
) else (
  call :say "      No package-lock.json found: running npm install, which creates it. Keep that file."
  call npm install >> "%LOG%" 2>&1
)
if errorlevel 1 (
  set "FAILSTEP=npm could not install the dependencies."
  goto :fail
)

rem Newer npm versions can skip install scripts; Electron needs its own to download the binary from the official GitHub release.
if not exist "node_modules\electron\dist\electron.exe" (
  call :say "      The Electron binary is missing, so npm did not run its install script. Downloading it now..."
  call node node_modules\electron\install.js >> "%LOG%" 2>&1
  if errorlevel 1 (
    set "FAILSTEP=Downloading the Electron binary failed. See build.log."
    goto :fail
  )
)

rem ---------------------------------------------------------------------------
rem STEP 4: generate icon and copy offline decoders
rem ---------------------------------------------------------------------------
call :say "[4/9] Generating the multi-size icon and copying offline decoders..."
call npm run generate-icon >> "%LOG%" 2>&1
if errorlevel 1 (
  set "FAILSTEP=Icon generation failed."
  goto :fail
)
call npm run copy-decoders >> "%LOG%" 2>&1
if errorlevel 1 (
  set "FAILSTEP=Copying the Draco/Basis decoders failed."
  goto :fail
)

call :say "      Downloading official license texts (optional, build time only)..."
call npm run fetch-licenses >> "%LOG%" 2>&1
if errorlevel 1 call :say "      WARNING: license download failed; link files are used instead. See build.log."
call :say "      Collecting credits and third-party licenses..."
call npm run generate-legal >> "%LOG%" 2>&1
if errorlevel 1 (
  set "FAILSTEP=Collecting the credits and licenses failed. See build.log."
  goto :fail
)

rem ---------------------------------------------------------------------------
rem STEP 5: the Z-Anatomy export and the data generated from it
rem ---------------------------------------------------------------------------
call :say "[5/9] 3D model: the Z-Anatomy export in models\z-anatomy ..."
set "ZA=%~dp0models\z-anatomy"
set "ZMISSING="
for %%F in (skeleton.glb joints.glb muscles.glb vessels.glb lymphoid.glb nerves.glb organs.glb structures.json translations.csv definitions.json landmarks.json) do if not exist "%ZA%\%%F" set "ZMISSING=%%F"
if defined ZMISSING (
  call :say ""
  call :say "  The Z-Anatomy export is incomplete: %ZMISSING% (and maybe more) is missing in:"
  call :say "    %ZA%"
  call :say "  Export the files from the Z-Anatomy Blender file (README.md, section The 3D model)"
  call :say "  and copy ALL of them into that folder, then run this file again."
  set "FAILSTEP=Z-Anatomy export files missing. See the message above."
  goto :fail
)
if not exist "%ZA%\joints-tree.json" call :say "  NOTE: joints-tree.json is missing, so no joint entries are made (README: More from the Z-Anatomy file)."
if not exist "%ZA%\insertions.glb" call :say "  NOTE: insertions.glb is missing, so the Muscle attachments layer stays empty."
if not exist "%ZA%\regions.glb" call :say "  NOTE: regions.glb is missing, so the Regions layer stays empty."
if not exist "%ZA%\reference.glb" call :say "  NOTE: reference.glb is missing, so the Reference layer stays empty."
call :say "      Anatomy Standard term lists (one time, needs internet, optional)..."
node scripts/fetch-anatomy-standard.mjs --if-missing >> "%LOG%" 2>&1
call npm run build-data >> "%LOG%" 2>&1
if errorlevel 1 (
  set "FAILSTEP=Generating the data from the Z-Anatomy export failed. See build.log."
  goto :fail
)
call :say "      Data generated. Report: models\z-anatomy\data-report.md"
:models_done

rem ---------------------------------------------------------------------------
rem STEP 6: data validation and name rule check
rem ---------------------------------------------------------------------------
call :say "[6/9] Validating anatomy data, running viewer logic tests, checking the app name rule..."
call npm run validate-data >> "%LOG%" 2>&1
if errorlevel 1 (
  set "FAILSTEP=Data validation failed. See build.log for the ERROR lines."
  goto :fail
)
call npm run test-logic >> "%LOG%" 2>&1
if errorlevel 1 (
  set "FAILSTEP=Viewer logic tests failed. See build.log."
  goto :fail
)
call npm run check-name >> "%LOG%" 2>&1
if errorlevel 1 (
  set "FAILSTEP=App name check failed. See build.log."
  goto :fail
)
call npm run check-imports >> "%LOG%" 2>&1
if errorlevel 1 (
  set "FAILSTEP=Import consistency check failed. See build.log."
  goto :fail
)
call npm run check-secrets >> "%LOG%" 2>&1
if errorlevel 1 (
  set "FAILSTEP=Secret check failed: a token or key was found where it must not be. See build.log."
  goto :fail
)

rem ---------------------------------------------------------------------------
rem STEP 7: type check and build, then installer + portable
rem ---------------------------------------------------------------------------
call :say "[7/9] Type check, build, and packaging (installer + portable)..."
call npm run dist >> "%LOG%" 2>&1
if errorlevel 1 (
  set "FAILSTEP=Build or packaging failed. See build.log."
  goto :fail
)

rem ---------------------------------------------------------------------------
rem STEP 8: smoke test of the built app
rem ---------------------------------------------------------------------------
call :say "[8/9] Smoke test: skipped (run it by hand with: npm run smoke-test)."
set "SMOKE=skipped"

rem ---------------------------------------------------------------------------
rem STEP 9: done - show the output folder
rem ---------------------------------------------------------------------------
call :say "[9/9] Done. Smoke test: %SMOKE%"
call :say ""
call :say "Output folder: %~dp0release"
dir /b "%~dp0release\*.exe" >> "%LOG%" 2>&1
dir /b "%~dp0release\*.exe"
>> "%LOG%" echo ===== BUILD SUCCESS %DATE% %TIME% =====
start "" explorer "%~dp0release"
echo.
pause
exit /b 0

rem ---------------------------------------------------------------------------
rem Failure handler: shows the message and where the log is
rem ---------------------------------------------------------------------------
:fail
echo.
echo ************************************************************
echo  BUILD FAILED
echo  %FAILSTEP%
echo  Details: %LOG%
echo  Paste the last 60 lines of build.log when asking for help.
echo ************************************************************
>> "%LOG%" echo ===== BUILD FAILED: %FAILSTEP% =====
pause
exit /b 1

rem ---------------------------------------------------------------------------
rem Subroutine: print a message and append it to the log
rem ---------------------------------------------------------------------------
:say
echo.%~1
>> "%LOG%" echo.%~1
exit /b 0
