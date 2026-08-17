@echo off
title Medix - Build Installer
echo Building Medix Diagnostic Lab Installer...
echo.
call cmd /c npm run build
python build_installer.py
echo.
pause
