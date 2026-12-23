# Shows this folder at a web address on this computer only, so the YouTube song can play inside the page.
# Started by "Open my gift.bat". Close its window to stop.
param([switch]$NoBrowser)
$root = [IO.Path]::GetFullPath($PSScriptRoot).TrimEnd('\') + '\'
$types = @{'.html'='text/html; charset=utf-8';'.js'='text/javascript; charset=utf-8';'.css'='text/css; charset=utf-8';'.webp'='image/webp';'.png'='image/png';'.jpg'='image/jpeg';'.jpeg'='image/jpeg';'.gif'='image/gif';'.woff2'='font/woff2';'.mp3'='audio/mpeg'}
$server = $null
foreach ($port in 8421..8430) {
  try { $try = New-Object Net.HttpListener; $try.Prefixes.Add("http://localhost:$port/"); $try.Start(); $server = $try; break } catch { }
}
if (-not $server) { Write-Host 'Could not start. Restart the computer and try again.'; Start-Sleep 8; exit 1 }
$url = "http://localhost:$port/"
Write-Host "Your gift is open at $url"
Write-Host 'Keep this window open while you look at it. Close it when you are done.'
if (-not $NoBrowser) { Start-Process $url }
while ($server.IsListening) {
  $c = $server.GetContext()
  try {
    $name = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath).TrimStart('/')
    if (-not $name) { $name = 'index.html' }
    $file = [IO.Path]::GetFullPath([IO.Path]::Combine($root, $name))
    $type = $types[[IO.Path]::GetExtension($file).ToLower()]
    if ($type -and $file.StartsWith($root, 'OrdinalIgnoreCase') -and [IO.File]::Exists($file)) {
      $bytes = [IO.File]::ReadAllBytes($file)
      $c.Response.ContentType = $type
      $c.Response.Headers.Add('Cache-Control', 'no-cache')
      $c.Response.ContentLength64 = $bytes.Length
      $c.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else { $c.Response.StatusCode = 404 }
  } catch { } finally { try { $c.Response.Close() } catch { } }
}
