@echo off
echo Starting PokerMania...

:: Start Backend
echo Starting Backend Server...
start "PokerMania Backend" cmd /k "call venv\Scripts\activate.bat && python backend\manage.py runserver"

:: Start Frontend
echo Starting Frontend Server...
start "PokerMania Frontend" cmd /k "cd frontend && set PATH=C:\Program Files\nodejs;%PATH% && npm run dev"

echo Application started!
echo Backend: http://localhost:8000/api/
echo Frontend: http://localhost:5173/
