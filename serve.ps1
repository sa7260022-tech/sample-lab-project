# Hardware lock feature has been removed
# Application now starts directly without license validation

$path = Join-Path $PSScriptRoot "dist"
if (-not (Test-Path $path)) {
    $path = $PSScriptRoot
}

# Find an available port starting from 8080
$port = 8080
$listener = $null
while ($port -lt 8100) {
    try {
        $testListener = New-Object System.Net.HttpListener
        $testListener.Prefixes.Add("http://127.0.0.1:$port/")
        $testListener.Start()
        $listener = $testListener
        break
    } catch {
        $port++
    }
}

if (-not $listener) {
    [System.Windows.Forms.MessageBox]::Show("Could not find free port to start app.", "Medix Lab System Error")
    exit
}

# Open app window in MS Edge via 127.0.0.1
Start-Process "msedge" "--app=http://127.0.0.1:$port/"

$mimeTypes = @{
    ".html" = "text/html"
    ".js"   = "application/javascript"
    ".css"  = "text/css"
    ".wasm" = "application/wasm"
    ".svg"  = "image/svg+xml"
    ".json" = "application/json"
}

try {
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response

        $reqPath = $request.Url.LocalPath
        if ($reqPath -eq "/") { $reqPath = "/index.html" }

        $filePath = Join-Path $path ($reqPath.TrimStart('/'))

        if (Test-Path $filePath -PathType Leaf) {
            $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
            if ($mimeTypes.ContainsKey($ext)) {
                $response.ContentType = $mimeTypes[$ext]
            } else {
                $response.ContentType = "application/octet-stream"
            }
            $bytes = [System.IO.File]::ReadAllBytes($filePath)
            $response.ContentLength64 = $bytes.Length
            $response.OutputStream.Write($bytes, 0, $bytes.Length)
        } else {
            $response.StatusCode = 404
        }
        $response.Close()
    }
} catch {
    # Exit gracefully on close
} finally {
    if ($listener) { $listener.Stop() }
}
