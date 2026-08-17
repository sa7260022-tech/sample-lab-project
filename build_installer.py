#!/usr/bin/env python3
"""
Medix Diagnostic Lab - Single-File Executable Installer Builder

Builds 'medix-setup.exe' which installs Medix Diagnostic Lab Management System
and automatically creates a Desktop Shortcut Icon on installation.
"""

import os
import sys
import shutil
import base64
import zipfile
import subprocess

def run_cmd(cmd, cwd=None):
    print(f"Running: {cmd if isinstance(cmd, str) else ' '.join(cmd)}")
    res = subprocess.run(cmd, cwd=cwd, shell=True)
    if res.returncode != 0:
        raise RuntimeError(f"Command failed with exit code {res.returncode}")

def create_archive():
    print("[1/3] Packaging application files...")
    zip_path = "medix_app_data.zip"
    if os.path.exists(zip_path):
        os.remove(zip_path)
        
    with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zf:
        # Add dist directory
        if not os.path.exists("dist"):
            raise RuntimeError("dist folder not found! Please run 'npm run build' first.")
            
        for root, _, files in os.walk("dist"):
            for file in files:
                full_p = os.path.join(root, file)
                arc_p = os.path.relpath(full_p, ".")
                zf.write(full_p, arc_p)
                
        # Add medix directory if it exists
        if os.path.exists("medix"):
            for root, _, files in os.walk("medix"):
                if '__pycache__' in root:
                    continue
                for file in files:
                    if file.endswith('.pyc'):
                        continue
                    full_p = os.path.join(root, file)
                    arc_p = os.path.relpath(full_p, ".")
                    zf.write(full_p, arc_p)
                    
        # Add root launcher files
        root_files = ["serve.ps1", "Launch_Medix.vbs", "app_icon.ico", "LICENSE.txt", "README.md"]
        for f in root_files:
            if os.path.exists(f):
                zf.write(f, f)
                
    size_mb = os.path.getsize(zip_path) / (1024 * 1024)
    print(f"-> Archive created: {size_mb:.2f} MB")
    return zip_path

