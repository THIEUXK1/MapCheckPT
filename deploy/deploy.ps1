# Deploy MapCheckPT len IIS server bang 1 lenh.
#   .\deploy\deploy.cmd             -> build + upload + thay ban moi (giu App_Data)
#   .\deploy\deploy.cmd -Rollback   -> quay ve ban backup gan nhat tren server
# Yeu cau: SSH key da dang nhap duoc $Server (ssh/scp cua Windows OpenSSH hoac Git).
[CmdletBinding()]
param(
    [switch]$Rollback,
    [string]$Server = 'thieuxk@10.0.60.52',
    [string]$Url = 'http://10.0.60.52:9003'
)
$ErrorActionPreference = 'Stop'
$sw = [Diagnostics.Stopwatch]::StartNew()
$root = Split-Path $PSScriptRoot -Parent
$work = Join-Path $env:TEMP 'MapCheckPT-deploy'
$remoteStage = 'C:/inetpub/Web'          # thu muc da ton tai tren server
$sshOpts = @('-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10')

function Write-Step([string]$Message) { Write-Host "==> $Message" -ForegroundColor Cyan }
function Assert-Exit([string]$What) { if ($LASTEXITCODE -ne 0) { throw "$What that bai (exit $LASTEXITCODE)" } }

$toUpload = @(Join-Path $PSScriptRoot 'remote-deploy.ps1')

if (-not $Rollback) {
    Push-Location $root
    try {
        $dirty = git status --porcelain 2>$null
        if ($dirty) { Write-Host "Canh bao: co thay doi chua commit - van deploy ban dang co trong thu muc." -ForegroundColor Yellow }

        Write-Step 'Build Release'
        if (Test-Path $work) { Remove-Item $work -Recurse -Force }
        $publish = Join-Path $work 'publish'
        # win-x64: chi kem native SQLite cua Windows (bo ~30 MB linux/osx/arm). Runtime .NET dung ban da cai tren server.
        dotnet publish MapCheckPT.csproj -c Release -r win-x64 --self-contained false -o $publish --nologo -v q -clp:ErrorsOnly
        Assert-Exit 'dotnet publish'
    }
    finally { Pop-Location }

    # Khong bao gio day DB/cau hinh dev len server.
    foreach ($p in 'App_Data', 'appsettings.Development.json') {
        $t = Join-Path $publish $p
        if (Test-Path $t) { Remove-Item $t -Recurse -Force }
    }

    Write-Step 'Nen goi'
    $zip = Join-Path $work 'mapcheckpt-deploy.zip'
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [IO.Compression.ZipFile]::CreateFromDirectory($publish, $zip, [IO.Compression.CompressionLevel]::Optimal, $false)
    $toUpload += $zip
    Write-Host ("    {0:N1} MB" -f ((Get-Item $zip).Length / 1MB))
}

Write-Step "Upload len $Server"
& scp -q @sshOpts @toUpload "${Server}:$remoteStage/"
Assert-Exit 'scp'

Write-Step 'Cap nhat tren server'
$remoteArgs = "-Url $Url"
if ($Rollback) { $remoteArgs += ' -Rollback' } else { $remoteArgs += " -Zip $remoteStage/mapcheckpt-deploy.zip" }
& ssh @sshOpts $Server "powershell -NoProfile -ExecutionPolicy Bypass -File $remoteStage/remote-deploy.ps1 $remoteArgs"
Assert-Exit 'Remote deploy'

Write-Step 'Kiem tra tu may nay'
$r = Invoke-WebRequest "$Url/Map" -UseBasicParsing -TimeoutSec 60
Write-Host ("OK - $Url/Map HTTP {0} - {1:N0}s" -f $r.StatusCode, $sw.Elapsed.TotalSeconds) -ForegroundColor Green
