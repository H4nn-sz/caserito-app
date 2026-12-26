# Publica la IA del asistente en tu cuenta gratuita de Cloudflare (Gemma 4 en Workers AI). La ejecuta SOLO el dueño.
# Pasos: abre el navegador para que autorices tu cuenta, publica el servidor y crea los códigos de prueba.
# Se puede ejecutar otra vez para publicar cambios: los códigos no cambian.
param(
  [int]$Usuarios = 20,
  [string]$Carpeta = (Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'llave-caserito')
)
$ErrorActionPreference = 'Stop'
foreach ($p in 'git', 'npx') { if (-not (Get-Command $p -ErrorAction SilentlyContinue)) { throw "Falta $p." } }

# Descarga la última versión publicada de tu repositorio
$copia = Join-Path $env:TEMP ('caserito-ia-' + [Guid]::NewGuid().ToString('N'))
git clone --quiet --depth 1 https://github.com/H4nn-sz/caserito-app.git $copia
if ($LASTEXITCODE -ne 0) { throw 'No se pudo descargar el repositorio.' }

function Invoke-Wrangler { & npx --yes wrangler@4 @args; if ($LASTEXITCODE -ne 0) { throw "Falló: wrangler $args" } }

Push-Location (Join-Path $copia 'server')
try {
  Write-Host '1) Se abrirá el navegador: entra a tu cuenta de Cloudflare y pulsa Allow.'
  Invoke-Wrangler login
  # Contador de preguntas por código. Se crea una sola vez y se anota solo en esta copia temporal.
  $kv = (& npx --yes wrangler@4 kv namespace list | Out-String | ConvertFrom-Json) | Where-Object { $_.title -eq 'CUPOS' }
  if (-not $kv) {
    Invoke-Wrangler kv namespace create CUPOS
    $kv = (& npx --yes wrangler@4 kv namespace list | Out-String | ConvertFrom-Json) | Where-Object { $_.title -eq 'CUPOS' }
  }
  if (-not $kv) { throw 'No se pudo crear el contador de preguntas (KV CUPOS).' }
  Add-Content -Path 'wrangler.toml' -Encoding ascii -Value "`n[[kv_namespaces]]`nbinding = ""CUPOS""`nid = ""$($kv.id)"""
  Write-Host '2) Publicando el servidor...'
  Invoke-Wrangler deploy

  New-Item -ItemType Directory -Force $Carpeta | Out-Null
  $archivo = Join-Path $Carpeta 'codigos-ia.txt'
  if (-not (Test-Path $archivo)) {
    $azar = [Security.Cryptography.RandomNumberGenerator]::Create()
    $letras = 'abcdefghjkmnpqrstuvwxyz23456789'     # 31 signos, sin los que se confunden
    $codigos = foreach ($i in 1..$Usuarios) {
      $bytes = New-Object byte[] 12; $azar.GetBytes($bytes)
      -join ($bytes | ForEach-Object { $letras[$_ % $letras.Length] })
    }
    Set-Content -Path $archivo -Value $codigos -Encoding ascii
  }
  Write-Host '3) Guardando los códigos como secreto...'
  ((Get-Content $archivo) -join ',') | & npx --yes wrangler@4 secret put CODIGOS
  if ($LASTEXITCODE -ne 0) { throw 'No se pudieron guardar los códigos.' }
  $r = Read-Host '4) ¿Activar la búsqueda en internet con tu clave de Tavily? (s/n)'
  if ($r -match '^s') {
    Write-Host 'Pega tu clave de Tavily y pulsa Enter (no se verá en pantalla).'
    Invoke-Wrangler secret put TAVILY_API_KEY
  }
} finally {
  Pop-Location
  Remove-Item -Recurse -Force $copia -ErrorAction SilentlyContinue
}

Write-Host ''
Write-Host 'Listo. Copia la dirección que salió arriba (termina en .workers.dev) y pásasela a Claude: no es secreta.'
Write-Host "Los códigos (uno por usuario) están en: $archivo  -  no los publiques."
