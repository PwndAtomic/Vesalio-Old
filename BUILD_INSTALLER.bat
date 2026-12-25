@echo off
rem Builds the Windows installer and the portable app of Vesalio into the folder release.
rem The app is the same build as the website, packed with a small Electron shell (desktop\main.cjs).
setlocal
title Vesalio - build the Windows app
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install it first: winget install OpenJS.NodeJS.LTS
  pause
  exit /b 1
)
call npm install
if errorlevel 1 goto fail
call npm run dist
if errorlevel 1 goto fail
start "" release
exit /b 0
:fail
echo The build failed. Read the messages above.
pause
exit /b 1
