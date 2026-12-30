$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)

Add-Type @'
using System;
using System.Text;
using System.Runtime.InteropServices;

public static class PetForeground {
    [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr hwnd);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hwnd, out uint processId);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    public static extern int GetWindowText(IntPtr hwnd, StringBuilder title, int count);
}
'@

while ($true) {
    try {
        $window = [PetForeground]::GetForegroundWindow()
        if ($window -eq [IntPtr]::Zero) {
            [Console]::WriteLine('null')
        } else {
            [uint32]$foregroundProcessId = 0
            [void][PetForeground]::GetWindowThreadProcessId($window, [ref]$foregroundProcessId)
            $processName = (Get-Process -Id $foregroundProcessId).ProcessName
            $title = [System.Text.StringBuilder]::new(2048)
            if ($processName -match '^T3 Code( \([^)]*\))?$') {
                [void][PetForeground]::GetWindowText($window, $title, $title.Capacity)
            }
            $state = @{ process = $processName; minimized = [PetForeground]::IsIconic($window); title = $title.ToString() }
            [Console]::WriteLine((ConvertTo-Json -InputObject $state -Compress))
        }
    } catch {
        [Console]::WriteLine('null')
    }
    Start-Sleep -Milliseconds 500
}
