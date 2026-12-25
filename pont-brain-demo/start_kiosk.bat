@echo off
REM PONT Brain Powers - Kiosk Launcher (Windows)
REM Double-click to launch in fullscreen kiosk mode

setlocal
cd /d "%~dp0"

REM Try Edge first, then Chrome
set BROWSER=""

if exist "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" (
    set BROWSER="C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
) else if exist "C:\Program Files\Google\Chrome\Application\chrome.exe" (
    set BROWSER="C:\Program Files\Google\Chrome\Application\chrome.exe"
) else if exist "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" (
    set BROWSER="C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
)

if %BROWSER%=="" (
    echo No supported browser found (Edge or Chrome)
    echo Please install Microsoft Edge or Google Chrome
    pause
    exit /b 1
)

echo Starting PONT Brain Powers in kiosk mode...
echo.
echo To exit: Triple-tap the top-right corner 3 times within 1.5 seconds
echo Or press Ctrl+Alt+Q on the keyboard
echo.

%BROWSER% --kiosk --touch-events=enabled --disable-features=TouchpadOverscrollHistoryNavigation "file:///%~dp0index.html"

endlocal
