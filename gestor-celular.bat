@echo off
title Gestor para celular - Carreras Tech Misiones
cd /d "%~dp0"
echo Modo celular: anota la direccion que aparece abajo y abrila en tu telefono.
echo Solo funciona en tu red privada (mismo WiFi o Tailscale). Cerra al terminar.
node scripts\admin-server.mjs --lan
pause
