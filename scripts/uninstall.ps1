# Coliez Studio - kaldırma: Premiere eklenti iznini (PlayerDebugMode) kurulumdan önceki hâline döndürür.
#
#   (parametresiz)  yalnızca kayıt defteri ayarını geri alır (runtime\cep_debug.json'daki eski değerlere)
#   -RemoveFiles    ayrıca eklenti klasörünü, çalışma ortamını (%LOCALAPPDATA%\ColiezAutoCut) ve ASCII model klasörünü siler
#   -RemoveSettings (-RemoveFiles ile) kişinin ayarlarını, sohbetlerini ve kanal bilgilerini de siler; verilmezse bunlar kalır ve yeniden kurunca geri gelir
#
# Projelerde kullanılan abone panellerine (%LOCALAPPDATA%\ColiezAutoCut\panel), kullanıcının kendi videolarına, Masaüstü\Coliez Studio çıktılarına ve Belgeler\Coliez Studio kaydına dokunulmaz.
param(
  [string]$Lang = '',
  [switch]$Panel,
  [switch]$RemoveFiles,
  [switch]$RemoveSettings
)
. (Join-Path $PSScriptRoot 'common.ps1')

$f = Join-Path $RT 'cep_debug.json'
if (Test-Path $f) {
  try {
    $rec = Get-Content $f -Raw -Encoding UTF8 | ConvertFrom-Json
    foreach ($p in $rec.PSObject.Properties) {
      if ($p.Name -notmatch '^\d{1,3}$') { continue }
      $k = "HKCU:\Software\Adobe\CSXS.$($p.Name)"
      if (-not (Test-Path $k)) { continue }
      if ($null -eq $p.Value) {
        Remove-ItemProperty -Path $k -Name 'PlayerDebugMode' -ErrorAction SilentlyContinue
        $item = Get-Item $k -ErrorAction SilentlyContinue
        if ($item -and $item.ValueCount -eq 0 -and $item.SubKeyCount -eq 0) { Remove-Item $k -Force -ErrorAction SilentlyContinue }
      } else {
        Set-ItemProperty -Path $k -Name 'PlayerDebugMode' -Value ([string]$p.Value) -Type String
      }
      Say "• CSXS.$($p.Name): eski ayar geri yüklendi" "• CSXS.$($p.Name): previous setting restored"
    }
    Remove-Item $f -Force -ErrorAction SilentlyContinue
  } catch { Say "⚠ $($_.Exception.Message)" "⚠ $($_.Exception.Message)" }
} else {
  Say '• Geri alınacak eklenti izni kaydı yok.' '• No extension permission record to restore.'
}

if ($RemoveFiles) {
  $hf = Read-Ptr 'hf_home.txt'
  # yalnızca bizim adlandırdığımız model klasörü silinir
  if ($hf -and $hf -match '\\(hf-[0-9a-f]{10}|ColiezAutoCut-[0-9a-f]{10}\\hf)$' -and (Test-Path -LiteralPath $hf)) {
    Remove-Item -LiteralPath $hf -Recurse -Force -ErrorAction SilentlyContinue
  }
  $ext = [IO.Path]::GetFullPath($ExtDir)
  $root = Split-Path -Parent $RT   # %LOCALAPPDATA%\ColiezAutoCut
  $keep = @('panel', 'ayar', 'kanal', 'logos')
  if ($RemoveSettings) { $keep = @('panel') }
  # sohbetler ve ayarlar ayrıca Premiere'in panel deposunda durur: yalnızca bu panelin klasörleri
  $store = @()
  if ($RemoveSettings -and $env:TEMP) {
    $store = @(Get-ChildItem -LiteralPath (Join-Path $env:TEMP 'cep_cache') -Directory -Filter 'PPRO_*_com.coliez.autocut.main' -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })
    foreach ($s in $store) { Remove-Item -LiteralPath $s -Recurse -Force -ErrorAction SilentlyContinue }
  }
  # panel\ kalır: timeline'a konan abone panelleri oradan oynar, silinirse kullanıcının projelerinde "eksik ortam" çıkar
  if ((Split-Path -Leaf $root) -eq 'ColiezAutoCut' -and (Test-Path -LiteralPath $root)) {
    Get-ChildItem -LiteralPath $root -Force | Where-Object { $keep -notcontains $_.Name } | ForEach-Object { Remove-Item -LiteralPath $_.FullName -Recurse -Force -ErrorAction SilentlyContinue }
    if ($hf -and (Test-Path -LiteralPath $hf)) { New-Item -ItemType Directory -Force -Path $RT | Out-Null; Write-Ptr 'hf_home.txt' $hf }   # kilitli model klasörünün yeri sonraki denemede bilinsin
    if (-not (Get-ChildItem -LiteralPath $root -Force -Recurse -File -ErrorAction SilentlyContinue)) { Remove-Item -LiteralPath $root -Recurse -Force -ErrorAction SilentlyContinue }
  }
  if ((Test-Path (Join-Path $ext 'CSXS\manifest.xml')) -and -not (Test-Path (Join-Path $ext '.git'))) {
    Remove-Item -LiteralPath $ext -Recurse -Force -ErrorAction SilentlyContinue
  }
  # açık Premiere ya da çalışan bir araç dosyayı kilitlediyse "silindi" denmez, kalan klasörler söylenir
  $left = @()
  if (Test-Path -LiteralPath $root) { $left += @(Get-ChildItem -LiteralPath $root -Force -ErrorAction SilentlyContinue | Where-Object { $keep -notcontains $_.Name } | ForEach-Object { $_.FullName }) }
  if ($hf -and (Test-Path -LiteralPath $hf) -and $hf -match '\\(hf-[0-9a-f]{10}|ColiezAutoCut-[0-9a-f]{10}\\hf)$') { $left += $hf }
  $left += @($store | Where-Object { Test-Path -LiteralPath $_ })
  if ((Test-Path -LiteralPath $ext) -and -not (Test-Path (Join-Path $ext '.git'))) { $left += $ext }
  if ($left.Count) {
    Say ('⚠ Bazı dosyalar kullanımda olduğu için silinemedi: ' + ($left -join ', ') + '. Premiere''i kapatıp tekrar çalıştır.') ('⚠ Some files are in use and could not be removed: ' + ($left -join ', ') + '. Close Premiere and run this again.')
    exit 1
  }
  Say '✔ Coliez Studio dosyaları silindi.' '✔ Coliez Studio files removed.'
  if (-not $RemoveSettings) { Say '• Ayarların, sohbetlerin ve kanal bilgilerin duruyor: yeniden kurunca geri gelir. Onları da silmek için -RemoveSettings ekle.' '• Your settings, chats and channel info are kept and come back when you reinstall. Add -RemoveSettings to delete them too.' }
}
Write-Host 'UNINSTALLED'
