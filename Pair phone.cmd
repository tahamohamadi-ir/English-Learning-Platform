@echo off
cd /d "%~dp0"
.venv\Scripts\python.exe backend\launch.py --lan
if errorlevel 1 pause
