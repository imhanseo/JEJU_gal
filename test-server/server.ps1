# 내 컴퓨터에서만 열리는 테스트 서버. 화면을 보여 주고, 코디 제안과 상담 챗봇의 요청을 하위 에이전트에게 넘기고, 가입과 로그인, 내 기록을 맡는다.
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

# 기능마다 꼭 있어야 하는 입력과 고정 지시 파일
$features = @{ outfit = @{ need = 'usual'; prompt = 'prompts\outfit-prompt.md' }; chat = @{ need = 'question'; prompt = 'prompts\system-prompt.md' } }

function Receive-Order($ctx, [string]$name) {
  $q = $ctx.Request
  # 이 테스트 화면에서 온 요청만 받는다
  if ($q.Headers['Origin'] -ne $home1) { Send-Json $ctx 403 '{"error":"origin"}'; return }
  if ($q.ContentLength64 -le 0 -or $q.ContentLength64 -gt 65536) { Send-Json $ctx 413 '{"error":"size"}'; return }
  $body = (New-Object IO.StreamReader($q.InputStream, $utf8)).ReadToEnd()
  try { $json = $body | ConvertFrom-Json } catch { $json = $null }
  $f = $features[$name]
  if ($json.feature -ne $name -or -not $json.input.($f.need)) { Send-Json $ctx 400 '{"error":"request"}'; return }
  $id = [Guid]::NewGuid().ToString('N').Substring(0, 8)
  # 고정 지시는 요청마다 새로 읽는다. 파일을 고치면 다음 답부터 바로 반영된다
  $system = [IO.File]::ReadAllText((Join-Path $root $f.prompt), $utf8)
  $temp = Join-Path $queue "new-$id.txt"
  [IO.File]::WriteAllText($temp, "ID: $id`n`n===== SYSTEM PROMPT =====`n$system`n===== USER REQUEST =====`n$body`n===== END =====`n", $utf8)
  [IO.File]::Move($temp, (Join-Path $queue "req-$id.txt"))
  [void]$script:waiting.Add(@{ id = $id; ctx = $ctx; at = Get-Date })
  Write-Host "$(Get-Date -Format HH:mm:ss) request $id $name"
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

# ---- 가입, 로그인, 내 기록 ----
# 가입자와 기록은 test-server/data/ 의 JSON 파일에 둔다. 이 폴더는 .gitignore로 GitHub에 올리지 않고, 화면 주소로도 열리지 않는다.
$dataDir = Join-Path $PSScriptRoot 'data'
$null = New-Item -ItemType Directory -Force $dataDir
$usersFile = Join-Path $dataDir 'users.json'; $recordsFile = Join-Path $dataDir 'records.json'
$iterations = 210000   # 비밀번호 해시 반복 횟수 (PBKDF2-SHA256)
$script:sessions = @{}  # 로그인 열쇠 -> 가입자 번호. 메모리에만 두어서 서버를 다시 켜면 다시 로그인한다
$script:fails = @{}     # 아이디별 로그인 실패 횟수
# 기록에 넣을 수 있는 상품과 옷 번호는 ai/materials.js에 있는 것뿐이다
$known = @{}; foreach ($m in [regex]::Matches([IO.File]::ReadAllText((Join-Path $root 'ai\materials.js'), $utf8), "id:'([a-z]+)'")) { $known[$m.Groups[1].Value] = $true }

function Read-List($file) {
  $list = New-Object Collections.ArrayList
  if (Test-Path $file) { $text = [IO.File]::ReadAllText($file, $utf8).Trim(); if ($text) { foreach ($x in ($text | ConvertFrom-Json)) { [void]$list.Add($x) } } }
  , $list
}
function Save-List($file, $list) {
  $temp = "$file.tmp"; [IO.File]::WriteAllText($temp, (ConvertTo-Json -InputObject @($list) -Depth 6), $utf8)
  if (Test-Path $file) { [IO.File]::Replace($temp, $file, [NullString]::Value) } else { [IO.File]::Move($temp, $file) }
}
function New-Random([int]$n) { $b = New-Object byte[] $n; $g = [Security.Cryptography.RandomNumberGenerator]::Create(); $g.GetBytes($b); $g.Dispose(); , $b }
function New-Id([string]$head) { $head + (-join ((New-Random 4) | ForEach-Object { $_.ToString('x2') })) }
# 비밀번호는 되돌릴 수 없는 해시로만 저장한다. 사람마다 다른 salt를 섞어 같은 비밀번호도 해시가 달라진다
function Get-Hash([string]$pw, [byte[]]$salt, [int]$iter) {
  $k = [Security.Cryptography.Rfc2898DeriveBytes]::new($pw, $salt, $iter, [Security.Cryptography.HashAlgorithmName]::SHA256)
  try { [Convert]::ToBase64String($k.GetBytes(32)) } finally { $k.Dispose() }
}
function Test-Same([string]$a, [string]$b) { if ($a.Length -ne $b.Length) { return $false }; $d = 0; for ($i = 0; $i -lt $a.Length; $i++) { $d = $d -bor ([int]$a[$i] -bxor [int]$b[$i]) }; $d -eq 0 }
function Cut($v, [int]$n) { $s = ([string]$v).Trim(); if ($s.Length -gt $n) { $s.Substring(0, $n) } else { $s } }
function Send-Data($ctx, [int]$code, $obj) { Send-Json $ctx $code (ConvertTo-Json -InputObject $obj -Depth 6 -Compress) }
function Start-Login($ctx, $user) {
  $t = [Convert]::ToBase64String((New-Random 32)).TrimEnd('=').Replace('+', '-').Replace('/', '_')
  $script:sessions[$t] = $user.id
  $ctx.Response.AppendHeader('Set-Cookie', "gal_session=$t; Path=/; HttpOnly; SameSite=Strict")
  Send-Data $ctx 200 @{ user = @{ username = $user.username } }
}
function Show-Record($r) { [ordered]@{ id = $r.id; type = $r.type; createdAt = $r.createdAt; data = $r.data } }   # 돌려줄 때는 가입자 번호를 빼고 준다

function Receive-Account($ctx, [string]$what, [string]$rid) {
  $q = $ctx.Request; $verb = $q.HttpMethod; $json = $null
  # 바꾸는 요청은 이 테스트 화면에서 온 것만 받는다
  if ($verb -ne 'GET' -and $q.Headers['Origin'] -ne $home1) { Send-Json $ctx 403 '{"error":"origin"}'; return }
  if ($verb -eq 'POST') {
    if ($q.ContentLength64 -gt 8192) { Send-Json $ctx 413 '{"error":"size"}'; return }
    $body = (New-Object IO.StreamReader($q.InputStream, $utf8)).ReadToEnd()
    try { $json = $body | ConvertFrom-Json } catch { $json = $null }
  }
  $c = $q.Cookies['gal_session']; $uid = $null
  if ($c -and $script:sessions.ContainsKey($c.Value)) { $uid = $script:sessions[$c.Value] }
  $users = Read-List $usersFile

  if ($what -eq 'signup' -and $verb -eq 'POST') {
    $name = [string]$json.username; $pw = [string]$json.password
    if ($name -cnotmatch '^[a-z0-9]{4,20}$') { Send-Json $ctx 400 '{"error":"username"}'; return }
    if ($pw.Length -lt 8 -or $pw.Length -gt 64) { Send-Json $ctx 400 '{"error":"password"}'; return }
    if ($users | Where-Object { $_.username -eq $name }) { Send-Json $ctx 409 '{"error":"taken"}'; return }
    $salt = New-Random 16
    $user = [pscustomobject][ordered]@{ id = (New-Id 'u_'); username = $name; salt = [Convert]::ToBase64String($salt); hash = (Get-Hash $pw $salt $iterations); iter = $iterations; createdAt = (Get-Date).ToString('s') }
    [void]$users.Add($user); Save-List $usersFile $users
    Write-Host "$(Get-Date -Format HH:mm:ss) signup  $name"
    Start-Login $ctx $user; return
  }
  if ($what -eq 'login' -and $verb -eq 'POST') {
    $name = [string]$json.username; $pw = [string]$json.password; $f = $script:fails[$name]
    if ($f -and $f.n -ge 5 -and (Get-Date) -lt $f.until) { Send-Json $ctx 429 '{"error":"wait"}'; return }
    $user = $users | Where-Object { $_.username -ceq $name } | Select-Object -First 1
    if ($user -and (Test-Same (Get-Hash $pw ([Convert]::FromBase64String($user.salt)) ([int]$user.iter)) $user.hash)) {
      $script:fails.Remove($name); Write-Host "$(Get-Date -Format HH:mm:ss) login   $name"; Start-Login $ctx $user; return
    }
    $n = if ($f) { $f.n + 1 } else { 1 }; $script:fails[$name] = @{ n = $n; until = (Get-Date).AddMinutes(1) }
    Send-Json $ctx 401 '{"error":"wrong"}'; return   # 아이디가 없는지 비밀번호가 틀렸는지 구분해서 알려 주지 않는다
  }
  if ($what -eq 'logout' -and $verb -eq 'POST') {
    if ($c) { $script:sessions.Remove($c.Value) }
    $ctx.Response.AppendHeader('Set-Cookie', 'gal_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0')
    Send-Json $ctx 200 '{"ok":true}'; return
  }
  # 로그인했는지 묻기: 안 했어도 200으로 답해 화면에 오류가 남지 않게 한다
  $user = $users | Where-Object { $_.id -eq $uid } | Select-Object -First 1
  if ($what -eq 'me' -and $verb -eq 'GET') { if ($user) { Send-Data $ctx 200 @{ user = @{ username = $user.username } } } else { Send-Json $ctx 200 '{"user":null}' }; return }
  if (-not $user) { Send-Json $ctx 401 '{"error":"login"}'; return }
  if ($what -ne 'records') { Send-Json $ctx 404 '{"error":"api"}'; return }

  $records = Read-List $recordsFile
  # 자기 기록만 보여 준다
  if ($verb -eq 'GET' -and -not $rid) {
    $mine = @($records | Where-Object { $_.userId -eq $uid } | Sort-Object createdAt -Descending | ForEach-Object { Show-Record $_ })
    Send-Data $ctx 200 @{ records = $mine }; return
  }
  # 지우기: 자기 기록이 아니면 없는 것처럼 답한다
  if ($verb -eq 'DELETE' -and $rid) {
    $r = $records | Where-Object { $_.id -eq $rid.TrimStart('/') -and $_.userId -eq $uid } | Select-Object -First 1
    if (-not $r) { Send-Json $ctx 404 '{"error":"record"}'; return }
    $records.Remove($r); Save-List $recordsFile $records; Send-Json $ctx 200 '{"ok":true}'; return
  }
  if ($verb -eq 'POST' -and -not $rid) {
    $d = $json.data; $clean = $null; $type = [string]$json.type
    if ($type -eq 'year' -and $known[[string]$d.item]) {
      $clean = [ordered]@{ item = [string]$d.item; wear = (Cut $d.wear 40); wash = (Cut $d.wash 40); work = (Cut $d.work 40); title = (Cut $d.title 120); speed = (Cut $d.speed 40) }
    }
    elseif ($type -eq 'like' -and $known[[string]$d.product]) { $clean = [ordered]@{ product = [string]$d.product } }
    elseif ($type -eq 'pick' -and @('outfit', 'chat') -contains [string]$d.from) {
      $items = @(@($d.items) | ForEach-Object { [string]$_ } | Where-Object { $known[$_] } | Select-Object -Unique -First 3)
      if ($items.Count) { $clean = [ordered]@{ from = [string]$d.from; cond = (Cut $d.cond 60); items = $items; text = (Cut $d.text 200) } }
    }
    if (-not $clean) { Send-Json $ctx 400 '{"error":"record"}'; return }
    # 찜은 누를 때마다 넣었다 뺐다 한다
    if ($type -eq 'like') {
      $old = $records | Where-Object { $_.userId -eq $uid -and $_.type -eq 'like' -and $_.data.product -eq $clean.product } | Select-Object -First 1
      if ($old) { $records.Remove($old); Save-List $recordsFile $records; Send-Data $ctx 200 @{ liked = $false; id = $old.id }; return }
    }
    $r = [pscustomobject][ordered]@{ id = (New-Id 'r_'); userId = $uid; type = $type; createdAt = (Get-Date).ToString('s'); data = $clean }
    [void]$records.Add($r)
    # 찜이 아닌 기록은 한 사람당 최근 200개까지만 남긴다
    $extra = @($records | Where-Object { $_.userId -eq $uid -and $_.type -ne 'like' } | Sort-Object createdAt | Select-Object -SkipLast 200)
    foreach ($x in $extra) { $records.Remove($x) }
    Save-List $recordsFile $records
    Send-Data $ctx 200 @{ liked = ($type -eq 'like'); record = (Show-Record $r) }; return
  }
  Send-Json $ctx 405 '{"error":"method"}'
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
      if ($ctx.Request.Url.AbsolutePath -match '^/api/(outfit|chat)$' -and $ctx.Request.HttpMethod -eq 'POST') { Receive-Order $ctx $Matches[1] }
      elseif ($ctx.Request.Url.AbsolutePath -match '^/api/(signup|login|logout|me|records)(/r_[0-9a-f]{8})?$') { Receive-Account $ctx $Matches[1] $Matches[2] }
      elseif ($ctx.Request.HttpMethod -eq 'GET') { Send-Page $ctx }
      else { Send-Json $ctx 405 '{"error":"method"}' }
    } catch { Write-Host "error: $($_.Exception.Message)"; Send-Json $ctx 500 '{"error":"server"}' }
  }
  Complete-Orders
}
