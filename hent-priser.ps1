# ============================================================
# Matplan - henter priser og lagrer dem i prices.json
#  - Oda: direkte fra Oda (varene valgt i data.js, ellers billigste treff)
#  - Andre butikker: fra Kassalapp (kassal.app), krever KASSAL_TOKEN
# Kjores automatisk av GitHub (se .github/workflows/priser.yml).
# Kjoring pa PC:  powershell -File priser\hent-priser.ps1
# ============================================================
param(
  [string]$Ut = (Join-Path $PSScriptRoot '..\prices.json'),
  [string]$Data = (Join-Path $PSScriptRoot '..\data.js'),
  [int]$MaksAlderDager = 30
)
$ErrorActionPreference = 'Stop'
try { [Net.ServicePointManager]::SecurityProtocol = 'Tls12' } catch {}
function U([string]$s) { [regex]::Unescape($s) }   # gjor \u00f8 om til o-strek i sok (regex forstar \u00f8 selv)

$token = $env:KASSAL_TOKEN
if (-not $token) {
  $fil = Join-Path $PSScriptRoot '..\..\.kassal-key'
  if (Test-Path $fil) { $token = (Get-Content $fil -Raw).Trim() }
}

# ---------- Hvordan hver vare kjennes igjen ----------
# q = sok, m = ma matche (regex), x = ma ikke matche, min/max = pakkestorrelse i gram,
# p = foretrukket kvalitet (brukes hvis butikken har det), stk = gram per stykk
$VARER = [ordered]@{
  kylling     = @{ q='kyllingfilet'; m='kyllingfilet'; x='striml|skivet|chunks|biter|marin|paprika|grill|tikka|p\u00e5legg|kokt|stekt|r\u00f8kt|krydret|panert|innerfilet|sous'; min=350; max=500; p='saktevoksende' }
  deig        = @{ q='karbonadedeig'; m='karbonadedeig'; x='svin|kylling|kalkun|vegetar|burger|lam'; min=350; max=450; p='storfe|salt' }
  bacon       = @{ q='bacon terninger'; m='bacon'; x='skive|p\u00e5legg|ost|chips|majones|dressing|bits|kalkun'; m2='tern|sm\u00e5rett'; min=150; max=260 }
  torsk       = @{ q='torskefilet'; m='torsk'; x='r\u00f8kt|lettsaltet|panert|gratinert|fiskekake|burger|saus|lutefisk|klipp|kaker|pudding|sei'; min=350; max=450; p='fersk' }
  fiskeboller = @{ q='fiskeboller'; m='fiskeboller'; x='saus|karri|hvit|matpakke'; min=600; max=900 }
  reker       = @{ q='reker'; m='reker'; x='skall|lake|majones|salat|tempura|chili|hvitl\u00f8k|suppe|sushi|scampi|r\u00e5|kongereker|tiger|vannamei'; min=150; max=250 }
  feta        = @{ q='fetaost'; m='feta|salatost'; x='marinert|oliven|solt\u00f8rk|urter|hvitl\u00f8k|krydder|terning|spices'; min=180; max=230 }
  mozzarella  = @{ q='mozzarella'; m='mozzarella'; x='revet|stenger|pizza|mini|bufala|kuler|cheddar|maxi|chips|pesto|potet|salat|dressing'; min=100; max=130 }
  revetost    = @{ q='revet ost'; m='revet'; x='mozzarella|parmesan|parmigiano|grana|vegan|cheddar|4 oster'; min=150; max=500 }
  parmesan    = @{ q='parmesan'; m='parmesan|parmigiano|grana'; x='saus|pesto|chips|kjeks|dressing|crisp'; min=80; max=250 }
  romme       = @{ q='lettr\u00f8mme'; m='r\u00f8mme'; x='seter|laktosefri|dressing|dip|kremfl\u00f8te|matfl\u00f8te|vanilje'; min=250; max=350 }
  creme       = @{ q='creme fraiche'; m='cr[e\u00e8]me fra[i\u00ee]che'; x='laktosefri|middagsklar|urter|paprika|chili|hvitl\u00f8k'; min=250; max=350; p='lett' }
  melk        = @{ q='lettmelk'; m='lett'; m2='melk|mj\u00f8lk'; x='laktosefri|\u00f8kolog|sjokolade|kakao|havre|soya|kulturmelk|kefir|yoghurt'; min=900; max=1800 }
  egg         = @{ q='egg'; m='\begg\b'; x='eggehvite|kokte|p\u00e5ske|sjokolade|egger\u00f8re|nudler|pasta|sm\u00f8rbr\u00f8d'; stk=60; min=300; max=1100 }
  cherry      = @{ q='cherrytomater'; m='cherry'; x='hermetisk|solt\u00f8rk|boks|saus|sauce|pizza|mutti|i lake|polpa'; min=150; max=550 }
  hvitlok     = @{ q='hvitl\u00f8k'; m='^(\S+\s)?hvitl\u00f8k'; x='tomat|pepper|saus|pulver|krydder|olje|baguett|br\u00f8d|sm\u00f8r|dressing|majones|aioli|sylt|presset|pur|granulat|marinert|chips|ost|pesto|salt'; min=30; max=400 }
  lok         = @{ q='gul l\u00f8k'; m='l\u00f8k'; x='r\u00f8d|v\u00e5r|purre|sjalott|stekt|spr\u00f8|pulver|suppe|ring|syltet|hvitl\u00f8k|perle|gressl\u00f8k|dip'; min=400; max=2100 }
  paprika     = @{ q='r\u00f8d paprika'; m='paprika'; x='pulver|krydder|snill|chips|saus|pimiento|olje|grill|marinert|staver|mini|spiss|sylt|pesto|r\u00f8kt|krem|ost|gul|gr\u00f8nn|mix'; stk=150; min=100; max=700 }
  brokkoli    = @{ q='brokkoli'; m='brokkoli'; x='fryst|frossen|blanding|topper|suppe|miks|pesto|brokkolini|blomk\u00e5l'; stk=400; min=0; max=1000 }
  spinat      = @{ q='babyspinat'; m='spinat'; x='hakket|fryst|frossen|pesto|pai|lasagne|ravioli|suppe|leaf|miks'; min=60; max=250 }
  salat       = @{ q='isbergsalat'; m='isberg'; x='miks|beger|mix|dressing|radic'; stk=400; min=0; max=1000 }
  avokado     = @{ q='avokado'; m='avokado'; x='olje|terning|guacamole|dip|kremost|salsa|fryst|ekstra stor|sushi|maki|p\u00e5legg|plantego|smoothie'; stk=140; min=0; max=1200 }
  poteter     = @{ q='poteter'; m='potet'; x='sous|fl\u00f8te|chips|mos|pommes|b\u00e5ter|ferdigkokt|s\u00f8t|stappe|salat|gratin|r\u00f6sti|kroketter|bake|skiver|mel|lompe|lefse|suppe|langpanne'; min=1000; max=5000 }
  gulrot      = @{ q='gulrot'; m='gulr'; x='juice|kake|suppe|br\u00f8d|snack|staver|erter|dumpling|baby|smoothie|maisring|marsipan|mini'; min=350; max=2000 }
  wok         = @{ q='wok'; m='wok'; x='saus|nudler|krydder|kylling|biff|olje|panne|pad thai|vasket'; min=300; max=1000 }
  erter       = @{ q='erter'; m='(^|\s)erter\b'; x='sukker|gul|t\u00f8rk|t\u00f8rr|husholdning|selskap|wasabi|snack|kikerter|blanding|gulr|suppe|hermetisk'; min=300; max=1000 }
  knust       = @{ q='hakkede tomater'; m='tomat'; m2='hakke|knust|polpa'; x='pasta|saus|krydder|hvitl\u00f8k|basilikum|oregano|chili|pizza|\u00f8kolog|urter'; min=380; max=420 }
  kidney      = @{ q='kidneyb\u00f8nner'; m='kidney'; x='chili|saus|t\u00f8rk'; min=350; max=450 }
  mais        = @{ q='maiskorn'; m='mais'; x='kolbe|mini|chips|popcorn|mel|krem|3x|3 x|3pk|baby|nachos|tortilla|\u00f8kolog'; min=150; max=450 }
  ananas      = @{ q='ananas i biter'; m='ananas'; x='juice|ring|skive|fersk|snack|t\u00f8rk|sylt|smoothie|frys|3pk|3x'; min=200; max=600 }
  tacosaus    = @{ q='tacosaus'; m='taco'; m2='saus|sauce'; x='krydder|spice|skjell|lefse|kit|hot'; min=200; max=260 }
  tortilla    = @{ q='tortilla'; m='tortilla'; x='chips|fullkorn|mais|corn|cheese|ost|skjell|tynne|wrap|large|stor'; min=250; max=600 }
}

