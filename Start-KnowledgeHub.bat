@echo off
cd /d "H:\Downloads\Kowledge_Management"

start cmd /k "npm run dev:server"
start cmd /k "npm run dev:client"

timeout /t 5 /nobreak >nul

start http://192.168.1.73:5179/ 