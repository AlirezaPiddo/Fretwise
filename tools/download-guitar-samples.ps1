# Rebuild the bundled CC0 guitar note bank from pinned FreePats revisions.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$banks = @(
  @{
    Name = "acoustic"
    Repo = "spanish-classical-guitar"
    Commit = "6f4eb1b092acc88f5448cea1a0001bd07b971af8"
    Notes = @{
      40="samples/E2.flac";43="samples/G2.flac";45="samples/A2.flac";47="samples/B2.flac"
      48="samples/C3.flac";50="samples/D3.flac";52="samples/E3.flac";55="samples/G3.flac"
      57="samples/A3.flac";59="samples/B3.flac";60="samples/C4.flac";62="samples/D4.flac"
      64="samples/E4.flac";67="samples/G4.flac";69="samples/A4.flac";72="samples/C5.flac"
      76="samples/E5.flac";79="samples/G5.flac";84="samples/C6.flac"
    }
  },
  @{
    Name = "electric"
    Repo = "electric-guitar-FSBS-dist2"
    Commit = "21261b8bcb02d1cbf52dc02f1b1636df52d4a947"
    Notes = @{
      40="samples/bridge/E2_s1_01.flac";41="samples/bridge/F2_s1_01.flac"
      45="samples/bridge/A2_s2_01.flac";48="samples/bridge/C3_s2_01.flac"
      50="samples/bridge/D3_s3_01.flac";52="samples/bridge/E3_s3_01.flac"
      55="samples/bridge/G3_s4_01.flac";59="samples/bridge/B3_s5_01.flac"
      61="samples/bridge/C#4_s5_01.flac";64="samples/bridge/E4_s6_01.flac"
      67="samples/bridge/G4_s6_01.flac";71="samples/bridge/B4_s6_01.flac"
      72="samples/bridge/C5_s6_01.flac";74="samples/bridge/D5_s6_01.flac"
      77="samples/bridge/F5_s6_01.flac";80="samples/bridge/G#5_s6_01.flac"
      85="samples/bridge/C#6_s6_01.flac"
    }
  }
)
foreach ($bank in $banks) {
  $dir = Join-Path $root ("assets/guitar/" + $bank.Name)
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  $tree = Invoke-RestMethod ("https://api.github.com/repos/freepats/" + $bank.Repo + "/git/trees/" + $bank.Commit + "?recursive=1")
  $entries = @{}
  foreach ($entry in $tree.tree) { $entries[$entry.path] = $entry }
  foreach ($midi in $bank.Notes.Keys) {
    $source = $bank.Notes[$midi]
    if (-not $entries.ContainsKey($source)) { throw "Missing source $source" }
    $escaped = (($source.Split("/") | ForEach-Object { [Uri]::EscapeDataString($_) }) -join "/")
    $url = "https://raw.githubusercontent.com/freepats/" + $bank.Repo + "/" + $bank.Commit + "/" + $escaped
    $target = Join-Path $dir ($midi.ToString() + ".flac")
    if (-not (Test-Path -LiteralPath $target)) { Invoke-WebRequest -Uri $url -OutFile $target }
    $bytes = [IO.File]::ReadAllBytes($target)
    $header = [Text.Encoding]::ASCII.GetBytes("blob " + $bytes.Length + [char]0)
    $sha = [Security.Cryptography.SHA1]::Create()
    try { $hash = [Convert]::ToHexString($sha.ComputeHash($header + $bytes)).ToLowerInvariant() } finally { $sha.Dispose() }
    if ($hash -ne $entries[$source].sha) { throw "Checksum mismatch for $source" }
    Write-Output ($bank.Name + " " + $midi + " verified")
  }
  $licenseName = if ($bank.Name -eq "acoustic") { "LICENSE" } else { "LICENSE.txt" }
  $license = "https://raw.githubusercontent.com/freepats/" + $bank.Repo + "/" + $bank.Commit + "/" + $licenseName
  Invoke-WebRequest -Uri $license -OutFile (Join-Path $dir "LICENSE.txt")
}
