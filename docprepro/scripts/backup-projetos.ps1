# Backup da pasta de projetos do DocPrePro para o repositório privado
# somosbantu-create/docprepro-projetos. Mídias pesadas ficam fora (ver .gitignore da pasta).
param([string]$Pasta = "$env:USERPROFILE\DocPrePro")

Set-Location $Pasta
git add -A
git diff --cached --quiet
if ($LASTEXITCODE -ne 0) {
    git commit -q -m "backup $(Get-Date -Format 'yyyy-MM-dd HH:mm')"
}
git push -q origin main
