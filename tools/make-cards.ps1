<#
  Builds data/cards/<name>.jpg (max 480px long side) from the photos in data/photos.
  The draw carousel shows photos at roughly 300px, so it loads these instead of the 1000px photos:
  about a third of the size, which keeps the carousel from showing blank cards on slow connections.
  convert-photos.ps1 runs this automatically at the end; you can also run it on its own.
#>
param(
  [string]$Project = '',
  [int]$CardSide = 480,
  [int]$CardQuality = 74
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
if (-not $Project) { $Project = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path) }
$photosDir = Join-Path $Project 'data\photos'
$cardsDir  = Join-Path $Project 'data\cards'
if (Test-Path -LiteralPath $cardsDir) { Get-ChildItem -LiteralPath $cardsDir -File | Remove-Item -Force }
else { New-Item -ItemType Directory -Path $cardsDir | Out-Null }

$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$params = New-Object System.Drawing.Imaging.EncoderParameters(1)
$params.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]$CardQuality)

$n = 0
foreach ($f in (Get-ChildItem -LiteralPath $photosDir -File | Sort-Object Name)) {
  $bytes = [IO.File]::ReadAllBytes($f.FullName)
  $ms = New-Object IO.MemoryStream(, $bytes)
  $src = [System.Drawing.Image]::FromStream($ms)
  try {
    $scale = [Math]::Min(1.0, $CardSide / [double][Math]::Max($src.Width, $src.Height))
    $w = [int][Math]::Max(1, [Math]::Round($src.Width * $scale)); $h = [int][Math]::Max(1, [Math]::Round($src.Height * $scale))
    $dst = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
    $g = [System.Drawing.Graphics]::FromImage($dst)
    $g.Clear([System.Drawing.Color]::White)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.DrawImage($src, 0, 0, $w, $h); $g.Dispose()
    $dst.Save((Join-Path $cardsDir $f.Name), $codec, $params); $dst.Dispose()
    $n++
  } finally { $src.Dispose(); $ms.Dispose() }
}
$mb = (Get-ChildItem -LiteralPath $cardsDir -File | Measure-Object Length -Sum).Sum / 1MB
Write-Output ("data/cards : {0} files, {1:N1} MB" -f $n, $mb)