# ---------- hjelpere ----------
function Get-Json([string]$url, [hashtable]$headers) {
  $h = @{ 'User-Agent' = 'Matplan-privat/1.0' }
  if ($headers) { foreach ($k in $headers.Keys) { $h[$k] = $headers[$k] } }
  for ($forsok = 1; $forsok -le 3; $forsok++) {
    try {
      $r = Invoke-WebRequest -UseBasicParsing -Uri $url -Headers $h -TimeoutSec 30
      $txt = [Text.Encoding]::UTF8.GetString($r.RawContentStream.ToArray())
      return $txt | ConvertFrom-Json
    } catch {
      if ($forsok -eq 3) { Write-Warning "Feilet: $url ($($_.Exception.Message))"; return $null }
      Start-Sleep -Seconds (3 * $forsok)
    }
  }
}

function Get-Gram([string]$name, $weight, [string]$unit, $spec) {
  if ($spec.stk) {
    $mm = [regex]::Match($name, '(\d+)\s*(stk|pk\b|-pk|pakning)', 'IgnoreCase')
    $n = 1
    if ($mm.Success) { $n = [int]$mm.Groups[1].Value }
    elseif ($unit -match '^stk' -and $weight) { $n = [int]$weight }
    return $n * $spec.stk
  }
  $w = $null
  if ($weight) {
    switch -regex ($unit) {
      '^kg$' { $w = [double]$weight * 1000 }
      '^g$'  { $w = [double]$weight }
      '^l$'  { $w = [double]$weight * 1000 }
      '^dl$' { $w = [double]$weight * 100 }
      '^cl$' { $w = [double]$weight * 10 }
      '^ml$' { $w = [double]$weight }
    }
  }
  if (-not $w) {
    $mm = [regex]::Match($name, '(\d+(?:[.,]\d+)?)\s*(kg|g|l|dl|cl|ml)\b', 'IgnoreCase')
    if ($mm.Success) {
      $v = [double]($mm.Groups[1].Value -replace ',', '.')
      switch ($mm.Groups[2].Value.ToLower()) { 'kg' { $w = $v * 1000 } 'g' { $w = $v } 'l' { $w = $v * 1000 } 'dl' { $w = $v * 100 } 'cl' { $w = $v * 10 } 'ml' { $w = $v } }
    }
  }
  return $w
}

