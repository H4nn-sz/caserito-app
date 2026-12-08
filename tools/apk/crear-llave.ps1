# Crea la llave de firma del APK y carga los 4 secretos en GitHub. La ejecuta SOLO el dueño:
# la contraseña se escribe a mano, no se muestra, no se guarda en ningún archivo ni queda en el historial.
param(
  [string]$Carpeta = (Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'llave-caserito'),
  [string]$Repo = 'H4nn-sz/caserito-app',
  [switch]$SinSubir
)
$ErrorActionPreference = 'Stop'
$llave = Join-Path $Carpeta 'caserito-release.jks'

$keytool = (Get-Command keytool -ErrorAction SilentlyContinue).Source
if (-not $keytool) { $keytool = Get-ChildItem 'C:\Program Files\Java\*\bin\keytool.exe' -ErrorAction SilentlyContinue | Select-Object -Last 1 -ExpandProperty FullName }
if (-not $keytool) { throw 'No encuentro keytool (viene con Java). Instala Java y vuelve a ejecutar.' }
if (-not $SinSubir -and -not (Get-Command gh -ErrorAction SilentlyContinue)) { throw 'Falta GitHub CLI (gh).' }

function Read-Clave([string]$texto) {
  $seguro = Read-Host $texto -AsSecureString
  $p = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($seguro)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($p) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($p) }
}

# El valor viaja por la entrada del programa, sin salto de línea al final y sin pasar por la línea de comandos
function Set-Secreto([string]$nombre, [string]$valor) {
  $info = New-Object Diagnostics.ProcessStartInfo
  $info.FileName = (Get-Command gh).Source
  $info.Arguments = "secret set $nombre -R $Repo"
  $info.UseShellExecute = $false
  $info.RedirectStandardInput = $true
  $antes = [Console]::InputEncoding
  [Console]::InputEncoding = New-Object Text.UTF8Encoding($false)
  try {
    $p = [Diagnostics.Process]::Start($info)
    $p.StandardInput.Write($valor)
    $p.StandardInput.Close()
    $p.WaitForExit()
    if ($p.ExitCode -ne 0) { throw "No se pudo guardar el secreto $nombre." }
  } finally { [Console]::InputEncoding = $antes }
}

$yaExiste = Test-Path $llave
if ($yaExiste) { Write-Host "Ya tienes una llave en $llave. Se usa la misma (no se crea otra)." }
else { Write-Host 'Elige una contraseña de al menos 8 letras y números, sin tildes. ANÓTALA: si la pierdes, no se puede recuperar.' }

$clave = Read-Clave 'Contraseña de la llave'
if ($clave -notmatch '^[\x21-\x7E]{8,}$') { throw 'La contraseña debe tener 8 caracteres o más, sin tildes, eñes ni espacios.' }
if (-not $yaExiste -and $clave -cne (Read-Clave 'Escríbela otra vez')) { throw 'Las dos contraseñas no son iguales. No se creó nada.' }

$env:CASERITO_CLAVE = $clave
try {
  if (-not $yaExiste) {
    New-Item -ItemType Directory -Force $Carpeta | Out-Null
    & $keytool -genkeypair -keystore $llave -storetype PKCS12 -alias caserito -keyalg RSA -keysize 2048 -validity 10000 -dname 'CN=Caserito, C=PE' '-storepass:env' CASERITO_CLAVE '-keypass:env' CASERITO_CLAVE
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path $llave)) { throw 'keytool no pudo crear la llave.' }
  }
  # Comprueba que la contraseña abre la llave antes de subir nada
  $ErrorActionPreference = 'Continue'
  & $keytool -list -keystore $llave -storetype PKCS12 -alias caserito '-storepass:env' CASERITO_CLAVE | Out-Null
  $ok = $LASTEXITCODE -eq 0
  $ErrorActionPreference = 'Stop'
  if (-not $ok) { throw 'Esa contraseña no abre la llave.' }
} finally { Remove-Item Env:CASERITO_CLAVE -ErrorAction SilentlyContinue }

if (-not $SinSubir) {
  Set-Secreto 'CASERITO_KEYSTORE_BASE64' ([Convert]::ToBase64String([IO.File]::ReadAllBytes($llave)))
  Set-Secreto 'CASERITO_KEYSTORE_PASSWORD' $clave
  Set-Secreto 'CASERITO_KEY_ALIAS' 'caserito'
  Set-Secreto 'CASERITO_KEY_PASSWORD' $clave
}
$clave = $null

Write-Host ''
Write-Host "Listo. Tu llave está en: $llave"
Write-Host 'AHORA: copia ese archivo a otro lugar seguro (USB o tu nube personal) y guarda la contraseña.'
Write-Host 'No la subas al repositorio ni la mandes por chat.'
