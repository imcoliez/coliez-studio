'use strict';
// node --test tests/setupsafe.test.js : kurulum betiklerinin sorunlu durumlari (bos isaret dosyasi, yedek klasoru, disk dolu, imza).
// Gercek kurulum calismaz, internete cikilmaz: islevler gecici bir LOCALAPPDATA icinde tek tek denenir.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path');
const cp = require('child_process');
const ROOT = path.join(__dirname, '..'), WIN = { skip: process.platform !== 'win32' };
const PS = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');

function runPs(body) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'coliez kurulum ğ-'));
  try {
    const file = path.join(dir, 't.ps1');
    const q = (p) => "'" + p.replace(/'/g, "''") + "'";
    fs.writeFileSync(file, '\uFEFF' + [
      "$ErrorActionPreference = 'Stop'",
      `. ${q(path.join(ROOT, 'scripts', 'common.ps1'))}`,
      // setup-ai.ps1 calistirilmaz, yalnizca adi verilen islevleri alinir
      `$ast = [Management.Automation.Language.Parser]::ParseFile(${q(path.join(ROOT, 'scripts', 'setup-ai.ps1'))}, [ref]$null, [ref]$null)`,
      'function Get-AiFunction([string]$n) { $ast.Find({ param($x) $x -is [Management.Automation.Language.FunctionDefinitionAst] -and $x.Name -eq $n }, $true).Extent.Text }',
      body
    ].join('\r\n'), 'utf8');
    const r = cp.spawnSync(PS, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', file], { encoding: 'utf8', windowsHide: true, env: Object.assign({}, process.env, { LOCALAPPDATA: dir }) });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    return r.stdout;
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

test('a pointer or stamp file emptied by a power cut does not stop the setup', WIN, () => {
  const out = runPs(`
    [IO.File]::WriteAllText((Join-Path $RT 'python.txt'), '')
    "PTR=[$(Read-Ptr 'python.txt')]"
    Write-Ptr 'python.txt' ' C:\\a b\\python.exe '
    "DOLU=[$(Read-Ptr 'python.txt')]"
    foreach ($n in 'Get-Len', 'Get-OkStamp', 'Set-OkMarker', 'Test-Executable', 'Test-Downloaded') { Invoke-Expression (Get-AiFunction $n) }
    function Get-Sha($p) { return (Get-Sha256 $p[0]).ToUpper() }
    $dest = Join-Path $RT 'm.gguf'; [IO.File]::WriteAllText($dest, 'model'); [IO.File]::WriteAllText("$dest.ok", '')
    $f = [pscustomobject]@{ dest = 'm.gguf'; size = 5; sha256 = (Get-Sha256 $dest); kind = '' }
    "MODEL=$(Test-Downloaded $f)"`);
  assert.match(out, /PTR=\[\]/);
  assert.match(out, /DOLU=\[C:\\a b\\python\.exe\]/);
  assert.match(out, /MODEL=True/);
});

test('a big file kept whole in the backup folder is copied, not downloaded in pieces', WIN, () => {
  const out = runPs(`
    foreach ($n in 'Get-Len', 'Get-Sources', 'New-Pieces', 'Join-Tmp') { Invoke-Expression (Get-AiFunction $n) }
    $SplitMin = 100; $MaxPieces = 4; $Man = [pscustomobject]@{ mirror = $MirrorBase }
    $kit = Join-Path $RT 'kit.bin'; [IO.File]::WriteAllText($kit, 'x' * 400)
    $script:HasKit = $true
    function Get-KitDirs { if ($script:HasKit) { return @($RT) } return @() }
    function Get-KitFile([string]$u) { if ($script:HasKit -and $u -eq ($MirrorBase + 'kit.bin')) { return $kit } return '' }
    function New-File { [pscustomobject]@{ dest = 'speech.onnx'; size = 400; parts = 0; urls = @('https://example.invalid/kit.bin', ($MirrorBase + 'kit.bin')) } }
    $src = Get-Sources (New-File)
    $pc = New-Pieces $src[0]
    "PARCA=$(@($src[0]).Count) HAZIR=$($pc[0].Done)"
    $script:HasKit = $false
    $src = Get-Sources (New-File)
    "INTERNET=$(@($src[0]).Count)"`);
  assert.match(out, /PARCA=1 HAZIR=True/);
  assert.match(out, /INTERNET=4/);
});

test('VC++: when the Microsoft address gives a file with another signature, our own copy is tried', WIN, () => {
  const out = runPs(`
    $script:Tried = @(); $script:Started = 0
    function Test-Vc { return $false }
    function Get-Url([string[]]$Urls, [string]$OutFile, [int]$MinBytes, [switch]$VerifiedByCaller) { $script:Tried += ($Urls -join ","); [IO.File]::WriteAllText($OutFile, 'sahte'); return $true }
    function Start-Process { $script:Started++; return [pscustomobject]@{ ExitCode = 0 } }
    function Get-AuthenticodeSignature([string]$LiteralPath) {
      $who = $(if ($script:GoodAt -eq $script:Tried.Count) { $VcSigner } else { 'CN=Baska' })
      return [pscustomobject]@{ Status = 'Valid'; SignerCertificate = [pscustomobject]@{ Subject = $who } }
    }
    $script:GoodAt = 2; $r = Install-Vc
    "YEDEK=$r DENEME=$($script:Tried.Count) CALISAN=$($script:Started)"
    $script:Tried = @(); $script:Started = 0; $script:GoodAt = 9; $r = Install-Vc
    "SAHTE=$r DENEME=$($script:Tried.Count) CALISAN=$($script:Started)"`);
  assert.match(out, /YEDEK=True DENEME=2 CALISAN=1/);
  assert.match(out, /SAHTE=False DENEME=2 CALISAN=0/);
});

test('drive letter i: works on Turkish Windows', WIN, () => {
  const out = runPs(`[Threading.Thread]::CurrentThread.CurrentCulture = 'tr-TR'; "SURUCU=$([int][char](Get-DriveKey 'i:\\x')[0])"`);
  assert.match(out, /SURUCU=73\b/);
});

test('a full disk (curl 23) keeps the downloaded part', () => {
  const s = fs.readFileSync(path.join(ROOT, 'scripts', 'setup-ai.ps1'), 'utf8');
  assert.match(s, /Switch-Source \$j "curl \$r" \(\$net -or \$r -eq '23'\)/);
});

test('scripts stay readable for PowerShell 5.1: BOM and no syntax error', WIN, () => {
  const names = ['common.ps1', 'setup-ai.ps1', 'setup-runtime.ps1'];
  for (const n of names) assert.equal(fs.readFileSync(path.join(ROOT, 'scripts', n)).slice(0, 3).toString('hex'), 'efbbbf', n);
  const dir = path.join(ROOT, 'scripts').replace(/'/g, "''");
  const out = runPs(names.map((n) => `$e = $null; [void][Management.Automation.Language.Parser]::ParseFile('${dir}\\${n}', [ref]$null, [ref]$e); "${n}=$(@($e).Count)"`).join('\r\n'));
  for (const n of names) assert.ok(out.includes(n + '=0'), out);
});

test('extension folder with # in its path: main.js and boot.js decode it fully', () => {
  for (const f of ['main.js', 'boot.js']) {
    const s = fs.readFileSync(path.join(ROOT, 'js', f), 'utf8');
    assert.match(s, /decodeURIComponent\((?:cep|window\.__adobe_cep__)\.getSystemPath\('extension'\)\)/, f);
    assert.doesNotMatch(s, /decodeURI\(/, f);
  }
});

test('yarım inen dosya boş yer hesabına ikinci kez sayılmaz', WIN, () => {
  const out = runPs(`
    Invoke-Expression (Get-AiFunction 'Get-PartBytes')
    New-Item -ItemType Directory -Force -Path (Join-Path $RT 'm') | Out-Null
    $f = [pscustomobject]@{ dest = 'm/x.gguf'; size = 1000 }
    "YOK=$(Get-PartBytes $f)"
    [IO.File]::WriteAllText((Join-Path $RT 'm\\x.gguf.s0.p1'), 'x' * 300); [IO.File]::WriteAllText((Join-Path $RT 'm\\x.gguf.s0.p2.tmp'), 'x' * 100); [IO.File]::WriteAllText((Join-Path $RT 'm\\y.gguf.s0.p1'), 'x' * 50)
    "VAR=$(Get-PartBytes $f)"
    [IO.File]::WriteAllText((Join-Path $RT 'm\\x.gguf.s1.p1'), 'x' * 900)
    "UST=$(Get-PartBytes $f)"`);
  assert.match(out, /YOK=0\b/); assert.match(out, /VAR=400\b/); assert.match(out, /UST=1000\b/);
  assert.match(fs.readFileSync(path.join(ROOT, 'scripts', 'setup-ai.ps1'), 'utf8'), /\$room = .*Get-PartBytes \$f/);
});

test('"Tekrar dene": reddedilen VC++ izni yeni kurulumda yeniden sorulur', WIN, () => {
  const src = fs.readFileSync(path.join(ROOT, 'scripts', 'setup-runtime.ps1'), 'utf8'), a = src.indexOf("Remove-Item -LiteralPath (Join-Path $RT 'vc_declined.txt')"), b = src.indexOf('if (-not (Install-Vc))');
  assert.ok(a > 0 && a < b);
  const out = runPs(`
    function Test-Vc { return $false }
    $script:Asked = 0
    function Get-Url { $script:Asked++; return $false }
    Write-Ptr 'vc_declined.txt' 'x'
    [void](Install-Vc); "ONCE=$($script:Asked)"
    ${src.slice(a, src.indexOf('\n', a)).trim()}
    [void](Install-Vc); "SONRA=$($script:Asked)"`);
  assert.match(out, /ONCE=0\b/); assert.match(out, /SONRA=2\b/);
});

test('disk space: only the speech models that are missing are counted', WIN, () => {
  const out = runPs(`
    $script:Hub = Join-Path $RT 'hub'
    function Get-HfHub { return $script:Hub }
    function Show-Need($n) { "$n=$([math]::Round((@((Get-CoreNeed).Values) | Measure-Object -Sum).Sum, 1).ToString([Globalization.CultureInfo]::InvariantCulture))" }
    Show-Need 'HIC'
    foreach ($m in 'small', 'large-v3-turbo', 'medium') {
      $d = Join-Path $script:Hub "models--x--faster-whisper-$m\\snapshots\\1"; New-Item -ItemType Directory -Force -Path $d | Out-Null
      [IO.File]::WriteAllText((Join-Path $d 'model.bin'), 'x')
      Show-Need $m
    }`), n = (k) => +new RegExp(`^${k}=(.+)$`, 'm').exec(out)[1];
  const all = n('HIC'), none = n('medium');
  assert.ok(Math.abs(all - none - 3.5) < 0.11, out);
  assert.ok(n('small') < all - 0.3 && n('small') > none + 2.5, out);
  assert.ok(n('large-v3-turbo') < none + 1.7 && n('large-v3-turbo') > none + 1.2, out);
});

// islevler betigin kendisinden alinir, betik calistirilmaz
const take = (file, ...names) => `$a2 = [Management.Automation.Language.Parser]::ParseFile('${path.join(ROOT, 'scripts', file).replace(/'/g, "''")}', [ref]$null, [ref]$null)
    foreach ($n in ${names.map((n) => `'${n}'`).join(', ')}) { Invoke-Expression ($a2.Find({ param($x) $x -is [Management.Automation.Language.FunctionDefinitionAst] -and $x.Name -eq $n }, $true).Extent.Text) }`;

test('the version number is copied last: an interrupted update can be tried again', WIN, () => {
  const out = runPs(`
    ${take('update-extension.ps1', 'Copy-Tree')}
    $from = Join-Path $RT 'yeni'; $to = Join-Path $RT 'kurulu'
    New-Item -ItemType Directory -Force -Path "$from\\CSXS", "$from\\js", $to | Out-Null
    'm' | Set-Content "$from\\CSXS\\manifest.xml"; 'j' | Set-Content "$from\\js\\main.js"
    $script:order = @(); $real = \${function:Run}
    function Run([string]$Exe, [string[]]$Argv) { $r = & $real $Exe $Argv; $script:order += "$(Test-Path "$to\\js\\main.js")/$(Test-Path "$to\\CSXS\\manifest.xml")"; return $r }
    "OK=$(Copy-Tree $from $to @())"
    "SIRA=$($script:order -join ' ')"`);
  assert.match(out, /OK=True/);
  assert.match(out, /SIRA=True\/False True\/True/);
});

test('a part that was rolled back on this PC is not installed again', WIN, () => {
  const out = runPs(`
    ${take('setup-runtime.ps1', 'Install-Fw', 'Install-Ffmpeg')}
    $Mode = 'update'
    function Get-Core { [pscustomobject]@{ faster_whisper = [pscustomobject]@{ version = '9.9' }; ffmpeg = [pscustomobject]@{ version = '9.9'; dest = 'f.zip'; urls = @('https://x'); sha256 = 'x' } } }
    function Test-Fw($p) { $script:Out = 'FWOK 1.0'; return $true }
    function Test-Ff($p) { return ($p -eq 'eski-ffmpeg') }
    function Get-Uv { $script:asked = 'UV'; return $null }
    function New-FwEnvSystem { return $null }
    function Get-Url { $script:asked = 'URL'; return $false }
    Write-Ptr 'python.txt' 'eski-python'; Write-Ptr 'ffmpeg.txt' 'eski-ffmpeg'
    foreach ($bad in '{"python":["9.9"],"ffmpeg":["9.9"]}', '{}') {
      Write-Ptr 'bad.json' $bad
      $script:asked = ''; $a = Install-Fw; "FW=$a/$($script:asked)"
      $script:asked = ''; $a = Install-Ffmpeg; "FF=$a/$($script:asked)"
    }`);
  assert.deepEqual(out.match(/^F[WF]=.*$/gm).map((x) => x.trim()), ['FW=eski-python/', 'FF=eski-ffmpeg/', 'FW=eski-python/UV', 'FF=eski-ffmpeg/URL']);
});

test('a package folder with square brackets is read', WIN, () => {
  const out = runPs(`
    $d = Join-Path $RT 'indirilen [1]'; [IO.Directory]::CreateDirectory($d) | Out-Null
    [IO.File]::WriteAllText("$d\\package.sig.json", '{"payload":"YQ==","sig":"YQ=="}')
    "SONUC=$(Test-PackageFiles $d)"`);
  assert.match(out, /SONUC=imza geçersiz/);
});

test('Premiere folders: the new name counts, Elements and Rush do not; the panel permission covers a later upgrade', WIN, () => {
  const out = runPs(`
    ${take('setup-runtime.ps1', 'Get-CepVersions')}
    $env:ProgramFiles = Join-Path $RT 'pf'; $env:ProgramW6432 = $env:ProgramFiles
    foreach ($n in 'Adobe Premiere Pro 2025', 'Adobe Premiere 2026', 'Adobe Premiere Pro (Beta)', 'Adobe Premiere Pro CC 2019', 'Adobe Premiere Elements 2024', 'Adobe Premiere Rush') { New-Item -ItemType Directory -Force -Path "$env:ProgramFiles\\Adobe\\$n" | Out-Null }
    "VAR=$((@(Get-PremiereDirs) | ForEach-Object { $_.Name } | Sort-Object) -join '|')"
    "CEP=$((Get-CepVersions) -join ',')"
    "SURUM=$(Get-PremiereMajor "$env:ProgramFiles\\Adobe\\Adobe Premiere 2026")"`);
  assert.match(out, /VAR=Adobe Premiere 2026\|Adobe Premiere Pro \(Beta\)\|Adobe Premiere Pro 2025\|Adobe Premiere Pro CC 2019\r?\n/);
  assert.match(out, /CEP=11,12/);
  assert.match(out, /SURUM=0/);
});

test('removing the settings also empties the panel store, and only that; a locked model folder is remembered', WIN, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'coliez kaldir-')), at = (...p) => path.join(dir, ...p);
  const put = (f, t) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t || 'x'); };
  try {
    // betik sahte bir kurulumun icinden, sahte klasorlerle calisir: gercek ayarlara dokunamaz
    for (const f of ['common.ps1', 'uninstall.ps1']) { fs.mkdirSync(at('ext', 'scripts'), { recursive: true }); fs.copyFileSync(path.join(ROOT, 'scripts', f), at('ext', 'scripts', f)); }
    put(at('ext', 'CSXS', 'manifest.xml'));
    put(at('la', 'ColiezAutoCut', 'ayar', 'ayarlar.json'));
    const ours = at('tmp', 'cep_cache', 'PPRO_25.0_com.coliez.autocut.main', 'a'), other = at('tmp', 'cep_cache', 'PPRO_25.0_com.baska.panel', 'a'), hf = at('hf-0123456789');
    put(ours); put(other); put(path.join(hf, 'model.bin'));
    put(at('la', 'ColiezAutoCut', 'runtime', 'hf_home.txt'), hf);
    const run = () => cp.spawnSync(PS, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', at('ext', 'scripts', 'uninstall.ps1'), '-Lang', 'tr', '-RemoveFiles', '-RemoveSettings'],
      { encoding: 'utf8', windowsHide: true, cwd: dir, env: Object.assign({}, process.env, { LOCALAPPDATA: at('la'), APPDATA: at('ra'), TEMP: at('tmp'), TMP: at('tmp') }) });
    const held = cp.spawnSync(PS, ['-NoProfile', '-Command', `$s = [IO.File]::Open('${path.join(hf, 'model.bin')}', 'Open', 'Read', 'None'); & '${at('ext', 'scripts', 'uninstall.ps1')}' -Lang tr -RemoveFiles -RemoveSettings; $s.Close()`],
      { encoding: 'utf8', windowsHide: true, cwd: dir, env: Object.assign({}, process.env, { LOCALAPPDATA: at('la'), APPDATA: at('ra'), TEMP: at('tmp'), TMP: at('tmp') }) });
    assert.match(held.stdout, /silinemedi/, held.stdout + held.stderr);
    assert.ok(!fs.existsSync(ours) && fs.existsSync(other));
    assert.equal(fs.readFileSync(at('la', 'ColiezAutoCut', 'runtime', 'hf_home.txt'), 'utf8').trim(), hf);
    for (const f of ['common.ps1', 'uninstall.ps1']) { fs.mkdirSync(at('ext', 'scripts'), { recursive: true }); fs.copyFileSync(path.join(ROOT, 'scripts', f), at('ext', 'scripts', f)); }
    put(at('ext', 'CSXS', 'manifest.xml'));
    const again = run();
    assert.match(again.stdout, /UNINSTALLED/, again.stdout + again.stderr);
    assert.ok(!fs.existsSync(hf) && !fs.existsSync(at('la', 'ColiezAutoCut')));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('when the panel cannot be copied the installer stops before the big downloads', () => {
  const ps = fs.readFileSync(path.join(ROOT, 'scripts', 'install.ps1'), 'utf8'), cs = fs.readFileSync(path.join(ROOT, 'installer', 'Kurulum.cs'), 'utf8');
  assert.match(ps, /if \(\$rc -ge 8\) \{[\s\S]{0,400}?exit 7/);
  assert.match(cs, /ExitBadPackage = 6, ExitNoCopy = 7/);
  assert.match(cs, /code1 == ExitBadPackage \|\| code1 == ExitNoCopy\)[^\n]*return;/);
});

test('setup puts the parts into the installed panel, not into the temporary package', () => {
  const s = fs.readFileSync(path.join(ROOT, 'scripts', 'install.ps1'), 'utf8');
  const load = s.indexOf("'common.ps1')"), set = s.indexOf('$ExtDir = $dst'), use = s.indexOf("'scripts\\setup-runtime.ps1'");
  assert.ok(load > 0 && set > load && use > set);
  assert.equal(s.split('common.ps1').length, 2);
});

test('disk full while appending a resumed piece: the piece is left as it was, not half appended', WIN, () => {
  const out = runPs(`
    foreach ($n in 'Get-Len', 'Join-Tmp') { Invoke-Expression (Get-AiFunction $n) }
    $p = Join-Path $RT 'm.p1'; [IO.File]::WriteAllText($p, 'x' * 10)
    [IO.File]::WriteAllText("$p.tmp", 'y' * 3MB)
    # okuma yarida hata verir (dolu diskte yazma gibi): ilk parcalar coktan eklenmistir
    $h = [IO.File]::Open("$p.tmp", 'Open', 'Read', 'ReadWrite'); $h.Lock(2MB, 1MB)
    try { [void](Join-Tmp $p 4MB); "HATA=yok" } catch { "HATA=var" }
    $h.Unlock(2MB, 1MB); $h.Dispose()
    "BOY=$(Get-Len $p) TMP=$(Get-Len "$p.tmp")"
    "SONRA=$(Join-Tmp $p 4MB) $(Get-Len $p)"`);
  assert.match(out, /HATA=var/);
  assert.match(out, /BOY=10 TMP=3145728/);
  assert.match(out, /SONRA=True 3145738/);
});

test('an update retried after it was cut off keeps the good backup of the old version', WIN, () => {
  const out = runPs(`
    ${take('update-extension.ps1', 'Copy-Tree', 'Get-ExtVersion', 'Backup-Current')}
    $ExtDir = Join-Path $RT 'kurulu'
    New-Item -ItemType Directory -Force -Path "$ExtDir\\CSXS", "$ExtDir\\js" | Out-Null
    '<ExtensionManifest ExtensionBundleVersion="2.0.0" />' | Set-Content "$ExtDir\\CSXS\\manifest.xml"
    'eski' | Set-Content "$ExtDir\\js\\main.js"
    $bak = Backup-Current '2.0.0'
    'yarim kalan yeni surum' | Set-Content "$ExtDir\\js\\main.js"   # kopya yarida kesildi: surum numarasi hala eski
    $bak = Backup-Current '2.0.0'
    "YEDEK=$((Get-Content "$bak\\js\\main.js" -Raw).Trim())"
    "PTR=$(Read-Ptr 'ext.prev.txt')"`);
  assert.match(out, /YEDEK=eski\r?\n/);
  assert.match(out, /PTR=2\.0\.0\|.*ext-backup\\2\.0\.0/);
});

test('two setups at the same time take turns: one never removes what the other is installing', WIN, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'coliez iki kurulum-'));
  try {
    const script = path.join(dir, 't.ps1');
    fs.writeFileSync(script, '\uFEFF' + [
      'param([int]$Sn)',
      "$ErrorActionPreference = 'Stop'",
      `. '${path.join(ROOT, 'scripts', 'common.ps1')}'`,
      take('setup-runtime.ps1', 'Install-Fw'),
      "if (Get-Command Lock-Setup -ErrorAction SilentlyContinue) { Lock-Setup }",
      "$Mode = 'update'",
      "function Get-Core { [pscustomobject]@{ faster_whisper = [pscustomobject]@{ version = '9.9' } } }",
      'function Test-Fw($p) { $script:Out = "FWOK 9.9"; return [bool]($p -and (Test-Path $p)) }',
      "function Get-Uv { return 'uv' }",
      'function New-FwEnv { $d = Join-Path $RT "env-$PID"; New-Item -ItemType Directory -Force -Path "$d\\Scripts" | Out-Null; "" | Set-Content "$d\\Scripts\\python.exe"; "" | Set-Content (Join-Path $RT "basladi-$Sn"); Start-Sleep -Seconds $Sn; return "$d\\Scripts\\python.exe" }',
      '$py = Install-Fw',
      '"SONUC=$([bool]($py -and (Test-Path $py)))"'
    ].join('\r\n'), 'utf8');
    const go = (sn) => new Promise((res) => {
      let out = '';
      const p = cp.spawn(PS, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, '-Sn', String(sn)], { windowsHide: true, env: Object.assign({}, process.env, { LOCALAPPDATA: dir }) });
      p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
      p.on('close', () => res(out));
    });
    const first = go(5);
    const flag = path.join(dir, 'ColiezAutoCut', 'runtime', 'basladi-5');
    for (let i = 0; i < 300 && !fs.existsSync(flag); i++) await new Promise((r) => setTimeout(r, 100));
    const second = go(1);
    const [a, b] = await Promise.all([first, second]);
    assert.match(a, /SONUC=True/, a);
    assert.match(b, /SONUC=True/, b);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('every script that installs takes the setup lock, a plan check and a rollback do not wait', () => {
  const read = (f) => fs.readFileSync(path.join(ROOT, 'scripts', f), 'utf8');
  assert.match(read('setup-runtime.ps1'), /^Lock-Setup/m);
  assert.match(read('setup-ai.ps1'), /^if \(\$Check\) \{ exit 0 \}\r?\nLock-Setup/m);
  const up = read('update-extension.ps1');
  assert.ok(up.indexOf('\nLock-Setup') > up.indexOf('if ($Rollback) {') && up.indexOf('\nLock-Setup') > up.indexOf('if ($CheckOnly)'));
});
test('setup closed in the middle of appending a resumed piece: the same bytes are not added twice', WIN, () => {
  const out = runPs(`
    foreach ($n in 'Get-Len', 'Join-Tmp') { Invoke-Expression (Get-AiFunction $n) }
    $p = Join-Path $RT 'm.p1'; [IO.File]::WriteAllText($p, 'x' * 10)
    [IO.File]::WriteAllText("$p.tmp", 'y' * 3MB)
    # surec eklerken olduruldu: parcanin bir bolumu eklenmis, .tmp ve not duruyor
    [IO.File]::WriteAllText("$p.ek", '10'); [IO.File]::AppendAllText($p, 'y' * 1MB)
    "SONRA=$(Join-Tmp $p 4MB) $(Get-Len $p) NOT=$(Test-Path "$p.ek")"`);
  assert.match(out, /SONRA=True 3145738 NOT=False/);
  const ai = fs.readFileSync(path.join(ROOT, 'scripts', 'setup-ai.ps1'), 'utf8');
  assert.match(ai.slice(ai.indexOf('function Start-Piece'), ai.indexOf('function Start-Piece') + 400), /Remove-Item \$tmp/, 'yeni denemeden once eskisi silinir');
});
test('a second update never touches the download folder of the running one', () => {
  const up = fs.readFileSync(path.join(ROOT, 'scripts', 'update-extension.ps1'), 'utf8');
  assert.match(up, /\$tmp = Join-Path \$RT "ext-tmp-\$PID"/);
  assert.match(up, /AddDays\(-1\)/, 'yalnizca eskiden kalanlar silinir');
});
test('an older setup program installs the AI parts of the newer panel it has just updated', () => {
  const cs = fs.readFileSync(path.join(ROOT, 'installer', 'Kurulum.cs'), 'utf8');
  assert.match(cs, /RunPs\(AiScript\(code1 == 0\), "-Panel"/);
});
