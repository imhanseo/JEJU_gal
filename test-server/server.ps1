# 내 컴퓨터에서만 열리는 테스트 서버. 화면을 보여 주고, 코디 요청을 하위 에이전트에게 넘긴다.
#   요청: queue/req-번호.txt (고정 지시 + 손님 요청)   답: queue/ans-번호.json
param([int]$Port = 8790)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$queue = Join-Path $PSScriptRoot 'queue'
$null = New-Item -ItemType Directory -Force $queue
Get-ChildItem $queue -File | Where-Object { $_.Name -match '^(req|work|ans)-' } | Remove-Item -Force
$utf8 = New-Object Text.UTF8Encoding $false
$home1 = "http://localhost:$Port"
$types = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.jpg'='image/jpeg'; '.png'='image/png'; '.svg'='image/svg+xml' }

function Send-Reply($ctx, [int]$code, [byte[]]$bytes, $type) {
  try {
    $ctx.Response.StatusCode = $code; $ctx.Response.ContentType = $type
    $ctx.Response.Headers['Cache-Control'] = 'no-store'
    $ctx.Response.ContentLength64 = $bytes.Length
    $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length); $ctx.Response.Close()
  } catch { try { $ctx.Response.Abort() } catch {} }
}
function Send-Json($ctx, [int]$code, [string]$text) { Send-Reply $ctx $code $utf8.GetBytes($text) 'application/json; charset=utf-8' }

function Receive-Order($ctx) {
  $q = $ctx.Request
  # 이 테스트 화면에서 온 요청만 받는다
  if ($q.Headers['Origin'] -ne $home1) { Send-Json $ctx 403 '{"error":"origin"}'; return }
  if ($q.ContentLength64 -le 0 -or $q.ContentLength64 -gt 65536) { Send-Json $ctx 413 '{"error":"size"}'; return }
  $body = (New-Object IO.StreamReader($q.InputStream, $utf8)).ReadToEnd()
  try { $json = $body | ConvertFrom-Json } catch { $json = $null }
  if ($json.feature -ne 'outfit' -or -not $json.input.usual) { Send-Json $ctx 400 '{"error":"request"}'; return }
  $id = [Guid]::NewGuid().ToString('N').Substring(0, 8)
  # 고정 지시는 요청마다 새로 읽는다. 파일을 고치면 다음 답부터 바로 반영된다
  $system = [IO.File]::ReadAllText((Join-Path $root 'prompts\system-prompt.md'), $utf8)
  $temp = Join-Path $queue "new-$id.txt"
  [IO.File]::WriteAllText($temp, "ID: $id`n`n===== SYSTEM PROMPT =====`n$system`n===== USER REQUEST =====`n$body`n===== END =====`n", $utf8)
  [IO.File]::Move($temp, (Join-Path $queue "req-$id.txt"))
  [void]$script:waiting.Add(@{ id = $id; ctx = $ctx; at = Get-Date })
  Write-Host "$(Get-Date -Format HH:mm:ss) request $id"
}

function Complete-Orders {
  foreach ($w in @($script:waiting)) {
    $req = Join-Path $queue "req-$($w.id).txt"; $work = Join-Path $queue "work-$($w.id).txt"; $ans = Join-Path $queue "ans-$($w.id).json"
    $sec = ((Get-Date) - $w.at).TotalSeconds; $code = 0; $text = ''
    if (Test-Path $ans) {
      try { $text = [IO.File]::ReadAllText($ans, $utf8).Trim(); $null = $text | ConvertFrom-Json; if ($text) { $code = 200 } }
      catch { if (((Get-Date) - (Get-Item $ans).LastWriteTime).TotalSeconds -gt 2) { $code = 502; $text = '{"error":"answer is not json"}' } }
    }
    elseif ((Test-Path $req) -and $sec -gt 45) { $code = 503; $text = '{"error":"no agent"}' }   # 받아 간 에이전트가 없음
    elseif ($sec -gt 110) { $code = 504; $text = '{"error":"timeout"}' }
    if ($code) {
      Send-Json $w.ctx $code $text; $script:waiting.Remove($w)
      Remove-Item $req, $work, $ans -Force -ErrorAction SilentlyContinue
      Write-Host "$(Get-Date -Format HH:mm:ss) answer  $($w.id) $code $([int]$sec)s"
    }
  }
}

function Send-Page($ctx) {
  $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/'); if (-not $path) { $path = 'index.html' }
  $full = [IO.Path]::GetFullPath((Join-Path $root $path)); $ext = [IO.Path]::GetExtension($full).ToLower()
  $safe = $full.StartsWith($root + '\') -and $path -notmatch '(^|[\\/])\.' -and $types.ContainsKey($ext) -and $path -notmatch '^test-server'
  if ($safe -and (Test-Path -LiteralPath $full -PathType Leaf)) { Send-Reply $ctx 200 ([IO.File]::ReadAllBytes($full)) $types[$ext] }
  else { Send-Reply $ctx 404 $utf8.GetBytes('not found') 'text/plain' }
}

$script:waiting = New-Object Collections.ArrayList
$server = New-Object Net.HttpListener
$server.Prefixes.Add("$home1/"); $server.Start()
Write-Host "test server ready: $home1/"
$next = $server.GetContextAsync()
while ($server.IsListening) {
  if ($next.Wait(150)) {
    $ctx = $next.Result; $next = $server.GetContextAsync()
    try {
      if ($ctx.Request.Url.AbsolutePath -eq '/api/outfit' -and $ctx.Request.HttpMethod -eq 'POST') { Receive-Order $ctx }
      elseif ($ctx.Request.HttpMethod -eq 'GET') { Send-Page $ctx }
      else { Send-Json $ctx 405 '{"error":"method"}' }
    } catch { Write-Host "error: $($_.Exception.Message)"; Send-Json $ctx 500 '{"error":"server"}' }
  }
  Complete-Orders
}
