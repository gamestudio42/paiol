# Installs Paiol for the person using this computer: no internet, no administrator.
# What the player builds is in the folder "terreno", which this file never touches: installing again keeps it.
$ErrorActionPreference = 'Stop'
$home42 = Join-Path $env:LOCALAPPDATA 'Paiol'
$game = Join-Path $home42 'jogo'
$source = Join-Path $PSScriptRoot 'jogo'

# Always the same order, because each browser keeps its own copy of what was built.
$browser = @(
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
) | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if (-not $browser) { throw 'O Paiol precisa do Microsoft Edge ou do Google Chrome, e nenhum dos dois foi encontrado.' }

if (-not (Test-Path -LiteralPath (Join-Path $source 'index.html'))) { throw 'A pasta "jogo" precisa ficar ao lado deste instalador. Se veio em um zip, extraia tudo antes.' }
New-Item -ItemType Directory -Force -Path $home42 | Out-Null
if (Test-Path -LiteralPath $game) { Remove-Item -LiteralPath $game -Recurse -Force }
Copy-Item -LiteralPath $source -Destination $game -Recurse

# The shortcuts open this small file, not the browser: Edge rewrites the shortcuts that point to it and cuts long ones.
# A profile of its own keeps the place apart from the browsing history, and lets Paiol alone ask for the stronger
# graphics card. The sync and sign-in switches keep Edge from asking about accounts over the game.
# In a .cmd file each percent sign is written twice. LOCALAPPDATA stays as a name, so accents never enter the file.
$address = ([uri](Join-Path $game 'index.html')).AbsoluteUri.Replace('%', '%%')
$program = $browser.Replace($env:LOCALAPPDATA, '%LOCALAPPDATA%')
$opener = Join-Path $home42 'abrir.cmd'
Set-Content -LiteralPath $opener -Encoding Ascii -Value @(
  '@echo off'
  "start `"`" /max `"$program`" --app=`"$address`" --user-data-dir=`"%LOCALAPPDATA%\Paiol\terreno`" --force_high_performance_gpu --no-first-run --no-default-browser-check --disable-sync --allow-browser-signin=false --disable-features=msImplicitSignin --start-maximized"
)

$shell = New-Object -ComObject WScript.Shell
foreach ($folder in [Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs')) {
  $link = $shell.CreateShortcut((Join-Path $folder 'Paiol.lnk'))
  $link.TargetPath = $opener
  $link.Arguments = ''
  $link.WindowStyle = 7
  $link.WorkingDirectory = $home42
  $link.IconLocation = (Join-Path $game 'paiol.ico') + ',0'
  $link.Description = 'Paiol, de Game Studio 42'
  $link.Save()
}
Write-Host ''
Write-Host 'Pronto. O Paiol está na área de trabalho e no menu Iniciar.'
Start-Process -FilePath (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Paiol.lnk')
