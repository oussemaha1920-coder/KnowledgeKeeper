@echo off
rem Double-click this file to start KnowledgeKeeper
title KnowledgeKeeper
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  echo The folder .venv is missing. This file must be in the project folder.
  pause
  exit /b 1
)
".venv\Scripts\python.exe" start.py
if errorlevel 1 pause