def generate_installer_script(zip_path):
    print("[2/3] Generating installer code with Desktop Shortcut support...")
    with open(zip_path, 'rb') as f:
        encoded_data = base64.b64encode(f.read()).decode('utf-8')
        
    installer_code = '''# Setup script for Medix Diagnostic Lab Management System
import os
import sys
import io
import base64
import zipfile
import subprocess
import threading
import tkinter as tk
from tkinter import ttk, filedialog, messagebox

EMBEDDED_ZIP_DATA = """''' + encoded_data + '''"""

def create_desktop_and_start_menu_shortcuts(install_dir):
    """Creates Desktop shortcut and Start Menu shortcut for Medix"""
    vbs_path = os.path.join(install_dir, "Launch_Medix.vbs")
    icon_path = os.path.join(install_dir, "app_icon.ico")
    
    ps_cmd = f"""
$installDir = '{install_dir}'
$vbsPath = '{vbs_path}'
$iconPath = '{icon_path}'

$ws = New-Object -ComObject WScript.Shell

# 1. Desktop Shortcut
$desktopPath = [System.Environment]::GetFolderPath([System.Environment+SpecialFolder]::Desktop)
if ($desktopPath -and (Test-Path $desktopPath)) {{
    $shortcutPath = Join-Path $desktopPath 'Medix Diagnostic Lab.lnk'
    $sc = $ws.CreateShortcut($shortcutPath)
    $sc.TargetPath = $vbsPath
    $sc.WorkingDirectory = $installDir
    $sc.IconLocation = $iconPath
    $sc.Description = 'Medix Diagnostic Lab Management System'
    $sc.Save()
}}

# 2. Start Menu Shortcut
$programsPath = [System.Environment]::GetFolderPath([System.Environment+SpecialFolder]::Programs)
if ($programsPath -and (Test-Path $programsPath)) {{
    $shortcutPath2 = Join-Path $programsPath 'Medix Diagnostic Lab.lnk'
    $sc2 = $ws.CreateShortcut($shortcutPath2)
    $sc2.TargetPath = $vbsPath
    $sc2.WorkingDirectory = $installDir
    $sc2.IconLocation = $iconPath
    $sc2.Description = 'Medix Diagnostic Lab Management System'
    $sc2.Save()
}}
"""
    try:
        res = subprocess.run(
            ["powershell", "-ExecutionPolicy", "Bypass", "-NoProfile", "-Command", ps_cmd],
            capture_output=True, text=True, timeout=15
        )
        return res.returncode == 0
    except Exception as e:
        print(f"Error creating shortcuts: {e}")
        return False

def run_installer_gui():
    root = tk.Tk()
    root.title("Medix Diagnostic Lab - Installation Wizard")
    root.geometry("540x360")
    root.resizable(False, False)
    root.configure(bg="#f8fafc")
    
    # Header
    header = tk.Frame(root, bg="#0f172a", height=70)
    header.pack(fill=tk.X)
    header.pack_propagate(False)
    
    title_lbl = tk.Label(header, text="Medix Diagnostic Lab", font=("Segoe UI", 16, "bold"), fg="#ffffff", bg="#0f172a")
    title_lbl.pack(anchor="w", padx=20, pady=(12, 0))
    subtitle_lbl = tk.Label(header, text="Management System Installer v2.5.0", font=("Segoe UI", 9), fg="#94a3b8", bg="#0f172a")
    subtitle_lbl.pack(anchor="w", padx=20)
    
    # Body Frame
    body = tk.Frame(root, bg="#f8fafc", padx=20, pady=15)
    body.pack(fill=tk.BOTH, expand=True)
    
    info_lbl = tk.Label(body, text="Select destination folder where Medix will be installed:", font=("Segoe UI", 10), bg="#f8fafc", fg="#334155")
    info_lbl.pack(anchor="w", pady=(5, 10))
    
    default_dir = os.path.join(os.environ.get("USERPROFILE", os.path.expanduser("~")), "Medix Diagnostic Lab")
    path_var = tk.StringVar(value=default_dir)
    
    entry_frame = tk.Frame(body, bg="#f8fafc")
    entry_frame.pack(fill=tk.X, pady=5)
    
    path_entry = tk.Entry(entry_frame, textvariable=path_var, font=("Segoe UI", 9), bd=1, relief="solid")
    path_entry.pack(side=tk.LEFT, fill=tk.X, expand=True, ipady=4)
    
    def browse_dir():
        chosen = filedialog.askdirectory(title="Select Destination Folder", initialdir=path_var.get())
        if chosen:
            path_var.set(chosen)
            
    browse_btn = tk.Button(entry_frame, text="Browse...", font=("Segoe UI", 9), command=browse_dir, bg="#e2e8f0", fg="#0f172a", relief="groove")
    browse_btn.pack(side=tk.LEFT, padx=(8, 0), ipady=2)
    
    chk_var = tk.BooleanVar(value=True)
    chk = tk.Checkbutton(body, text="Create Desktop Shortcut Icon", variable=chk_var, font=("Segoe UI", 9, "bold"), bg="#f8fafc", fg="#0284c7")
    chk.pack(anchor="w", pady=(10, 5))
    
    status_lbl = tk.Label(body, text="Ready to install.", font=("Segoe UI", 9, "italic"), bg="#f8fafc", fg="#64748b")
    status_lbl.pack(anchor="w", pady=(5, 0))
    
    progress = ttk.Progressbar(body, mode="indeterminate")
    
    # Footer Frame
    footer = tk.Frame(root, bg="#f1f5f9", height=55)
    footer.pack(fill=tk.X, side=tk.BOTTOM)
    
    def start_installation():
        target_dir = path_var.get().strip()
        if not target_dir:
            messagebox.showerror("Error", "Please select a valid installation folder.")
            return
            
        install_btn.config(state=tk.DISABLED)
        browse_btn.config(state=tk.DISABLED)
        path_entry.config(state=tk.DISABLED)
        cancel_btn.config(state=tk.DISABLED)
        
        progress.pack(fill=tk.X, pady=(10, 0))
        progress.start(10)
        status_lbl.config(text="Extracting application files...", fg="#0284c7")
        
        def worker():
            try:
                os.makedirs(target_dir, exist_ok=True)
                zip_b = base64.b64decode(EMBEDDED_ZIP_DATA)
                with zipfile.ZipFile(io.BytesIO(zip_b)) as zf:
                    zf.extractall(target_dir)
                    
                if chk_var.get():
                    root.after(0, lambda: status_lbl.config(text="Creating desktop shortcut icon..."))
                    create_desktop_and_start_menu_shortcuts(target_dir)
                else:
                    create_desktop_and_start_menu_shortcuts(target_dir)
                    
                root.after(0, lambda: progress.stop())
                root.after(0, lambda: progress.pack_forget())
                root.after(0, lambda: status_lbl.config(text="Installation completed successfully!", fg="#16a34a"))
                
                def launch_question():
                    ans = messagebox.askyesno(
                        "Installation Complete",
                        f"Medix Diagnostic Lab has been installed successfully to:\\n{target_dir}\\n\\n"
                        "A desktop shortcut icon was created.\\n\\n"
                        "Would you like to launch Medix now?"
                    )
                    if ans:
                        vbs = os.path.join(target_dir, "Launch_Medix.vbs")
                        subprocess.Popen(["wscript.exe", vbs], cwd=target_dir)
                    root.destroy()
                    
                root.after(200, launch_question)
                
            except Exception as e:
                root.after(0, lambda: progress.stop())
                root.after(0, lambda: progress.pack_forget())
                root.after(0, lambda: messagebox.showerror("Installation Error", f"Failed to install: {str(e)}"))
                root.after(0, lambda: install_btn.config(state=tk.NORMAL))
                root.after(0, lambda: cancel_btn.config(state=tk.NORMAL))
                
        threading.Thread(target=worker, daemon=True).start()

    install_btn = tk.Button(footer, text="Install Now", font=("Segoe UI", 10, "bold"), bg="#0284c7", fg="#ffffff", activebackground="#0369a1", activeforeground="#ffffff", relief="flat", padx=15, pady=5, command=start_installation)
    install_btn.pack(side=tk.RIGHT, padx=15, pady=10)
    
    cancel_btn = tk.Button(footer, text="Cancel", font=("Segoe UI", 9), bg="#cbd5e1", fg="#0f172a", relief="flat", padx=10, pady=4, command=root.destroy)
    cancel_btn.pack(side=tk.RIGHT, padx=10, pady=10)
    
    root.mainloop()

if __name__ == "__main__":
    run_installer_gui()
'''
    with open("temp_installer_app.py", "w", encoding="utf-8") as f:
        f.write(installer_code)
    print("-> Generated temp_installer_app.py")

