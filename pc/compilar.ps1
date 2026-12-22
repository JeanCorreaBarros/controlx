# Compila ControlX.exe y el instalador. Ejecutar:  powershell -ExecutionPolicy Bypass -File pc\compilar.ps1
$ErrorActionPreference = 'Stop'
$raiz = Split-Path $PSScriptRoot -Parent
$pc = $PSScriptRoot
$sal = Join-Path $raiz 'dist'
New-Item -ItemType Directory -Force $sal | Out-Null

# 1) Icono: el logo de ControlX (pc\controlx.ico)
Copy-Item (Join-Path $pc 'controlx.ico') (Join-Path $sal 'controlx.ico')
# Las páginas del mando y de la consola son las mismas que publica la web
Copy-Item (Join-Path $raiz 'web\mando.html') (Join-Path $sal 'control.html')
Copy-Item (Join-Path $raiz 'web\consola.html') (Join-Path $sal 'consola.html')
Copy-Item (Join-Path $raiz 'web\personajes.js') (Join-Path $sal 'personajes.js')
Copy-Item (Join-Path $pc 'icono.png') (Join-Path $sal 'icono.png')

# 2) Programa
$csc = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
Push-Location $sal
& $csc /nologo /target:winexe /optimize+ /codepage:65001 /out:ControlX.exe /win32icon:controlx.ico `
  /resource:control.html,control.html /resource:icono.png,icono.png /resource:consola.html,consola.html /resource:personajes.js,personajes.js /r:System.Windows.Forms.dll /r:System.Drawing.dll (Join-Path $pc 'ControlPC.cs')
if ($LASTEXITCODE -ne 0) { Pop-Location; throw 'Error al compilar' }
Pop-Location
Write-Host 'OK  dist\ControlX.exe'

# 3) Instalador (IExpress, viene con Windows)
$ins = Join-Path $raiz 'instalador'
# IExpress no acepta rutas con espacios: se arma en una carpeta temporal
$tmp = Join-Path $env:TEMP 'controlx_build'
if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
New-Item -ItemType Directory -Force $tmp | Out-Null
Copy-Item (Join-Path $sal 'ControlX.exe'), (Join-Path $ins 'instalar.cmd'), (Join-Path $ins 'desinstalar.cmd') $tmp
$destino = Join-Path $tmp 'ControlX-Instalador.exe'
$sed = @"
[Version]
Class=IEXPRESS
SEDVersion=3
[Options]
PackagePurpose=InstallApp
ShowInstallProgramWindow=1
HideExtractAnimation=1
UseLongFileName=1
InsideCompressed=0
CAB_FixedSize=0
CAB_ResvCodeSigning=0
RebootMode=N
InstallPrompt=
DisplayLicense=
FinishMessage=
TargetName=$destino
FriendlyName=Instalador de ControlX
AppLaunched=cmd /c instalar.cmd
PostInstallCmd=<None>
AdminQuietInstCmd=
UserQuietInstCmd=
SourceFiles=SourceFiles
[Strings]
FILE0="ControlX.exe"
FILE1="instalar.cmd"
FILE2="desinstalar.cmd"
[SourceFiles]
SourceFiles0=$tmp\
[SourceFiles0]
%FILE0%=
%FILE1%=
%FILE2%=
"@
$sedPath = Join-Path $tmp 'instalador.sed'
Set-Content -Path $sedPath -Value $sed -Encoding ASCII
Start-Process -FilePath "$env:WINDIR\System32\iexpress.exe" -ArgumentList '/N', '/Q', $sedPath -Wait
if (-not (Test-Path $destino)) { throw 'No se creo el instalador' }
Copy-Item $destino (Join-Path $sal 'ControlX-Instalador.exe') -Force
Copy-Item $destino (Join-Path $raiz 'web\ControlX-Instalador.exe') -Force
# Huella SHA-256 para que cualquiera compruebe que el instalador es el original
(Get-FileHash $destino -Algorithm SHA256).Hash | Set-Content -Encoding ascii -NoNewline (Join-Path $raiz 'web\ControlX-Instalador.sha256')
Remove-Item $tmp -Recurse -Force; Remove-Item (Join-Path $sal 'control.html'), (Join-Path $sal 'consola.html'), (Join-Path $sal 'personajes.js'), (Join-Path $sal 'icono.png')
Write-Host 'OK  dist\ControlX-Instalador.exe  (copiado a web\)'
