' Medix Diagnostic Lab Management System Launcher
' Silently launches the application using PowerShell

Set WshShell = CreateObject("WScript.Shell")
strPath = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
WshShell.Run "powershell -ExecutionPolicy Bypass -NoProfile -WindowStyle Hidden -File """ & strPath & "\serve.ps1""", 0, False
Set WshShell = Nothing
