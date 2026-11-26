param(
  [string]$GeneratedDirectory = 'C:/Users/User/.codex/generated_images/01a16dec-86a9-76c0-adc4-c6b944fec6eb'
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$workspace = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$publicAssets = Join-Path $workspace 'frontend/public/assets'
$originalAssets = Join-Path $workspace 'design/source-images'
New-Item -ItemType Directory -Force -Path $originalAssets | Out-Null

function Save-Original([string]$relativePath) {
  $archive = Join-Path $originalAssets $relativePath
  if (-not (Test-Path -LiteralPath $archive)) {
    New-Item -ItemType Directory -Force -Path (Split-Path $archive) | Out-Null
    Copy-Item -LiteralPath (Join-Path $publicAssets $relativePath) -Destination $archive
  }
  return $archive
}

# Background extraction is performed by imagegen. This step only resizes its
# approved outputs onto transparent delivery canvases, preserving aspect ratio.
$deliveries = @(
  @{ Input = 'exec-0c698a5a-04e9-4c8b-982e-cfbdffd1b64e.png'; Original = 'projects/clubify-main.png'; Output = 'projects/clubify-main.png'; Width = 1024; Height = 1024 },
  @{ Input = 'exec-3e71abbf-7628-4445-b857-f891c8759e9d.png'; Original = 'eds-logo.png'; Output = 'eds-logo.png'; Width = 472; Height = 434 },
  @{ Input = 'exec-2758849f-a3c6-4786-927d-634431c138b3.png'; Original = 'projects/dinecraft-main.jpg'; Output = 'projects/dinecraft-main.png'; Width = 972; Height = 1024 },
  @{ Input = 'exec-6c58bf53-72a0-4c57-bac9-786447a54664.png'; Original = 'omar-professional.jpg'; Output = 'omar-professional.png'; Width = 1024; Height = 1024 },
  @{ Input = 'exec-549f2563-a5e4-401b-9106-e28e01d5936d.png'; Original = 'omar-casual.jpg'; Output = 'omar-casual.png'; Width = 1024; Height = 1024 },
  @{ Input = 'exec-86ec1f28-22f7-4606-b34c-2947c6aaec4a.png'; Original = 'omar-idriss-portrait.png'; Output = 'omar-idriss-portrait.png'; Width = 1254; Height = 1254 }
)
foreach ($delivery in $deliveries) {
  Save-Original $delivery.Original | Out-Null
  $source = [System.Drawing.Bitmap]::new((Join-Path $GeneratedDirectory $delivery.Input))
  $canvas = [System.Drawing.Bitmap]::new($delivery.Width, $delivery.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $graphics = [System.Drawing.Graphics]::FromImage($canvas)
  try {
    $graphics.Clear([System.Drawing.Color]::Transparent)
    $graphics.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceCopy
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $scale = [Math]::Min($delivery.Width / $source.Width, $delivery.Height / $source.Height)
    $width = [single]($source.Width * $scale)
    $height = [single]($source.Height * $scale)
    $destination = [System.Drawing.RectangleF]::new(($delivery.Width - $width) / 2, ($delivery.Height - $height) / 2, $width, $height)
    $graphics.DrawImage($source, $destination)
    $canvas.Save((Join-Path $publicAssets $delivery.Output), [System.Drawing.Imaging.ImageFormat]::Png)
  } finally {
    $graphics.Dispose()
    $canvas.Dispose()
    $source.Dispose()
  }
}

# The user explicitly approved a local pixel mask for DRIVANA after three
# imagegen attempts damaged the thin lettering. Unmatte the original #222222
# background. Compositing the result back over #222222 reproduces the original
# pixel colours (within rounding), without regenerating any of the artwork.
$drivanaOriginal = Save-Original 'projects/drivana-main.png'
$source = [System.Drawing.Bitmap]::new($drivanaOriginal)
$cutout = [System.Drawing.Bitmap]::new($source.Width, $source.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
try {
  for ($row = 0; $row -lt $source.Height; $row++) {
    for ($column = 0; $column -lt $source.Width; $column++) {
      $pixel = $source.GetPixel($column, $row)
      $channels = @([double]$pixel.R, [double]$pixel.G, [double]$pixel.B)
      $alpha = 0.0
      foreach ($channel in $channels) {
        $difference = if ($channel -ge 34) { ($channel - 34) / 221 } else { (34 - $channel) / 34 }
        $alpha = [Math]::Max($alpha, $difference)
      }
      if ($alpha -le 0) { continue }
      $alphaByte = [int][Math]::Ceiling(255 * $alpha)
      $alpha = $alphaByte / 255.0
      $rgb = foreach ($channel in $channels) {
        [int][Math]::Round([Math]::Max(0, [Math]::Min(255, ($channel - 34 * (1 - $alpha)) / $alpha)))
      }
      $cutout.SetPixel($column, $row, [System.Drawing.Color]::FromArgb($alphaByte, $rgb[0], $rgb[1], $rgb[2]))
    }
  }
  $cutout.Save((Join-Path $publicAssets 'projects/drivana-main.png'), [System.Drawing.Imaging.ImageFormat]::Png)
} finally {
  $cutout.Dispose()
  $source.Dispose()
}
Write-Output 'Saved seven transparent assets; preserved original images in design/source-images.'