function Test-Match([string]$name, $spec) {
  $o = 'IgnoreCase'
  if (-not [regex]::IsMatch($name, $spec.m, $o)) { return $false }
  if ($spec.m2 -and -not [regex]::IsMatch($name, $spec.m2, $o)) { return $false }
  if ($spec.x -and [regex]::IsMatch($name, $spec.x, $o)) { return $false }
  return $true
}

# Velger billigste (per gram) blant treff; foretrukket kvalitet forst hvis finnes
function Select-Best($cands, $spec) {
  $ok = @($cands | Where-Object { $_.g -and $_.g -ge $spec.min -and $_.g -le $spec.max -and $_.pris -gt 0 })
  if (-not $ok.Count) { return $null }
  $avvik = $false
  if ($spec.p) {
    $pref = @($ok | Where-Object { [regex]::IsMatch($_.navn, $spec.p, 'IgnoreCase') })
    if ($pref.Count) { $ok = $pref } else { $avvik = $true }
  }
  $best = $ok | Sort-Object { $_.pris / $_.g } | Select-Object -First 1
  return [ordered]@{ navn = $best.navn; pris = [math]::Round([double]$best.pris, 2); g = [math]::Round([double]$best.g); avvik = $avvik; dato = $best.dato }
}

function Get-Chain([string]$s) {
  switch -regex ($s) {
    'meny' { return 'Meny' } 'spar' { return 'Spar' } 'joker' { return 'Joker' }
    'bunnpris' { return 'Bunnpris' } 'europris' { return 'Europris' } 'kiwi' { return 'Kiwi' }
    'rema' { return 'REMA 1000' } 'extra' { return 'Coop Extra' } 'obs' { return 'Coop Obs' }
    'prix' { return 'Coop Prix' } 'mega' { return 'Coop Mega' }
  }
  return $null
}

