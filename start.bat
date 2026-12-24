@echo off
echo ========================================================
echo   KHOI DONG DU AN: SPORTBOOK (SPRING BOOT + REACT)
echo ========================================================
echo [0/2] Dam bao SQL Server Docker (sportbook-sqlserver) dang chay...
docker compose -f "%~dp0docker-compose.yml" up -d
echo [1/2] Dang khoi dong Backend (Spring Boot)...
start cmd /k "cd /d %~dp0backend && mvn spring-boot:run"
echo [2/2] Dang khoi dong Frontend (React + Vite)...
start cmd /k "cd /d %~dp0frontend && npm run dev"
echo Da gui lenh khoi dong! Hay doi giay lat...
echo Frontend: http://localhost:5173
echo Backend Swagger: http://localhost:8080/swagger-ui.html
pause
