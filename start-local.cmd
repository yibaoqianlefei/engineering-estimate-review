@echo off
setlocal
set "STUDY_PYTHON=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe"
if exist "%STUDY_PYTHON%" (
  "%STUDY_PYTHON%" -X utf8 "%~dp0local-server.py"
) else (
  py -3 -X utf8 "%~dp0local-server.py"
)
if errorlevel 1 pause
