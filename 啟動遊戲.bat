@echo off
chcp 65001 >nul
setlocal EnableExtensions
title NEON GRID: Overclock Tycoon
cd /d "%~dp0"

set "PY_EXE="
for %%V in (Python312 Python313 Python311 Python310) do (
  if not defined PY_EXE if exist "%LOCALAPPDATA%\Programs\Python\%%V\python.exe" set "PY_EXE=%LOCALAPPDATA%\Programs\Python\%%V\python.exe"
  if not defined PY_EXE if exist "%USERPROFILE%\AppData\Local\Programs\Python\%%V\python.exe" set "PY_EXE=%USERPROFILE%\AppData\Local\Programs\Python\%%V\python.exe"
)

if not defined PY_EXE (
  for /f "delims=" %%P in ('py -3 -c "import sys; print(sys.executable)" 2^>nul') do call :pick_py "%%P"
)

if not defined PY_EXE (
  for /f "delims=" %%P in ('where python 2^>nul') do call :pick_non_store_py "%%P"
)

if not defined PY_EXE (
  echo [ERROR] Python 3 not found. Please install Python 3.10+.
  pause
  exit /b 1
)

"%PY_EXE%" "%~dp0main.py" %*
set "RC=%ERRORLEVEL%"
if not "%RC%"=="0" (
  echo.
  echo Server exited with code %RC%.
  pause
)
endlocal
exit /b %RC%

:pick_py
if not defined PY_EXE if exist "%~1" set "PY_EXE=%~1"
exit /b 0

:pick_non_store_py
echo "%~1" | findstr /i "WindowsApps" >nul
if errorlevel 1 if not defined PY_EXE if exist "%~1" set "PY_EXE=%~1"
exit /b 0
