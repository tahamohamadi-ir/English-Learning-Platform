@echo off
cd /d "%~dp0"
.venv\Scripts\python.exe backend\launch.py
if errorlevel 1 pause
