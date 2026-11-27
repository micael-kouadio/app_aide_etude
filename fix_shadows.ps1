$files = @(
  "client\src\index.css",
  "client\src\App.tsx",
  "client\src\components\AuthModal.tsx",
  "client\src\components\DashboardView.tsx",
  "client\src\components\UEDetailView.tsx",
  "client\src\components\SimulatorView.tsx",
  "client\src\components\Navbar.tsx",
  "client\src\components\Sidebar.tsx"
)

foreach ($f in $files) {
  if (Test-Path $f) {
    $content = Get-Content $f -Raw
    $fixed = $content -replace 'shadow-xs', 'shadow-sm'
    Set-Content $f $fixed -NoNewline
    Write-Host "Fixed: $f"
  } else {
    Write-Host "Not found: $f"
  }
}
Write-Host "Done."
