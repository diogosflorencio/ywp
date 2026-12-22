# Leva o certificado A1 (.pfx) para a Cloudflare: conexão com o governo e assinatura da nota.
# Uso: powershell -File scripts/certificado.ps1 -Arquivo C:\caminho\certificado.pfx
# A senha é pedida na hora e não fica gravada. -SoConferir testa sem enviar nada.
param(
  [Parameter(Mandatory = $true)][string]$Arquivo,
  [string]$Projeto = "yourwebplace",
  [switch]$SoConferir
)
$ErrorActionPreference = "Stop"

# o openssl de mingw64 é o que abre certificados antigos no Windows
$openssl = Join-Path $env:ProgramFiles "Git\mingw64\bin\openssl.exe"
if (-not (Test-Path $openssl)) { $openssl = (Get-Command openssl -ErrorAction SilentlyContinue).Source }
if (-not $openssl) { throw "Não achei o openssl. Ele vem junto com o Git para Windows." }
$modulos = Join-Path $env:ProgramFiles "Git\mingw64\lib\ossl-modules"
if (Test-Path $modulos) { $env:OPENSSL_MODULES = $modulos }
$Arquivo = (Resolve-Path $Arquivo).Path

$senha = Read-Host "Senha do certificado" -AsSecureString
$env:PFX_SENHA = [System.Net.NetworkCredential]::new("", $senha).Password
$pasta = Join-Path $env:TEMP ("cert-" + [guid]::NewGuid())
New-Item -ItemType Directory $pasta | Out-Null

function Get-Blocos([string]$tipo, [string[]]$opcoes) {
  $saida = Join-Path $pasta "parte.pem"
  # certificados antigos usam uma cifra que só abre com -legacy
  foreach ($extra in @(@(), @("-legacy"))) {
    Remove-Item $saida -ErrorAction SilentlyContinue
    $ErrorActionPreference = "Continue"
    & $openssl pkcs12 -in $Arquivo -passin env:PFX_SENHA @opcoes @extra -out $saida 2>$null
    $ok = $LASTEXITCODE -eq 0
    $ErrorActionPreference = "Stop"
    if ($ok) {
      $achados = [regex]::Matches([IO.File]::ReadAllText($saida), "-----BEGIN $tipo-----[\s\S]+?-----END $tipo-----")
      return (($achados | ForEach-Object { $_.Value }) -join "`n")
    }
  }
  throw "Não consegui abrir o certificado. Confira a senha."
}

try {
  $chave = Get-Blocos "PRIVATE KEY" @("-nocerts", "-nodes")
  $titular = Get-Blocos "CERTIFICATE" @("-clcerts", "-nokeys")
  $cadeia = Get-Blocos "CERTIFICATE" @("-cacerts", "-nokeys")
  if (-not $chave -or -not $titular) { throw "O arquivo não tem a chave e o certificado juntos." }

  [IO.File]::WriteAllText((Join-Path $pasta "titular.pem"), $titular + "`n")
  [IO.File]::WriteAllText((Join-Path $pasta "completo.pem"), ($titular + "`n" + $cadeia).Trim() + "`n")
  [IO.File]::WriteAllText((Join-Path $pasta "chave.pem"), $chave + "`n")
  & $openssl x509 -in (Join-Path $pasta "titular.pem") -noout -subject -enddate
  if ($SoConferir) { Write-Host "Certificado abriu certo. Nada foi enviado."; return }

  npx wrangler mtls-certificate upload --cert (Join-Path $pasta "completo.pem") --key (Join-Path $pasta "chave.pem") --name ywp-nfse
  if ($LASTEXITCODE -ne 0) { throw "O envio do certificado falhou." }
  $chave | npx wrangler pages secret put NFSE_CHAVE_PRIVADA --project-name $Projeto
  $titular | npx wrangler pages secret put NFSE_CERTIFICADO --project-name $Projeto
  Write-Host ""
  Write-Host "Copie o ID mostrado acima para o bloco mtls_certificates do wrangler.jsonc e publique."
}
finally {
  Remove-Item -Recurse -Force $pasta -ErrorAction SilentlyContinue
  Remove-Item Env:PFX_SENHA -ErrorAction SilentlyContinue
}
