@echo off
cd /d "%~dp0"
.venv\Scripts\python.exe launch.py --lan
if errorlevel 1 pause
