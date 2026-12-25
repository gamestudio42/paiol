@echo off
rem Opens the game in the browser: double-click this file.
cd /d "%~dp0"
echo Conferindo os pacotes...
call pnpm install --prefer-offline || goto :fail
echo Paiol: abrindo http://localhost:5342  (feche esta janela para parar)
call pnpm --filter @paiol/game exec vite --open
goto :eof
:fail
echo Falhou. Veja a mensagem acima.
pause