# ---------- Oda-valg fra data.js ----------
$odaValg = @{}
$dataTxt = [IO.File]::ReadAllText((Resolve-Path $Data), [Text.Encoding]::UTF8)
$blokk = [regex]::Match($dataTxt, 'const ODA = \{([\s\S]*?)\n\};').Groups[1].Value
foreach ($mm in [regex]::Matches($blokk, '(\w+):\s*(\d+)')) { $odaValg[$mm.Groups[1].Value] = [int]$mm.Groups[2].Value }

$items = [ordered]@{}
$now = Get-Date
foreach ($key in $VARER.Keys) { $items[$key] = [ordered]@{} }

# ---------- Oda ----------
Write-Output 'Henter Oda-priser...'
foreach ($key in $VARER.Keys) {
  $spec = $VARER[$key]
  if ($odaValg.ContainsKey($key)) {
    $p = Get-Json "https://oda.com/api/v1/products/$($odaValg[$key])/"
    if ($p -and $p.availability.is_available) {
      $navn = "$($p.full_name), $($p.name_extra)"
      $items[$key]['Oda'] = [ordered]@{ navn = $navn; pris = [double]$p.gross_price; g = (Get-Gram $navn $null '' $spec); avvik = $false; dato = $now.ToString('yyyy-MM-dd'); id = $p.id }
    }
  } else {
    $r = Get-Json ('https://oda.com/api/v1/search/mixed/?q=' + [uri]::EscapeDataString((U $spec.q)))
    $cands = @()
    if ($r) {
      foreach ($i in ($r.items | Where-Object { $_.type -eq 'product' })) {
        $a = $i.attributes
        if (-not $a.availability.is_available) { continue }
        $navn = "$($a.full_name), $($a.name_extra)"
        if (-not (Test-Match $navn $spec)) { continue }
        $cands += [pscustomobject]@{ navn = $navn; pris = [double]$a.gross_price; g = (Get-Gram $navn $null '' $spec); dato = $now.ToString('yyyy-MM-dd') }
      }
    }
    $best = Select-Best $cands $spec
    if ($best) { $items[$key]['Oda'] = $best }
  }
  Start-Sleep -Milliseconds 500
}

