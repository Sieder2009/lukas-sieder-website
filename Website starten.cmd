@echo off
rem Doppelklick startet die Website. Fenster offen lassen, solange man sie ansehen will.
title Website Lukas Sieder
cd /d "%~dp0"
if not exist node_modules call npm install
call npm start
pause
