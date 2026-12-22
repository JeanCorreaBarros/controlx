# Compila ControlX.exe y el instalador. Ejecutar:  powershell -ExecutionPolicy Bypass -File pc\compilar.ps1
$ErrorActionPreference = 'Stop'
$raiz = Split-Path $PSScriptRoot -Parent
$pc = $PSScriptRoot
$sal = Join-Path $raiz 'dist'
New-Item -ItemType Directory -Force $sal | Out-Null

# 1) Icono (mando blanco sobre fondo azul)
Add-Type -AssemblyName System.Drawing
$ico = Join-Path $sal 'controlx.ico'
$bmp = New-Object System.Drawing.Bitmap 64, 64
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = 'AntiAlias'
$g.Clear([System.Drawing.Color]::Transparent)
$fondo = New-Object System.Drawing.Drawing2D.GraphicsPath
$r = 14
$fondo.AddArc(0, 0, $r*2, $r*2, 180, 90); $fondo.AddArc(64-$r*2, 0, $r*2, $r*2, 270, 90)
$fondo.AddArc(64-$r*2, 64-$r*2, $r*2, $r*2, 0, 90); $fondo.AddArc(0, 64-$r*2, $r*2, $r*2, 90, 90); $fondo.CloseFigure()
$g.FillPath((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(59,130,246))), $fondo)
$blanco = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)
$azul = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(59,130,246))
$g.FillEllipse($blanco, 8, 20, 22, 26); $g.FillEllipse($blanco, 34, 20, 22, 26); $g.FillRectangle($blanco, 18, 20, 28, 18)
$g.FillRectangle($azul, 15, 30, 10, 3); $g.FillRectangle($azul, 18.5, 26.5, 3, 10)
$g.FillEllipse($azul, 42, 26, 5, 5); $g.FillEllipse($azul, 46, 31, 5, 5)
$g.Dispose()
$png = New-Object System.IO.MemoryStream
$bmp.Save($png, [System.Drawing.Imaging.ImageFormat]::Png)
$pb = $png.ToArray()
$fs = [System.IO.File]::Create($ico); $w = New-Object System.IO.BinaryWriter $fs
$w.Write([uint16]0); $w.Write([uint16]1); $w.Write([uint16]1)
$w.Write([byte]64); $w.Write([byte]64); $w.Write([byte]0); $w.Write([byte]0)
$w.Write([uint16]1); $w.Write([uint16]32); $w.Write([uint32]$pb.Length); $w.Write([uint32]22)
$w.Write($pb); $w.Close()
Copy-Item (Join-Path $pc 'control.html') (Join-Path $sal 'control.html')

# 2) Programa
$csc = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
Push-Location $sal
& $csc /nologo /target:winexe /optimize+ /codepage:65001 /out:ControlX.exe /win32icon:controlx.ico `
  /resource:control.html,control.html /r:System.Windows.Forms.dll /r:System.Drawing.dll (Join-Path $pc 'ControlPC.cs')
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
Remove-Item $tmp -Recurse -Force; Remove-Item (Join-Path $sal 'control.html')
Write-Host 'OK  dist\ControlX-Instalador.exe  (copiado a web\)'
