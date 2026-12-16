param([switch]$Remove)
$ErrorActionPreference = 'Stop'
$name = 'KerlosDev Profile Cards'

if ($Remove) {
    Unregister-ScheduledTask -TaskName $name -Confirm:$false
    return
}

$action = New-ScheduledTaskAction -Execute (Get-Command node.exe).Source `
    -Argument 'profile/refresh.mjs' -WorkingDirectory (Split-Path -Parent $PSScriptRoot)
$trigger = New-ScheduledTaskTrigger -Daily -At '10:00'
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries -RunOnlyIfNetworkAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 15)
$user = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$principal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited

Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger `
    -Settings $settings -Principal $principal -Force
