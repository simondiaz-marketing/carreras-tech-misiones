@echo off
title Gestor local - Carreras Tech Misiones
cd /d "%~dp0"
echo Iniciando el gestor local en http://localhost:4322
echo Cerra esta ventana o pulsa Ctrl+C para detenerlo.
node scripts\admin-server.mjs
pause
