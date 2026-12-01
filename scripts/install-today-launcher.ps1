param([switch]$Uninstall)
$ErrorActionPreference = 'Stop'
$launcherScript = Join-Path $PSScriptRoot 'today-launcher.py'
$pythonConsole = (Get-Command python.exe).Source
$pythonHidden = Join-Path (Split-Path $pythonConsole) 'pythonw.exe'
if (-not (Test-Path -LiteralPath $pythonHidden)) { throw 'pythonw.exe is required for the hidden launcher.' }
$startupKey = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
$startupName = 'McGowenTodayLauncher'
# Migrate older installs away from the watcher. The shortcuts open the Doc directly.
Remove-ItemProperty -LiteralPath $startupKey -Name $startupName -ErrorAction SilentlyContinue
$watcherCommandPattern = '^"?[^"\r\n]*pythonw\.exe"?\s+"' + [regex]::Escape($launcherScript) + '"\s*$'
Get-CimInstance Win32_Process -Filter "Name = 'pythonw.exe'" |
    Where-Object { $_.CommandLine -match $watcherCommandPattern } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -ErrorAction Stop }
if ($Uninstall) {
    Write-Output 'Removed legacy watcher startup.'
    return
}
if (-not (Test-Path -LiteralPath $launcherScript)) { throw 'Launcher script is missing.' }
# Resolve the current day's Doc before Chrome starts, instead of loading an uncached web redirect.
$shortcutShell = New-Object -ComObject WScript.Shell
$shortcutPaths = @(
    (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Google Chrome.lnk'),
    (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Owen - Chrome.lnk'),
    (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Google Docs.lnk'),
    (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Google Chrome.lnk'),
    (Join-Path $env:APPDATA 'Microsoft\Internet Explorer\Quick Launch\Google Chrome.lnk'),
    (Join-Path $env:APPDATA 'Microsoft\Internet Explorer\Quick Launch\User Pinned\TaskBar\Google Chrome.lnk')
)
$backupDirectory = Join-Path $env:USERPROFILE 'Documents\ChatGPT\personal assistant\.assistant\shortcut-backups'
New-Item -ItemType Directory -Path $backupDirectory -Force | Out-Null
for ($shortcutIndex = 0; $shortcutIndex -lt $shortcutPaths.Count; $shortcutIndex++) {
    $shortcutPath = $shortcutPaths[$shortcutIndex]
    if (-not (Test-Path -LiteralPath $shortcutPath)) { continue }
    $backupPath = Join-Path $backupDirectory ($shortcutIndex.ToString() + '.lnk')
    if (-not (Test-Path -LiteralPath $backupPath)) { Copy-Item -LiteralPath $shortcutPath -Destination $backupPath }
    $shortcutItem = $shortcutShell.CreateShortcut($shortcutPath)
    $shortcutItem.TargetPath = $pythonHidden
    $shortcutItem.Arguments = '"' + $launcherScript + '" --open'
    $shortcutItem.WorkingDirectory = $PSScriptRoot
    $shortcutItem.Save()
    $verifiedShortcut = $shortcutShell.CreateShortcut($shortcutPath)
    if ($verifiedShortcut.TargetPath -ne $pythonHidden -or $verifiedShortcut.Arguments -ne ('"' + $launcherScript + '" --open')) { throw 'Shortcut did not verify.' }
}
Write-Output 'Configured Chrome shortcuts to open the daily Doc directly.'
