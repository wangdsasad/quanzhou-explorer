param(
    [ValidateRange(0, 27)]
    [int]$StartIndex = 0,

    [ValidateRange(1, 28)]
    [int]$Count = 28,

    [ValidateRange(1, 12)]
    [int]$Limit = 8,

    [switch]$SkipWeb
)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$runtimeHome = (Resolve-Path (Join-Path $root '..\..\..\v0.3\expansion\media\.agent-home')).Path
$env:HOME = $runtimeHome

if (-not (Get-Command agent-reach -ErrorAction SilentlyContinue)) {
    throw 'agent-reach was not found on PATH.'
}

$towns = @(
    @{ group = 'fz'; town = '丰泽街道'; slug = 'fengze'; aliases = '丰泽街 丰泽广场' },
    @{ group = 'fz'; town = '泉秀街道'; slug = 'quanxiu'; aliases = '泉秀街 浦西万达' },
    @{ group = 'fz'; town = '东湖街道'; slug = 'donghu'; aliases = '东湖公园 东湖街' },
    @{ group = 'fz'; town = '北峰街道'; slug = 'beifeng'; aliases = '泉州站 北峰工业区' },
    @{ group = 'fz'; town = '华大街道'; slug = 'huada'; aliases = '华侨大学泉州校区' },
    @{ group = 'fz'; town = '城东街道'; slug = 'chengdong'; aliases = '中骏世界城 城东街' },
    @{ group = 'fz'; town = '临海街道'; slug = 'linhai'; aliases = '法石 临海街道' },
    @{ group = 'lc'; town = '开元街道'; slug = 'kaiyuan'; aliases = '西湖 开元街道' },
    @{ group = 'lc'; town = '鲤中街道'; slug = 'lizhong'; aliases = '中山路 源和1916' },
    @{ group = 'lc'; town = '海滨街道'; slug = 'haibin'; aliases = '新门街 海滨街道' },
    @{ group = 'lc'; town = '江南街道'; slug = 'jiangnan'; aliases = '笋江 江南街道' },
    @{ group = 'lc'; town = '浮桥街道'; slug = 'fuqiao'; aliases = '浮桥街道 笋江路' },
    @{ group = 'lc'; town = '金龙街道'; slug = 'jinlong'; aliases = '南环路 金龙街道' },
    @{ group = 'lc'; town = '常泰街道'; slug = 'changtai'; aliases = '仙塘 常泰街道' },
    @{ group = 'jn'; town = '青阳街道'; slug = 'qingyang'; aliases = '晋江青阳 青阳街道' },
    @{ group = 'jn'; town = '西园街道'; slug = ' xiyuan'.Trim(); aliases = '晋江西园 西园街道' },
    @{ group = 'jn'; town = '罗山街道'; slug = 'luoshan'; aliases = '晋江罗山 罗山街道' },
    @{ group = 'jn'; town = '新塘街道'; slug = 'xintang'; aliases = '晋江新塘 新塘街道' },
    @{ group = 'jn'; town = '灵源街道'; slug = 'lingyuan'; aliases = '灵水 晋江灵源' },
    @{ group = 'jn'; town = '池店镇'; slug = 'chidian'; aliases = '晋江池店 池店镇' },
    @{ group = 'jn'; town = '西滨镇'; slug = 'xibin'; aliases = '晋江西滨 西滨镇' },
    @{ group = 'jn'; town = '紫帽镇'; slug = 'zimao'; aliases = '晋江紫帽 紫帽镇' },
    @{ group = 'js'; town = '磁灶镇'; slug = 'cizao'; aliases = '晋江磁灶 金交椅山窑址' },
    @{ group = 'js'; town = '内坑镇'; slug = 'neikeng'; aliases = '晋江内坑 晋江站' },
    @{ group = 'js'; town = '东石镇'; slug = 'dongshi'; aliases = '晋江东石 古寨' },
    @{ group = 'js'; town = '永和镇'; slug = 'yonghe'; aliases = '晋江永和 石材' },
    @{ group = 'js'; town = '英林镇'; slug = 'yinglin'; aliases = '晋江英林 服装' },
    @{ group = 'js'; town = '龙湖镇'; slug = 'longhu'; aliases = '晋江龙湖 纺织' }
)

$lastIndex = [Math]::Min($towns.Count, $StartIndex + $Count)
$evidencePath = Join-Path $root 'evidence.json'
$leadsPath = Join-Path $root 'leads.json'
$logPath = Join-Path $root 'search_log.json'
$utf8 = [System.Text.UTF8Encoding]::new($false)
$log = @(Get-Content -LiteralPath $logPath -Raw -Encoding UTF8 | ConvertFrom-Json)
$leads = [System.Collections.Generic.List[object]]::new()
foreach ($lead in @(Get-Content -LiteralPath $leadsPath -Raw -Encoding UTF8 | ConvertFrom-Json)) {
    $leads.Add($lead)
}
$seenLeadUrls = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::OrdinalIgnoreCase)
foreach ($lead in $leads) { if ($lead.url) { [void]$seenLeadUrls.Add([string]$lead.url) } }
$stopped = @{ web = [bool]$SkipWeb; bilibili = $false }
$stopwatch = [System.Diagnostics.Stopwatch]::StartNew()
$lastStart = @{ web = -100000; bilibili = -100000 }

