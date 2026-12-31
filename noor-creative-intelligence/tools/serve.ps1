# A tiny web server for this folder, so the website runs here exactly as it will online.
# It only listens on this computer. Close the window to stop it.
param([int]$Port = 8080, [switch]$Quiet)
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$types = @{ '.html'='text/html; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.webp'='image/webp'; '.jpg'='image/jpeg'; '.png'='image/png'; '.mp4'='video/mp4'; '.mp3'='audio/mpeg'; '.woff2'='font/woff2'; '.txt'='text/plain; charset=utf-8' }
$listener = $null
for ($i = 0; $i -lt 20; $i++) {
  $listener = New-Object System.Net.HttpListener
  $listener.Prefixes.Add("http://localhost:$Port/")
  try { $listener.Start(); break } catch { $listener = $null; $Port++ }
}
if (-not $listener) { Write-Host 'No free port was found.'; exit 1 }
$address = "http://localhost:$Port/"
Write-Host ''
Write-Host "  NOOR Creative Intelligence is open at $address"
Write-Host '  Leave this window open while you look. Close it to stop.'
if (-not $Quiet) { Start-Process $address }
while ($listener.IsListening) {
  $context = $listener.GetContext(); $request = $context.Request; $response = $context.Response
  try {
    $name = [Uri]::UnescapeDataString($request.Url.AbsolutePath).TrimStart('/')
    if ($name -eq '' -or $name.EndsWith('/')) { $name += 'index.html' }
    $file = [IO.Path]::GetFullPath((Join-Path $root $name))
    $inside = $file.StartsWith($root.TrimEnd('\', '/') + [IO.Path]::DirectorySeparatorChar)
    if (-not $inside -or -not [IO.File]::Exists($file)) { $response.StatusCode = 404; $response.Close(); continue }
    $type = $types[[IO.Path]::GetExtension($file).ToLower()]; if (-not $type) { $type = 'application/octet-stream' }
    $response.ContentType = $type; $response.AddHeader('Accept-Ranges', 'bytes'); $response.AddHeader('Cache-Control', 'no-cache')
    $stream = [IO.File]::Open($file, 'Open', 'Read', 'ReadWrite')
    try {
      $size = $stream.Length; $from = [long]0; $to = $size - 1
      if ($request.Headers['Range'] -match '^bytes=(\d+)-(\d*)$') {
        # Films are sent in pieces, so one film never keeps the others waiting.
        $from = [long]$Matches[1]; if ($Matches[2] -ne '') { $to = [Math]::Min($to, [long]$Matches[2]) }
        if ($from -ge $size) { $response.StatusCode = 416; $response.AddHeader('Content-Range', "bytes */$size"); $response.Close(); continue }
        $to = [Math]::Min($to, $from + 1MB - 1)
        $response.StatusCode = 206; $response.AddHeader('Content-Range', "bytes $from-$to/$size")
      }
      $left = $to - $from + 1; $response.ContentLength64 = $left
      if ($request.HttpMethod -ne 'HEAD') {
        [void]$stream.Seek($from, 'Begin'); $buffer = New-Object byte[] 65536
        while ($left -gt 0) { $n = $stream.Read($buffer, 0, [Math]::Min($buffer.Length, $left)); if ($n -le 0) { break }; $response.OutputStream.Write($buffer, 0, $n); $left -= $n }
      }
    } finally { $stream.Close() }
    $response.Close()
  } catch { try { $response.Abort() } catch { } }   # the browser went elsewhere
}
