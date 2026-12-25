# Bundles the modular al_din_app source into dist/al_din_offline.html (zero dependencies)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$dist = Join-Path $root "dist"
New-Item -ItemType Directory -Force -Path $dist | Out-Null

$html = [System.IO.File]::ReadAllText((Join-Path $root "index.html"), [System.Text.Encoding]::UTF8)
$css  = [System.IO.File]::ReadAllText((Join-Path $root "css\styles.css"), [System.Text.Encoding]::UTF8)

$jsFiles = @("canon-data.js", "engine.js", "dice-fx.js", "render.js", "app.js")
$jsCombined = ($jsFiles | ForEach-Object {
  $p = Join-Path (Join-Path $root "js") $_
  "/* === $_ === */`n" + [System.IO.File]::ReadAllText($p, [System.Text.Encoding]::UTF8)
}) -join "`n`n"

$jsSafe = $jsCombined -replace '</script>', '<\/script>'

$bundled = $html.Replace('<link rel="stylesheet" href="css/styles.css">', "<style>`n$css`n  </style>")
$bundled = $bundled.Replace("  <link rel=""manifest"" href=""manifest.json"">`r`n", "").Replace("  <link rel=""manifest"" href=""manifest.json"">`n", "")
$bundled = $bundled.Replace("  <link rel=""apple-touch-icon"" href=""icon.svg"">`r`n", "").Replace("  <link rel=""apple-touch-icon"" href=""icon.svg"">`n", "")
$scriptBlockPattern = '(?s)<script src="js/canon-data\.js"></script>.*?<script src="js/app\.js"></script>'
$bundled = [System.Text.RegularExpressions.Regex]::Replace($bundled, $scriptBlockPattern, [System.Text.RegularExpressions.MatchEvaluator]{ param($m) "<script>`n$jsSafe`n  </script>" })

$outPath = Join-Path $dist "al_din_offline.html"
[System.IO.File]::WriteAllText($outPath, $bundled, [System.Text.UTF8Encoding]::new($false))

$sizeKB = [Math]::Round((Get-Item $outPath).Length / 1024, 1)
Write-Output "Built self-contained offline file: $outPath ($sizeKB KB)"
