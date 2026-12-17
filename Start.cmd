@echo off
cd /d "%~dp0"
set PORT=4419
set NODE_USE_SYSTEM_CA=1
echo Open http://127.0.0.1:4419/
node --env-file-if-exists=.env server.js
pause