function Write-JsonFile([string]$Path, [object]$Value) {
    $json = ConvertTo-Json -InputObject $Value -Depth 10
    [System.IO.File]::WriteAllText($Path, $json + "`n", $utf8)
}

function Get-SearchResponse([string]$Text) {
    $first = $Text.IndexOf('{')
    $last = $Text.LastIndexOf('}')
    if ($first -lt 0 -or $last -lt $first) { throw 'No JSON object in Agent Reach output.' }
    return ($Text.Substring($first, $last - $first + 1) | ConvertFrom-Json)
}

for ($index = $StartIndex; $index -lt $lastIndex; $index++) {
    $target = $towns[$index]
    $webQuery = "site:tv.cctv.com $($target.town) $($target.aliases) 泉州 实景 视频"
    $biliQuery = "泉州 $($target.town) $($target.aliases) 步行 骑行 行车 实拍 POV"
    foreach ($platform in @('web', 'bilibili')) {
        $query = if ($platform -eq 'web') { $webQuery } else { $biliQuery }
        $searchId = "v04-$($target.slug)-$platform"
        if ($stopped[$platform]) {
            $log += [pscustomobject]@{
                id = $searchId; group = $target.group; town = $target.town; platform = $platform
                query = $query; status = 'skipped_after_channel_stop'; result_count = 0; results = @()
                note = 'A prior Agent Reach stop state ended searches for this platform in this batch.'
            }
            Write-JsonFile $logPath $log
            continue
        }

        $elapsed = $stopwatch.ElapsedMilliseconds - $lastStart[$platform]
        if ($elapsed -lt 11000) { Start-Sleep -Milliseconds (11000 - [int]$elapsed) }
        $lastStart[$platform] = $stopwatch.ElapsedMilliseconds
        $raw = ''
        try {
            if ($platform -eq 'web') {
                $raw = (& agent-reach web search $query --limit $Limit 2>&1 | Out-String)
            } else {
                $raw = (& agent-reach bilibili search $query --limit $Limit 2>&1 | Out-String)
            }
            $response = Get-SearchResponse $raw
            $status = if ($response.ok) { 'ok' } else { [string]$response.error.code }
            $rows = @()
            foreach ($item in @($response.items | Select-Object -First $Limit)) {
                $summary = [string]$item.text
                if ($summary.Length -gt 450) { $summary = $summary.Substring(0, 450) }
                $rows += [pscustomobject]@{
                    title = [string]$item.title; url = [string]$item.url; author = [string]$item.author
                    published_at = $item.published_at; summary = $summary
                }
                if ($item.url -and $seenLeadUrls.Add([string]$item.url)) {
                    $hostName = ''
                    try { $hostName = ([uri]$item.url).Host.ToLowerInvariant() } catch {}
                    $disposition = 'metadata_only_uninspected'
                    if ($hostName -match '(^|\.)youtube\.com$|(^|\.)youtu\.be$|(^|\.)xbeibeix\.com$') {
                        $disposition = 'not_opened_due_to_existing_access_stop'
                    } elseif ($hostName -match '(^|\.)vjshi\.com$|(^|\.)aigei\.com$') {
                        $disposition = 'not_used_commercial_stock_or_download_listing'
                    }
                    $leads.Add([pscustomobject]@{
                        id = "lead-$($target.group)-$($target.slug)-$platform-$($leads.Count + 1)"
                        group = $target.group; town = $target.town; platform = $platform
                        title = [string]$item.title; url = [string]$item.url; author = [string]$item.author
                        query = $query; summary = $summary; visual_status = 'uninspected'
                        disposition = $disposition
                    })
                }
            }
            $entry = [pscustomobject]@{
                id = $searchId; group = $target.group; town = $target.town; platform = $platform
                query = $query; status = $status; result_count = @($response.items).Count; results = $rows
                note = 'Search results are leads only. No title or summary is treated as a viewed frame.'
            }
            if (-not $response.ok -and $response.error.code -in @('NEED_LOGIN','RATE_LIMITED','PLATFORM_BLOCKED','BUSY','TIMEOUT')) {
                $stopped[$platform] = $true
                $entry.note = "Channel stopped after $($response.error.code). No backend, account, or login fallback was attempted."
            }
        } catch {
            $entry = [pscustomobject]@{
                id = $searchId; group = $target.group; town = $target.town; platform = $platform
                query = $query; status = 'unparsed_or_command_error'; result_count = 0; results = @()
                note = $_.Exception.Message
            }
        }
        $log += $entry
        Write-JsonFile $logPath $log
        Write-JsonFile $leadsPath @($leads)
        Write-Output ("{0}/{1} {2} {3} {4} {5}" -f ($index + 1), $towns.Count, $target.town, $platform, $entry.status, $entry.result_count)
    }
}

Write-JsonFile $evidencePath @(Get-Content -LiteralPath $evidencePath -Raw -Encoding UTF8 | ConvertFrom-Json)
Write-Output ("completed start={0} count={1} log_entries={2} leads={3} evidence={4}" -f $StartIndex, ($lastIndex - $StartIndex), $log.Count, $leads.Count, @((Get-Content -LiteralPath $evidencePath -Raw -Encoding UTF8 | ConvertFrom-Json)).Count)
