@echo off
cd /d "%~dp0"
echo Open http://127.0.0.1:3002 after the server starts.
node preview.cjs
pause