# ---------- Andre butikker via Kassalapp ----------
if ($token) {
  Write-Output 'Henter priser fra Kassalapp...'
  $auth = @{ Authorization = "Bearer $token"; Accept = 'application/json' }
  $KODER = @('MENY_NO', 'SPAR_NO', 'JOKER_NO', 'BUNNPRIS', 'EUROPRIS_NO', 'KIWI')
  foreach ($key in $VARER.Keys) {
    $spec = $VARER[$key]
    $perButikk = @{}
    foreach ($kode in $KODER) {
     foreach ($side in 1, 2) {
      $r = Get-Json ("https://kassal.app/api/v1/products?size=100&page=$side&store=$kode&search=" + [uri]::EscapeDataString((U $spec.q))) $auth
      Start-Sleep -Milliseconds 1100   # holder oss under 60 kall i minuttet
      if (-not $r -or -not $r.data) { break }
      foreach ($p in $r.data) {
        $kjede = Get-Chain ("$($p.store.name) $($p.store.code)")
        if (-not $kjede) { continue }
        $cp = $p.current_price
        $pris = $null; $dato = $null
        if ($cp -ne $null -and $cp.PSObject.Properties['price']) { $pris = $cp.price; $dato = $cp.date } else { $pris = $cp }
        if (-not $dato -and $p.price_history) { $dato = @($p.price_history)[0].date }
        if (-not $dato) { $dato = $p.updated_at }
        if (-not $pris -or -not $dato) { continue }
        try { $d = [datetime]$dato } catch { continue }
        if (($now - $d).TotalDays -gt $MaksAlderDager) { continue }
        $navn = "$($p.name)"
        if ($p.brand -and $navn -notmatch [regex]::Escape("$($p.brand)")) { $navn = "$($p.brand) $navn" }
        if (-not (Test-Match $navn $spec)) { continue }
        $g = Get-Gram $navn $p.weight "$($p.weight_unit)" $spec
        if (-not $perButikk[$kjede]) { $perButikk[$kjede] = @() }
        $perButikk[$kjede] += [pscustomobject]@{ navn = $navn; pris = [double]$pris; g = $g; dato = $d.ToString('yyyy-MM-dd') }
      }
      if (@($r.data).Count -lt 100) { break }
     }
    }
    foreach ($kjede in $perButikk.Keys) {
      $best = Select-Best $perButikk[$kjede] $spec
      if ($best) { $items[$key][$kjede] = $best }
    }
    Write-Output ("  {0}: {1}" -f $key, (($items[$key].Keys) -join ', '))
  }
} else {
  Write-Output 'Ingen KASSAL_TOKEN - henter bare Oda-priser.'
}

# ---------- REMA 1000: siden "Laast pris" pa rema.no ----------
# Offentlig side som robots.txt tillater (de stenger bare /api/ og /search).
# Leses en gang per kjoring. Dekker bare varene REMA har merket med "Laast pris".
Write-Output 'Henter REMA 1000 (Laast pris)...'
try {
  $r = Invoke-WebRequest -UseBasicParsing -Uri 'https://www.rema.no/kampanjer/last-pris/' -Headers @{ 'User-Agent' = 'Matplan-privat/1.0' } -TimeoutSec 60
  $html = [Text.Encoding]::UTF8.GetString($r.RawContentStream.ToArray())
  $rema = @()
  $monster = 'sr-only">([\d\s]+,\d\d)\s*kr</span>[\s\S]{0,600}?<h3[^>]*>([^<]+)</h3>\s*<p[^>]*>([^<]+)</p>'
  foreach ($mm in [regex]::Matches($html, $monster)) {
    $pris = [double](($mm.Groups[1].Value -replace '\s', '') -replace ',', '.')
    $navn = [Net.WebUtility]::HtmlDecode($mm.Groups[2].Value).Trim()
    $info = [Net.WebUtility]::HtmlDecode($mm.Groups[3].Value).Trim()   # f.eks. "1,75 l - 17,94 kr. l"
    $str = ($info -split ' - ')[0]
    $rema += [pscustomobject]@{ navn = "$navn, $str"; pris = $pris; dato = $now.ToString('yyyy-MM-dd') }
  }
  Write-Output "  fant $($rema.Count) varer"
  foreach ($key in $VARER.Keys) {
    $spec = $VARER[$key]
    $cands = @($rema | Where-Object { Test-Match $_.navn $spec } | ForEach-Object {
      [pscustomobject]@{ navn = $_.navn; pris = $_.pris; g = (Get-Gram $_.navn $null '' $spec); dato = $_.dato } })
    $best = Select-Best $cands $spec
    if ($best) { $items[$key]['REMA 1000'] = $best }
  }
} catch { Write-Warning "REMA feilet: $($_.Exception.Message)" }

$butikker = @($items.Values | ForEach-Object { $_.Keys } | Sort-Object -Unique)
$res = [ordered]@{
  oppdatert = $now.ToString('yyyy-MM-ddTHH:mm:ss')
  kilde = 'Oda (oda.com), Kassalapp (kassal.app) og REMA 1000 (rema.no, Laast pris)'
  butikker = $butikker
  varer = $items
}
$json = $res | ConvertTo-Json -Depth 6
[IO.File]::WriteAllText([IO.Path]::GetFullPath($Ut), $json, (New-Object Text.UTF8Encoding $false))
Write-Output "Lagret $Ut ($($butikker -join ', '))"
