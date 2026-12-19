@echo off
cd /d "%~dp0"
if not exist "frontend\dist\index.html" call npm.cmd run build
if errorlevel 1 goto failed
call npm.cmd run api
if errorlevel 1 goto failed
exit /b
:failed
echo Check the error above and README.md.
pause
exit /b 1

//& "C:\Program Files\PostgreSQL\19\bin\pg_ctl.exe" -D .pgdata stop
//npm.cmd run dev