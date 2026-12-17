@echo off
setlocal
cd /d "%~dp0"
title Helmet Zone by Malath
where node.exe >nul 2>nul
if errorlevel 1 goto neednode
node -e "const [major,minor]=process.versions.node.split('.').map(Number); process.exit(major>=24 || (major===22 && minor>=14)?0:1)"
if errorlevel 1 goto neednode
echo Preparing Helmet Zone for local use...
if not exist "node_modules\.bin\vite.cmd" (
  call npm ci --no-audit --no-fund
  if errorlevel 1 goto failed
)
call npm run build
if errorlevel 1 goto failed
node launch-local.js
if errorlevel 1 goto failed
exit /b 0

:neednode
echo Install Node.js 24 from https://nodejs.org/ and then open this file again.
pause
exit /b 1

:failed
echo Helmet Zone could not start. Please check the message above.
pause
exit /b 1
