# Megrajzolja az app ikonjait az icons mappába. Csak akkor kell futtatni, ha az ikon változik.
param([string]$OutDir = (Join-Path (Split-Path -Parent $PSScriptRoot) 'icons'))

Add-Type -AssemblyName System.Drawing
New-Item -ItemType Directory -Force $OutDir | Out-Null

function New-RoundedPath([single]$x, [single]$y, [single]$w, [single]$h, [single]$r) {
    $p = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = 2 * $r
    $p.AddArc($x, $y, $d, $d, 180, 90)
    $p.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
    $p.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
    $p.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
    $p.CloseFigure()
    return $p
}

function Add-Card($g, [single]$cx, [single]$cy, [single]$w, [single]$h, [single]$angle, [string]$glyph, $color) {
    $state = $g.Save()
    $g.TranslateTransform($cx, $cy)
    $g.RotateTransform($angle)
    $r = $w * 0.13
    $shadow = New-RoundedPath (-$w / 2 + $w * 0.03) (-$h / 2 + $w * 0.05) $w $h $r
    $g.FillPath((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(70, 0, 0, 0))), $shadow)
    $face = New-RoundedPath (-$w / 2) (-$h / 2) $w $h $r
    $g.FillPath((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 251, 250, 245))), $face)
    $font = New-Object System.Drawing.Font('Segoe UI Symbol', ($w * 0.62), [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
    $fmt = New-Object System.Drawing.StringFormat
    $fmt.Alignment = 'Center'
    $fmt.LineAlignment = 'Center'
    $box = New-Object System.Drawing.RectangleF((-$w / 2), (-$h / 2), $w, $h)
    $g.DrawString($glyph, $font, (New-Object System.Drawing.SolidBrush $color), $box, $fmt)
    $g.Restore($state)
}

function New-Icon([int]$size, [string]$name, [double]$pad, [bool]$rounded) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = 'AntiAlias'
    $g.InterpolationMode = 'HighQualityBicubic'
    $g.TextRenderingHint = 'AntiAlias'
    $g.Clear([System.Drawing.Color]::Transparent)

    $rect = New-Object System.Drawing.RectangleF(0, 0, $size, $size)
    $top = [System.Drawing.Color]::FromArgb(255, 33, 132, 85)
    $bottom = [System.Drawing.Color]::FromArgb(255, 12, 63, 39)
    $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, $top, $bottom, 70.0)
    if ($rounded) { $g.FillPath($bg, (New-RoundedPath 0 0 $size $size ($size * 0.22))) }
    else { $g.FillRectangle($bg, $rect) }

    $s = $size * (1 - 2 * $pad)
    $o = $size * $pad
    $w = $s * 0.44
    $h = $s * 0.62
    Add-Card $g ($o + $s * 0.37) ($o + $s * 0.50) $w $h -12 ([string][char]0x2665) ([System.Drawing.Color]::FromArgb(255, 200, 40, 50))
    Add-Card $g ($o + $s * 0.63) ($o + $s * 0.53) $w $h 10 ([string][char]0x2660) ([System.Drawing.Color]::FromArgb(255, 25, 28, 34))

    $g.Dispose()
    $path = Join-Path $OutDir $name
    $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    "{0}  {1}x{1}" -f $name, $size
}

New-Icon 192 'icon-192.png' 0.08 $true
New-Icon 512 'icon-512.png' 0.08 $true
New-Icon 512 'icon-maskable-512.png' 0.18 $false
New-Icon 180 'apple-touch-icon.png' 0.08 $false
