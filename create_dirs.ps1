$dirs = @(
    'c:\Projects\PM CC\app',
    'c:\Projects\PM CC\app\(dashboard)',
    'c:\Projects\PM CC\app\(dashboard)\forecast',
    'c:\Projects\PM CC\app\(dashboard)\community',
    'c:\Projects\PM CC\app\(dashboard)\dashboards',
    'c:\Projects\PM CC\app\(dashboard)\queries',
    'c:\Projects\PM CC\app\(dashboard)\external',
    'c:\Projects\PM CC\app\(dashboard)\settings',
    'c:\Projects\PM CC\components\layout',
    'c:\Projects\PM CC\components\widgets',
    'c:\Projects\PM CC\components\modules\dashboard',
    'c:\Projects\PM CC\components\modules\forecast',
    'c:\Projects\PM CC\components\modules\community',
    'c:\Projects\PM CC\components\modules\snowflake',
    'c:\Projects\PM CC\components\modules\external',
    'c:\Projects\PM CC\components\ui',
    'c:\Projects\PM CC\lib\types',
    'c:\Projects\PM CC\lib\services\mock',
    'c:\Projects\PM CC\hooks',
    'c:\Projects\PM CC\store',
    'c:\Projects\PM CC\public'
)

$created = 0
$failed = 0

foreach ($dir in $dirs) {
    try {
        if (-Not (Test-Path $dir)) {
            New-Item -ItemType Directory -Path $dir -Force | Out-Null
        }
        $created++
        Write-Host "✓ $dir"
    } catch {
        Write-Host "✗ ERROR creating $dir : $_"
        $failed++
    }
}

Write-Host "`n$('='*60)"
Write-Host "Created/verified: $created directories"
if ($failed -gt 0) { 
    Write-Host "Failed: $failed directories"
    exit 1
} else {
    Write-Host "All directories created successfully!"
    exit 0
}
