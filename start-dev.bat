@echo off
REM Voice AI Agent - Local Development Startup (No Docker Required)

echo.
echo ====================================
echo Voice AI Agent - Development Mode
echo ====================================
echo.

echo Step 1: Checking Node.js...
node --version >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js not found
    pause
    exit /b 1
)
echo [OK] Node.js found

echo.
echo Step 2: Building TypeScript...
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Build failed
    pause
    exit /b 1
)
echo [OK] Build successful

echo.
echo Step 3: Starting Express Server...
echo.
echo =================================
echo Server running at: http://localhost:8000
echo API Docs at: http://localhost:8000/docs
echo WebSocket: ws://localhost:8000/voice/{patientId}
echo =================================
echo.
echo Press Ctrl+C to stop the server
echo.

node dist/main.js
