<#
  Converts a folder of entry photos into the site bundle.

    data/photos/<name>.jpg   full photo   (max 1000px long side, used for the draw + winner)
    data/thumbs/<name>.jpg   small photo  (max 320px long side, used for the background fades + Randomise)
    data/photos.json         manifest of the photo file names

  - Any jpg/jpeg/png/webp/gif/bmp is accepted; output is always lower-case .jpg
  - The base file name is kept exactly ("name platform entry N") so matching to the CSV never changes
  - Phone rotation (EXIF) is applied, transparency is flattened onto white
  - A .jpg that is already small enough and upright is copied as-is (no second round of compression)

  Usage (from the project folder):
    powershell -ExecutionPolicy Bypass -File tools\convert-photos.ps1 -Source "C:\path\to\Entries from Stephen"
#>
param(
  [Parameter(Mandatory = $true)][string]$Source,
  [string]$Project = '',
  [int]$MaxSide = 1000,
  [int]$Quality = 82,
  [int]$ThumbSide = 320,
  [int]$ThumbQuality = 74
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName PresentationCore
Add-Type -AssemblyName WindowsBase

if (-not $Project) { $Project = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path) }
$photosDir = Join-Path $Project 'data\photos'
$thumbsDir = Join-Path $Project 'data\thumbs'
$manifest  = Join-Path $Project 'data\photos.json'
if (-not (Test-Path -LiteralPath $Source)) { throw "Source folder not found: $Source" }

foreach ($d in @($photosDir, $thumbsDir)) {
  if (Test-Path -LiteralPath $d) { Get-ChildItem -LiteralPath $d -File | Remove-Item -Force }
  else { New-Item -ItemType Directory -Path $d | Out-Null }
}

$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
function New-Params([int]$q) {
  $p = New-Object System.Drawing.Imaging.EncoderParameters(1)
  $p.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]$q)
  return ,$p
}
$fullParams  = New-Params $Quality
$thumbParams = New-Params $ThumbQuality

