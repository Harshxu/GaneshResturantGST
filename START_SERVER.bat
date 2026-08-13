@echo off
title Ganesh Bhojanalay - Billing Server
color 0A

echo.
echo  =====================================
echo    GANESH BHOJANALAY BILLING SYSTEM
echo  =====================================
echo.

:: Kill anything already on port 3000
echo  Clearing port 3000...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000.*LISTENING" 2^>nul') do (
    taskkill /PID %%a /F >nul 2>&1
)

timeout /t 2 /nobreak >nul

:: Start the server
echo  Starting server...
echo  Open browser at: http://localhost:3000
echo.
cd /d "%~dp0backend"
node server.js

pause