def build_exe():
    print("[3/3] Compiling medix-setup.exe via PyInstaller...")
    cmd = [
        "cmd", "/c", "pyinstaller",
        "--onefile",
        "--windowed",
        "--name=medix-setup",
        "--icon=app_icon.ico",
        "--clean",
        "--noconfirm",
        "temp_installer_app.py"
    ]
    run_cmd(cmd)
    
    if os.path.exists("dist/medix-setup.exe"):
        if os.path.exists("medix-setup.exe"):
            os.remove("medix-setup.exe")
        shutil.move("dist/medix-setup.exe", "medix-setup.exe")
        print("\n==============================================")
        print(" SUCCESS! medix-setup.exe created successfully!")
        print("==============================================")
        size_mb = os.path.getsize("medix-setup.exe") / (1024 * 1024)
        print(f"Installer File: medix-setup.exe ({size_mb:.2f} MB)")
    else:
        raise RuntimeError("Failed to produce medix-setup.exe")
        
def cleanup():
    print("Cleaning up temporary build files...")
    for item in ["medix_app_data.zip", "temp_installer_app.py", "temp_installer_app.spec", "build", "dist/medix-setup.exe"]:
        if os.path.exists(item):
            if os.path.isdir(item):
                shutil.rmtree(item, ignore_errors=True)
            else:
                os.remove(item)

if __name__ == "__main__":
    try:
        zip_p = create_archive()
        generate_installer_script(zip_p)
        build_exe()
    finally:
        cleanup()
