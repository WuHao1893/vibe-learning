# Windows + Codex 安装或更新。兼容 Windows PowerShell 5.1 和 PowerShell 7。
[CmdletBinding()]
param(
    [string]$Repository = 'WuHao1893/vibe-learning',
    [string]$Ref = 'main',
    [string]$Source = $env:VIBE_LEARNING_SOURCE,
    [string]$Destination = $env:VIBE_LEARNING_DIR,
    [switch]$NoOpen
)
$ErrorActionPreference = 'Stop'
if ($env:OS -ne 'Windows_NT') { throw 'Use install.sh on macOS. This installer requires Windows.' }
if ($Repository -notmatch '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$' -or $Ref.StartsWith('-')) { throw 'Invalid GitHub repository or ref.' }
$nodeCommand = Get-Command node -ErrorAction Stop
$nodeMajor = & $nodeCommand.Source -p 'parseInt(process.versions.node)'
if ($LASTEXITCODE -ne 0 -or [int]$nodeMajor -lt 18) { throw 'Node.js 18 or newer is required.' }
if (-not $Destination) {
    $skillRoot = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $env:USERPROFILE '.codex' }
    $Destination = Join-Path $skillRoot 'skills\vibe-learning'
}
$Destination = [IO.Path]::GetFullPath($Destination)
if (Test-Path -LiteralPath $Destination) {
    if (-not (Test-Path -LiteralPath (Join-Path $Destination 'serve.mjs')) -or -not (Test-Path -LiteralPath (Join-Path $Destination 'SKILL.md'))) {
        throw "The destination contains other files: $Destination"
    }
}
if ($Source) {
    $Source = (Resolve-Path -LiteralPath $Source).Path
    if ($Source -eq $Destination -or $Destination.StartsWith($Source.TrimEnd('\') + '\', [StringComparison]::OrdinalIgnoreCase)) {
        throw 'Source and destination must be separate directories.'
    }
    if (-not (Test-Path -LiteralPath (Join-Path $Source 'backends\codex.mjs'))) { throw 'The source is not the Windows/Codex version.' }
    if (Test-Path -LiteralPath (Join-Path $Destination '.git')) { throw 'Use git pull to update a Git checkout; local copy would overwrite its files.' }
    New-Item -ItemType Directory -Path $Destination -Force | Out-Null
    Get-ChildItem -LiteralPath $Source -Force | Where-Object { $_.Name -notin @('.git','local','node_modules','.venv','venv') } | ForEach-Object {
        Copy-Item -LiteralPath $_.FullName -Destination $Destination -Recurse -Force
    }
} elseif (Test-Path -LiteralPath (Join-Path $Destination '.git')) {
    $origin = git -C $Destination remote get-url origin
    if ($LASTEXITCODE -ne 0 -or $origin.TrimEnd('/') -notin @("https://github.com/$Repository.git", "https://github.com/$Repository")) { throw 'The installed repository has a different origin.' }
    git -C $Destination pull --ff-only origin $Ref
    if ($LASTEXITCODE -ne 0) { throw 'Update failed; local changes were preserved.' }
} else {
    $staging = Join-Path ([IO.Path]::GetTempPath()) ('vibe-learning-' + [guid]::NewGuid().ToString('N'))
    try {
        git clone --depth 1 --branch $Ref "https://github.com/$Repository.git" $staging
        if ($LASTEXITCODE -ne 0) { throw 'GitHub download failed.' }
        if (-not (Test-Path -LiteralPath (Join-Path $staging 'backends\codex.mjs'))) { throw 'The downloaded repository does not contain the Codex backend.' }
        New-Item -ItemType Directory -Path $Destination -Force | Out-Null
        Get-ChildItem -LiteralPath $staging -Force | Where-Object { $_.Name -ne '.git' } | ForEach-Object {
            Copy-Item -LiteralPath $_.FullName -Destination $Destination -Recurse -Force
        }
    } finally {
        # Only remove the exact temporary clone created above.
        $tempRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\') + '\'
        if ($staging -and [IO.Path]::GetFullPath($staging).StartsWith($tempRoot, [StringComparison]::OrdinalIgnoreCase) -and (Split-Path $staging -Leaf) -match '^vibe-learning-[a-f0-9]{32}$') {
            Remove-Item -LiteralPath $staging -Recurse -Force -ErrorAction SilentlyContinue
        }
    }
}
$previousNoOpen = $env:VIBE_LEARNING_NO_OPEN
try {
    if ($NoOpen) { $env:VIBE_LEARNING_NO_OPEN = '1' }
    & $nodeCommand.Source (Join-Path $Destination 'setup.mjs')
    if ($LASTEXITCODE -ne 0) { throw 'Setup failed. The downloaded files were kept for troubleshooting.' }
} finally { $env:VIBE_LEARNING_NO_OPEN = $previousNoOpen }
