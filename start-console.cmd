@echo off
rem Second Spore team console. Double-click to start; close this window to stop.
cd /d "%~dp0"
set "NODEBIN="
where node >nul 2>nul && set "NODEBIN=node"
if not defined NODEBIN if defined NODE_EXE set "NODEBIN=%NODE_EXE%"
if not defined NODEBIN (
  echo.
  echo Node.js is not installed, so the console cannot start.
  echo Install the free LTS version from https://nodejs.org, then double-click this file again.
  echo.
  pause
  exit /b 1
)
start "" cmd /c "timeout /t 3 >nul & start http://127.0.0.1:7700/"
echo Checking for console updates...
git fetch -q origin tools/courier-002 && git checkout -q -B tools/courier-002 origin/tools/courier-002
"%NODEBIN%" courier\server.js
rem Stay open only if something went wrong, so the message can be read. A copy replaced by a newer one just closes.
if errorlevel 1 pause
