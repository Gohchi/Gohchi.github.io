# Makes the grid thumbnails: images/thumbs/<name>.jpg, 800px wide JPEG, for every
# images/*.png|jpg that doesn't have one yet (or is newer than its thumbnail).
# The full image is still used on the scene page and in the lightbox.
# The admin's Upload tab (run locally) does the same in the browser.
#
#   powershell -ExecutionPolicy Bypass -File gallery/make-thumbs.ps1
#   powershell -ExecutionPolicy Bypass -File gallery/make-thumbs.ps1 -Force   # redo all

param([int]$Width = 800, [int]$Quality = 78, [switch]$Force)

# not scenes: the share-preview icon and the old "more" tile
$skip = @('lca.png', 'more.png')

Add-Type -AssemblyName System.Drawing

$images = Join-Path $PSScriptRoot 'images'
$thumbs = Join-Path $images 'thumbs'
New-Item -ItemType Directory -Force $thumbs | Out-Null

$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$params = New-Object System.Drawing.Imaging.EncoderParameters 1
$params.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), ([long]$Quality)

$made = 0
foreach ($file in Get-ChildItem $images -File | Where-Object { $_.Extension -match '^\.(png|jpe?g)$' }) {
  if ($skip -contains $file.Name) { continue }
  $out = Join-Path $thumbs ($file.BaseName + '.jpg')
  if (-not $Force -and (Test-Path $out) -and (Get-Item $out).LastWriteTime -ge $file.LastWriteTime) { continue }

  $src = [System.Drawing.Image]::FromFile($file.FullName)
  try {
    $w = [Math]::Min($Width, $src.Width)
    $h = [int][Math]::Round($src.Height * $w / $src.Width)
    $bmp = New-Object System.Drawing.Bitmap $w, $h
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = 'HighQualityBicubic'
    $g.SmoothingMode = 'HighQuality'
    $g.PixelOffsetMode = 'HighQuality'
    $g.Clear([System.Drawing.Color]::Black) # JPEG has no transparency
    $g.DrawImage($src, 0, 0, $w, $h)
    $bmp.Save($out, $codec, $params)
    $g.Dispose(); $bmp.Dispose()
    $made++
    '{0,-36} {1,7:N0} KB -> {2,5:N0} KB' -f $file.Name, ($file.Length / 1KB), ((Get-Item $out).Length / 1KB)
  } finally {
    $src.Dispose()
  }
}
"$made thumbnail(s) made in $thumbs"
