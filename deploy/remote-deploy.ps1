# Chay TREN SERVER (deploy.ps1 tu upload va goi). Khong chay tay o may dev.
param(
    [string]$Zip,
    [switch]$Rollback,
    [string]$Url = 'http://10.0.60.52:9003',
    [string]$Path = 'C:\inetpub\Web\MapCheckPT',
    [string]$BackupDir = 'C:\inetpub\Web\_backup\MapCheckPT',
    [int]$KeepBackups = 5
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$keep = @('App_Data', 'app_offline.htm')   # du lieu SQLite khong bao gio bi dong vao
$offline = Join-Path $Path 'app_offline.htm'

function Remove-AppFiles {
    # Xoa file cu (tru App_Data); thu lai vi IIS co the giu khoa file vai giay.
    for ($i = 1; $i -le 10; $i++) {
        try {
            Get-ChildItem $Path -Force | Where-Object { $keep -notcontains $_.Name } | Remove-Item -Recurse -Force
            return
        }
        catch { if ($i -eq 10) { throw } ; Start-Sleep -Seconds 1 }
    }
}

if ($Rollback) {
    $source = Get-ChildItem $BackupDir -Filter *.zip -ErrorAction SilentlyContinue | Sort-Object Name -Descending | Select-Object -First 1
    if (-not $source) { throw "Khong co backup trong $BackupDir" }
    Write-Host "    Rollback ve $($source.Name)"
    $sourceZip = $source.FullName
}
else {
    if (-not (Test-Path $Zip)) { throw "Khong thay goi $Zip" }
    $sourceZip = $Zip
    # Backup ban dang chay (khong gom App_Data) truoc khi tat site -> giam downtime.
    New-Item -ItemType Directory -Force $BackupDir | Out-Null
    $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
    $tmp = Join-Path $env:TEMP "mapcheckpt-bk-$stamp"
    New-Item -ItemType Directory -Force $tmp | Out-Null
    Get-ChildItem $Path -Force | Where-Object { $keep -notcontains $_.Name } | Copy-Item -Destination $tmp -Recurse -Force
    [IO.Compression.ZipFile]::CreateFromDirectory($tmp, (Join-Path $BackupDir "$stamp.zip"))
    Remove-Item $tmp -Recurse -Force
    Get-ChildItem $BackupDir -Filter *.zip | Sort-Object Name -Descending | Select-Object -Skip $KeepBackups | Remove-Item -Force
    Write-Host "    Backup: $BackupDir\$stamp.zip"
}

# app_offline.htm: ASP.NET Core Module tat app nhe nhang va nha khoa file.
Set-Content $offline '<!DOCTYPE html><meta charset="utf-8"><p style="font-family:sans-serif">Dang cap nhat, vui long tai lai sau vai giay...</p>' -Encoding UTF8
Start-Sleep -Seconds 2
try {
    Remove-AppFiles
    [IO.Compression.ZipFile]::ExtractToDirectory($sourceZip, $Path)
}
finally {
    Remove-Item $offline -Force -ErrorAction SilentlyContinue
}

if ($Rollback) { Remove-Item $sourceZip -Force }   # lan rollback sau se lui them 1 ban
else { Remove-Item $Zip -Force }

# Warm-up: khoi dong app + migration DB ngay, nguoi dung dau tien khong phai cho.
$r = Invoke-WebRequest "$Url/" -UseBasicParsing -TimeoutSec 90
Write-Host "    Server: $Url HTTP $($r.StatusCode)"
Remove-Item $PSCommandPath -Force -ErrorAction SilentlyContinue