function Save-Scaled([System.Drawing.Image]$src, [string]$dest, [int]$side, $params) {
  $scale = [Math]::Min(1.0, $side / [double][Math]::Max($src.Width, $src.Height))
  $nw = [int][Math]::Max(1, [Math]::Round($src.Width * $scale))
  $nh = [int][Math]::Max(1, [Math]::Round($src.Height * $scale))
  $dst = New-Object System.Drawing.Bitmap($nw, $nh, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g = [System.Drawing.Graphics]::FromImage($dst)
  $g.Clear([System.Drawing.Color]::White)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.DrawImage($src, 0, 0, $nw, $nh)
  $g.Dispose()
  $dst.Save($dest, $jpegCodec, $params)
  $dst.Dispose()
}

function Rotate-FromExif([System.Drawing.Image]$img) {
  $orient = 1
  if ($img.PropertyIdList -contains 0x0112) {
    $orient = [int]($img.GetPropertyItem(0x0112).Value[0])
    switch ($orient) {
      2 { $img.RotateFlip([System.Drawing.RotateFlipType]::RotateNoneFlipX) }
      3 { $img.RotateFlip([System.Drawing.RotateFlipType]::Rotate180FlipNone) }
      4 { $img.RotateFlip([System.Drawing.RotateFlipType]::RotateNoneFlipY) }
      5 { $img.RotateFlip([System.Drawing.RotateFlipType]::Rotate90FlipX) }
      6 { $img.RotateFlip([System.Drawing.RotateFlipType]::Rotate90FlipNone) }
      7 { $img.RotateFlip([System.Drawing.RotateFlipType]::Rotate270FlipX) }
      8 { $img.RotateFlip([System.Drawing.RotateFlipType]::Rotate270FlipNone) }
    }
  }
  return $orient
}

# WIC fallback (WebP etc.): decode with Windows, return a System.Drawing bitmap
function Read-WithWic([string]$path) {
  $stream = [IO.File]::OpenRead($path)
  try {
    $dec = [System.Windows.Media.Imaging.BitmapDecoder]::Create($stream, [System.Windows.Media.Imaging.BitmapCreateOptions]::PreservePixelFormat, [System.Windows.Media.Imaging.BitmapCacheOption]::OnLoad)
    $frame = $dec.Frames[0]
    $dv = New-Object System.Windows.Media.DrawingVisual
    $dc = $dv.RenderOpen()
    $rect = New-Object System.Windows.Rect(0, 0, $frame.PixelWidth, $frame.PixelHeight)
    $dc.DrawRectangle([System.Windows.Media.Brushes]::White, $null, $rect)
    $dc.DrawImage($frame, $rect)
    $dc.Close()
    $rtb = New-Object System.Windows.Media.Imaging.RenderTargetBitmap($frame.PixelWidth, $frame.PixelHeight, 96, 96, [System.Windows.Media.PixelFormats]::Pbgra32)
    $rtb.Render($dv)
    $enc = New-Object System.Windows.Media.Imaging.PngBitmapEncoder
    $enc.Frames.Add([System.Windows.Media.Imaging.BitmapFrame]::Create($rtb))
    $ms = New-Object IO.MemoryStream
    $enc.Save($ms)
    $ms.Position = 0
    return New-Object System.Drawing.Bitmap($ms)
  } finally { $stream.Dispose() }
}

# Photos listed in tools\flip.txt (one regex per line, matched against the file name without
# extension) are mirrored left-right, e.g. selfies where the sign text came out reversed.
$flipFile = Join-Path $Project 'tools\flip.txt'
$flipPatterns = @()
if (Test-Path -LiteralPath $flipFile) {
  $flipPatterns = @(Get-Content -LiteralPath $flipFile | ForEach-Object { $_.Trim() } | Where-Object { $_ -and -not $_.StartsWith('#') })
}

$extOk = '\.(jpe?g|png|webp|gif|bmp)$'
$files = Get-ChildItem -LiteralPath $Source -File | Where-Object { $_.Name -match $extOk } | Sort-Object Name
$names = New-Object System.Collections.Generic.List[string]
$failed = New-Object System.Collections.Generic.List[string]
$seen = @{}

foreach ($f in $files) {
  $base = [IO.Path]::GetFileNameWithoutExtension($f.Name)
  $outName = $base + '.jpg'
  if ($seen.ContainsKey($outName.ToLowerInvariant())) { $failed.Add("$($f.Name): name collides with $($seen[$outName.ToLowerInvariant()])"); continue }
  $seen[$outName.ToLowerInvariant()] = $f.Name
  $fullDest  = Join-Path $photosDir $outName
  $thumbDest = Join-Path $thumbsDir $outName
  try {
    $img = $null
    try { $img = [System.Drawing.Image]::FromFile($f.FullName) } catch { $img = Read-WithWic $f.FullName }
    try {
      $isJpg = $f.Extension -match '^\.jpe?g$'
      $hadRotate = ($img.PropertyIdList -contains 0x0112) -and ([int]($img.GetPropertyItem(0x0112).Value[0]) -ne 1)
      $small = [Math]::Max($img.Width, $img.Height) -le $MaxSide
      $flip = $false
      foreach ($pat in $flipPatterns) { if ($base -match $pat) { $flip = $true } }
      if ($isJpg -and $small -and -not $hadRotate -and -not $flip) {
        Copy-Item -LiteralPath $f.FullName -Destination $fullDest -Force
      } else {
        [void](Rotate-FromExif $img)
        if ($flip) { $img.RotateFlip([System.Drawing.RotateFlipType]::RotateNoneFlipX) }
        Save-Scaled $img $fullDest $MaxSide $fullParams
      }
      # thumbnails come from the (already upright) image
      Save-Scaled $img $thumbDest $ThumbSide $thumbParams
    } finally { $img.Dispose() }
    $names.Add($outName)
  } catch { $failed.Add("$($f.Name): $($_.Exception.Message)") }
}

$sorted = @($names | Sort-Object)
$json = (@{ photos = $sorted } | ConvertTo-Json -Depth 3)
[IO.File]::WriteAllText($manifest, $json, (New-Object System.Text.UTF8Encoding($false)))

$fullMb  = (Get-ChildItem -LiteralPath $photosDir -File | Measure-Object Length -Sum).Sum / 1MB
$thumbMb = (Get-ChildItem -LiteralPath $thumbsDir -File | Measure-Object Length -Sum).Sum / 1MB
Write-Output ("Converted {0} of {1} photos" -f $sorted.Count, $files.Count)
Write-Output ("data/photos : {0:N1} MB   data/thumbs : {1:N1} MB" -f $fullMb, $thumbMb)
if ($failed.Count) { Write-Output "FAILED:"; $failed | ForEach-Object { Write-Output "  $_" } }

# mid-size copies for the draw carousel
& (Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) 'make-cards.ps1') -Project $Project
