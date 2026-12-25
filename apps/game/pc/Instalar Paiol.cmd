@echo off
chcp 65001 >nul
title Paiol
if not exist "%~dp0install.ps1" goto :zip
if not exist "%~dp0jogo\index.html" goto :zip
echo Instalando o Paiol...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1"
if not "%errorlevel%"=="0" goto :fail
timeout /t 4 >nul
exit /b 0
:zip
echo Extraia o zip inteiro antes: clique nele com o botao direito e escolha "Extrair tudo".
echo Depois abra a pasta extraida e clique de novo em "Instalar Paiol".
pause
exit /b 1
:fail
echo.
echo Nao deu certo. A mensagem acima diz o motivo.
pause
exit /b 1
