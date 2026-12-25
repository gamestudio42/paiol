@echo off
rem Builds the version that installs on a PC (folder _pc) and the one for the site (folder _site). Sends nothing.
cd /d "%~dp0"
call pnpm install --prefer-offline || goto :fail
call pnpm typecheck || goto :fail
call pnpm site || goto :fail
call pnpm run pc || goto :fail
echo.
echo Pronto. O instalador esta em _pc\Paiol
start "" "%~dp0_pc\Paiol"
goto :eof
:fail
echo Falhou. Veja a mensagem acima.
pause
