<#
.SYNOPSIS
Push committed Takeboard changes from main to GitHub and trigger GitHub Pages.
#>
[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    $branch = git branch --show-current
    if ($LASTEXITCODE -ne 0 -or $branch -ne 'main') {
        throw 'Open the Takeboard Git checkout and switch to main first.'
    }

    $remote = git remote get-url --push origin
    if ($LASTEXITCODE -ne 0 -or $remote -notmatch '^https://github\.com/[A-Za-z0-9-]+/[A-Za-z0-9_.-]+/?$') {
        throw 'Set origin to the HTTPS URL of your Takeboard GitHub repository.'
    }

    $changes = git status --porcelain
    if ($LASTEXITCODE -ne 0 -or $changes) {
        throw 'Commit the changes you want to publish before running this script.'
    }

    foreach ($scriptFile in 'app.js', 'demo.js') {
        node --check $scriptFile
        if ($LASTEXITCODE -ne 0) { throw "JavaScript syntax check failed: $scriptFile" }
    }

    git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push --set-upstream origin main
    if ($LASTEXITCODE -ne 0) {
        throw 'GitHub push failed. Check your gh login and repository access.'
    }
} finally {
    Pop-Location
}
