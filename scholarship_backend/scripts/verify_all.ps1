param(
    [string]$FrontendPath = "..\scholarship_frontend"
)

Write-Host "=== 1. Django System Check ===" -ForegroundColor Cyan
python manage.py check
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "`n=== 2. Check Unapplied Migrations ===" -ForegroundColor Cyan
python manage.py migrate --check
if ($LASTEXITCODE -ne 0) {
    Write-Host "WARNING: Unapplied migrations found. Run: python manage.py migrate" -ForegroundColor Yellow
}

Write-Host "`n=== 3. Eligibility Rule Engine Unit Tests ===" -ForegroundColor Cyan
python -m unittest apps.eligibility.tests -v
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "`n=== 4. Full End-to-End API Integration Tests (Workflows 1-9 + Security) ===" -ForegroundColor Cyan
python manage.py test backend_tests.test_e2e_workflows -v 2
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "`n=== 5. Scan Frontend for Leftover Mock Fallbacks ===" -ForegroundColor Cyan
if (Test-Path "$FrontendPath\src\api") {
    $mocks = Select-String -Path "$FrontendPath\src\api\*.js" -Pattern "withMockFallback|mockDatabase"
    if ($mocks) {
        Write-Host "Found leftover mock references:" -ForegroundColor Yellow
        $mocks | ForEach-Object { Write-Host "  $($_.Filename):$($_.LineNumber) -> $($_.Line.Trim())" }
    } else {
        Write-Host "Clean! Zero mock fallbacks remaining in src/api/." -ForegroundColor Green
    }
} else {
    Write-Host "Frontend path '$FrontendPath\src\api' not found; pass -FrontendPath to scan it." -ForegroundColor Yellow
}

Write-Host "`n=== Verification Complete ===" -ForegroundColor Green
