use std::collections::HashSet;
use std::os::windows::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::Command;

use winreg::enums::{HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE, KEY_READ, KEY_WRITE};
use winreg::RegKey;

use super::{PlatformError, PlatformProvider};
use crate::models::{AppEntry, AppSource, BootShellStatus};

const CREATE_NO_WINDOW: u32 = 0x0800_0000;

pub struct WindowsPlatform;

impl PlatformProvider for WindowsPlatform {
    fn discover_installed_apps(&self) -> Result<Vec<AppEntry>, PlatformError> {
        let mut results = Vec::new();
        let mut seen_paths = HashSet::new();

        // 0. Scan Start Menu shortcuts (.lnk) first — highest quality names and targets
        scan_start_menu_shortcuts(&mut results, &mut seen_paths);

        // 1. Scan Program Files top-level executables
        for env_key in ["ProgramFiles", "ProgramFiles(x86)", "LocalAppData"] {
            if let Ok(root) = std::env::var(env_key) {
                scan_dir_shallow(Path::new(&root), &mut results, &mut seen_paths, 2);
            }
        }

        // 2. Scan Uninstall registry keys for DisplayIcon / InstallLocation
        for hive in [HKEY_LOCAL_MACHINE, HKEY_CURRENT_USER] {
            if let Ok(uninstall) = RegKey::predef(hive)
                .open_subkey(r"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall")
            {
                for subkey_name in uninstall.enum_keys().flatten() {
                    if let Ok(subkey) = uninstall.open_subkey(&subkey_name) {
                        let name: String = match subkey.get_value("DisplayName") {
                            Ok(v) => v,
                            Err(_) => continue,
                        };
                        let icon_raw: String = subkey.get_value("DisplayIcon").unwrap_or_default();
                        let exe = icon_raw.split(',').next().unwrap_or("").trim_matches('"').trim();
                        if exe.to_ascii_lowercase().ends_with(".exe") && Path::new(exe).exists() {
                            let norm = exe.to_ascii_lowercase();
                            if seen_paths.insert(norm.clone()) {
                                results.push(AppEntry {
                                    id: format!("reg:{}", norm),
                                    name,
                                    executable_path: exe.to_string(),
                                    arguments: None,
                                    icon_data_url: None,
                                    group_id: "all".to_string(),
                                    pinned: false,
                                    hidden: false,
                                    launch_count: 0,
                                    last_launched_at: None,
                                    source: AppSource::Registry,
                                });
                            }
                        }
                    }
                }
            }
        }

        results.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
        Ok(results)
    }

    fn detect_brave_path(&self) -> Option<PathBuf> {
        let candidates = [
            std::env::var("ProgramFiles")
                .ok()
                .map(|p| PathBuf::from(p).join(r"BraveSoftware\Brave-Browser\Application\brave.exe")),
            std::env::var("ProgramFiles(x86)")
                .ok()
                .map(|p| PathBuf::from(p).join(r"BraveSoftware\Brave-Browser\Application\brave.exe")),
            std::env::var("LocalAppData")
                .ok()
                .map(|p| PathBuf::from(p).join(r"BraveSoftware\Brave-Browser\Application\brave.exe")),
        ];

        candidates.into_iter().flatten().find(|p| p.exists())
    }

    fn launch_executable(&self, path: &str, args: &[String]) -> Result<u32, PlatformError> {
        let exe = Path::new(path);
        if !exe.exists() {
            return Err(PlatformError::Launch(format!("executable not found: {path}")));
        }

        let child = Command::new(exe)
            .args(args)
            .spawn()
            .map_err(|e| PlatformError::Launch(e.to_string()))?;

        Ok(child.id())
    }

    fn launch_executable_admin(&self, path: &str, args: &[String]) -> Result<(), PlatformError> {
        let exe = Path::new(path);
        if !exe.exists() {
            return Err(PlatformError::Launch(format!("executable not found: {path}")));
        }

        let escaped_path = path.replace('\'', "''");
        let ps_cmd = if args.is_empty() {
            format!("Start-Process -FilePath '{escaped_path}' -Verb RunAs")
        } else {
            let escaped_args: Vec<String> = args
                .iter()
                .map(|a| format!("'{}'", a.replace('\'', "''")))
                .collect();
            format!(
                "Start-Process -FilePath '{escaped_path}' -ArgumentList @({}) -Verb RunAs",
                escaped_args.join(",")
            )
        };

        Command::new("powershell.exe")
            .args(["-NoProfile", "-NonInteractive", "-Command", &ps_cmd])
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()
            .map_err(|e| PlatformError::Launch(e.to_string()))?;

        Ok(())
    }

    fn run_system_action(&self, action: &str) -> Result<(), PlatformError> {
        match action {
            "lock" => {
                Command::new("rundll32.exe")
                    .args(["user32.dll,LockWorkStation"])
                    .creation_flags(CREATE_NO_WINDOW)
                    .spawn()
                    .map_err(|e| PlatformError::Launch(e.to_string()))?;
                Ok(())
            }
            "sleep" => {
                Command::new("rundll32.exe")
                    .args(["powrprof.dll,SetSuspendState", "0,1,0"])
                    .creation_flags(CREATE_NO_WINDOW)
                    .spawn()
                    .map_err(|e| PlatformError::Launch(e.to_string()))?;
                Ok(())
            }
            "explorer" => self.open_path_or_explorer(None),
            "taskmgr" => {
                Command::new("taskmgr.exe")
                    .spawn()
                    .map_err(|e| PlatformError::Launch(e.to_string()))?;
                Ok(())
            }
            "terminal" => {
                if Command::new("wt.exe").spawn().is_err() {
                    Command::new("powershell.exe")
                        .spawn()
                        .map_err(|e| PlatformError::Launch(e.to_string()))?;
                }
                Ok(())
            }
            "signout" => {
                Command::new("shutdown.exe")
                    .args(["/l"])
                    .creation_flags(CREATE_NO_WINDOW)
                    .spawn()
                    .map_err(|e| PlatformError::Launch(e.to_string()))?;
                Ok(())
            }
            "restart" => {
                Command::new("shutdown.exe")
                    .args(["/r", "/t", "0"])
                    .creation_flags(CREATE_NO_WINDOW)
                    .spawn()
                    .map_err(|e| PlatformError::Launch(e.to_string()))?;
                Ok(())
            }
            other => Err(PlatformError::Launch(format!("Unknown system action: {other}"))),
        }
    }

    fn set_brave_as_default_prompt(&self) -> Result<(), PlatformError> {
        Command::new("cmd")
            .args(["/C", "start", "ms-settings:defaultapps"])
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()
            .map_err(|e| PlatformError::Launch(e.to_string()))?;
        Ok(())
    }

    fn open_url_in_brave(&self, url: &str, custom_brave_path: Option<&str>) -> Result<(), PlatformError> {
        let parsed = url::Url::parse(url)
            .map_err(|_| PlatformError::Launch("Invalid URL provided.".into()))?;
        if parsed.scheme() != "http" && parsed.scheme() != "https" {
            return Err(PlatformError::Launch("Only http and https URLs are allowed.".into()));
        }
        let brave = self
            .detect_brave_path_with_override(custom_brave_path)
            .ok_or_else(|| PlatformError::Launch("Brave is not installed.".into()))?;
        Command::new(brave)
            .arg(parsed.as_str())
            .spawn()
            .map_err(|e| PlatformError::Launch(e.to_string()))?;
        Ok(())
    }

    fn reveal_in_explorer(&self, path: &str) -> Result<(), PlatformError> {
        let target = Path::new(path);
        if !target.exists() {
            return Err(PlatformError::Launch(format!("Path does not exist: {path}")));
        }
        Command::new("explorer.exe")
            .arg(format!("/select,{}", target.display()))
            .spawn()
            .map_err(|e| PlatformError::Launch(e.to_string()))?;
        Ok(())
    }

    fn set_launch_on_startup(&self, enabled: bool) -> Result<(), PlatformError> {
        let hkcu = RegKey::predef(HKEY_CURRENT_USER);
        let run_key = hkcu
            .open_subkey_with_flags(
                r"Software\Microsoft\Windows\CurrentVersion\Run",
                KEY_WRITE,
            )
            .map_err(|e| PlatformError::Launch(format!("Failed to open Run key: {e}")))?;

        if enabled {
            let exe = std::env::current_exe()
                .map_err(|e| PlatformError::Launch(format!("Failed to resolve current exe: {e}")))?;
            let val = format!("\"{}\"", exe.display());
            run_key
                .set_value("Intrepid", &val)
                .map_err(|e| PlatformError::Launch(format!("Failed to write startup value: {e}")))?;
        } else {
            let _ = run_key.delete_value("Intrepid");
        }
        Ok(())
    }

    fn extract_icons_batch(&self, exe_paths: &[String]) -> Vec<(String, String)> {
        if exe_paths.is_empty() {
            return Vec::new();
        }
        let valid_paths: Vec<&String> = exe_paths
            .iter()
            .filter(|p| Path::new(p).exists())
            .take(80)
            .collect();
        if valid_paths.is_empty() {
            return Vec::new();
        }

        let joined = valid_paths
            .iter()
            .map(|p| p.replace('\'', "''"))
            .collect::<Vec<_>>()
            .join("','");

        let script = format!(
            "Add-Type -AssemblyName System.Drawing; \
             $paths = @('{joined}'); \
             foreach ($p in $paths) {{ \
               try {{ \
                 $ico = [System.Drawing.Icon]::ExtractAssociatedIcon($p); \
                 if ($ico) {{ \
                   $bmp = $ico.ToBitmap(); \
                   $ms = New-Object System.IO.MemoryStream; \
                   $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png); \
                   $b64 = [Convert]::ToBase64String($ms.ToArray()); \
                   Write-Output ($p + '|' + $b64); \
                   $ms.Dispose(); $bmp.Dispose(); $ico.Dispose(); \
                 }} \
               }} catch {{}} \
             }}"
        );

        let Ok(output) = Command::new("powershell")
            .args(["-NoProfile", "-NonInteractive", "-Command", &script])
            .creation_flags(CREATE_NO_WINDOW)
            .output()
        else {
            return Vec::new();
        };

        let stdout = String::from_utf8_lossy(&output.stdout);
        let mut out = Vec::new();
        for line in stdout.lines() {
            if let Some((path, b64)) = line.split_once('|') {
                let b64_trimmed = b64.trim();
                if !b64_trimmed.is_empty() {
                    out.push((
                        path.to_string(),
                        format!("data:image/png;base64,{b64_trimmed}"),
                    ));
                }
            }
        }
        out
    }

    fn focus_window_by_title(&self, title_substring: &str) -> bool {
        let escaped = title_substring.replace('\'', "''");
        let script = format!(
            "$p = Get-Process brave -ErrorAction SilentlyContinue | Where-Object {{ $_.MainWindowTitle -like '*{escaped}*' }} | Select-Object -First 1; \
             if ($p -and $p.MainWindowHandle -ne 0) {{ \
               Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public class Win32 {{ [DllImport(\"user32.dll\")] public static extern bool SetForegroundWindow(IntPtr hWnd); [DllImport(\"user32.dll\")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow); }}'; \
               [Win32]::ShowWindow($p.MainWindowHandle, 9) | Out-Null; \
               [Win32]::SetForegroundWindow($p.MainWindowHandle) | Out-Null; \
               Write-Output 'OK'; \
             }}"
        );
        Command::new("powershell")
            .args(["-NoProfile", "-NonInteractive", "-Command", &script])
            .creation_flags(CREATE_NO_WINDOW)
            .output()
            .map(|o| String::from_utf8_lossy(&o.stdout).contains("OK"))
            .unwrap_or(false)
    }

    fn get_boot_shell_status(&self, restore_dir: &Path) -> BootShellStatus {
        let hkcu = RegKey::predef(HKEY_CURRENT_USER);
        let current_shell = hkcu
            .open_subkey_with_flags(
                r"Software\Microsoft\Windows NT\CurrentVersion\Winlogon",
                KEY_READ,
            )
            .ok()
            .and_then(|k| k.get_value::<String, _>("Shell").ok())
            .filter(|s| !s.trim().is_empty());

        let enabled = current_shell
            .as_deref()
            .is_some_and(|s| s.to_ascii_lowercase().contains("intrepid"));

        let restore_path = restore_dir.join("restore-windows-shell.bat");
        let restore_script_path = if restore_path.exists() {
            Some(restore_path.to_string_lossy().to_string())
        } else {
            None
        };

        BootShellStatus {
            enabled,
            current_shell,
            restore_script_path,
        }
    }

    fn set_boot_shell(&self, enabled: bool, restore_dir: &Path) -> Result<BootShellStatus, PlatformError> {
        let _ = std::fs::create_dir_all(restore_dir);
        let restore_path = restore_dir.join("restore-windows-shell.bat");
        let restore_contents = "@echo off\r\nreg delete \"HKCU\\Software\\Microsoft\\Windows NT\\CurrentVersion\\Winlogon\" /v Shell /f >nul 2>&1\r\nstart explorer.exe\r\n";
        std::fs::write(&restore_path, restore_contents)?;

        let hkcu = RegKey::predef(HKEY_CURRENT_USER);
        let (winlogon, _) = hkcu
            .create_subkey(r"Software\Microsoft\Windows NT\CurrentVersion\Winlogon")
            .map_err(|e| PlatformError::Launch(format!("Failed to open Winlogon key: {e}")))?;

        if enabled {
            let exe = std::env::current_exe()
                .map_err(|e| PlatformError::Launch(format!("Failed to resolve current exe: {e}")))?;
            let val = format!("\"{}\"", exe.display());
            winlogon
                .set_value("Shell", &val)
                .map_err(|e| PlatformError::Launch(format!("Failed to set boot shell: {e}")))?;
        } else {
            let _ = winlogon.delete_value("Shell");
        }

        Ok(self.get_boot_shell_status(restore_dir))
    }

    fn open_path_or_explorer(&self, path: Option<&str>) -> Result<(), PlatformError> {
        match path {
            Some(p) => {
                let target = Path::new(p);
                if !target.exists() {
                    return Err(PlatformError::Launch(format!("Path does not exist: {p}")));
                }
                Command::new("explorer.exe")
                    .arg(target)
                    .spawn()
                    .map_err(|e| PlatformError::Launch(e.to_string()))?;
            }
            None => {
                Command::new("explorer.exe")
                    .spawn()
                    .map_err(|e| PlatformError::Launch(e.to_string()))?;
            }
        }
        Ok(())
    }

    fn apply_strict_ifeo(&self, blocked_processes: &[String], restore_dir: &Path) -> Result<(), PlatformError> {
        let _ = std::fs::create_dir_all(restore_dir);
        let safe_names: Vec<String> = blocked_processes
            .iter()
            .map(|p| p.trim().to_ascii_lowercase())
            .filter(|p| !p.is_empty() && p.ends_with(".exe") && p != "brave.exe")
            .filter(|p| p.chars().all(|c| c.is_ascii_alphanumeric() || c == '.' || c == '_' || c == '-'))
            .collect();

        if safe_names.is_empty() {
            return Err(PlatformError::Launch("No valid browser process names to lock.".into()));
        }

        // Always write the full rollback script before applying any IFEO rules
        let rollback_path = restore_dir.join("rollback-browsers.bat");
        let mut rollback_lines = vec!["@echo off".to_string()];
        let mut apply_lines = vec!["@echo off".to_string()];

        for exe in &safe_names {
            let key = format!(
                "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Image File Execution Options\\{exe}"
            );
            rollback_lines.push(format!("reg delete \"{key}\" /v Debugger /f >nul 2>&1"));
            apply_lines.push(format!(
                "reg add \"{key}\" /v Debugger /t REG_SZ /d \"systray.exe\" /f"
            ));
        }
        std::fs::write(&rollback_path, rollback_lines.join("\r\n") + "\r\n")?;

        let apply_path = restore_dir.join("apply-strict-browsers.bat");
        std::fs::write(&apply_path, apply_lines.join("\r\n") + "\r\n")?;

        let apply_escaped = apply_path.to_string_lossy().replace('\'', "''");
        let status = Command::new("powershell")
            .args([
                "-NoProfile",
                "-NonInteractive",
                "-Command",
                &format!(
                    "$p = Start-Process -FilePath cmd.exe -ArgumentList '/c', '\"{apply_escaped}\"' -Verb RunAs -PassThru -Wait; exit $p.ExitCode"
                ),
            ])
            .creation_flags(CREATE_NO_WINDOW)
            .status()
            .map_err(|e| PlatformError::Launch(format!("UAC elevation failed: {e}")))?;

        if !status.success() {
            return Err(PlatformError::Launch(
                "Strict mode elevation was cancelled or failed.".into(),
            ));
        }
        Ok(())
    }

    fn rollback_strict_ifeo(&self, restore_dir: &Path) -> Result<(), PlatformError> {
        let rollback_path = restore_dir.join("rollback-browsers.bat");
        if !rollback_path.exists() {
            return Ok(());
        }
        let rollback_escaped = rollback_path.to_string_lossy().replace('\'', "''");
        let status = Command::new("powershell")
            .args([
                "-NoProfile",
                "-NonInteractive",
                "-Command",
                &format!(
                    "$p = Start-Process -FilePath cmd.exe -ArgumentList '/c', '\"{rollback_escaped}\"' -Verb RunAs -PassThru -Wait; exit $p.ExitCode"
                ),
            ])
            .creation_flags(CREATE_NO_WINDOW)
            .status()
            .map_err(|e| PlatformError::Launch(format!("Rollback elevation failed: {e}")))?;

        if !status.success() {
            return Err(PlatformError::Launch(
                "Rollback elevation was cancelled or failed.".into(),
            ));
        }
        Ok(())
    }
}

fn scan_start_menu_shortcuts(out: &mut Vec<AppEntry>, seen: &mut HashSet<String>) {
    let script = r#"
$sh = New-Object -ComObject WScript.Shell
$roots = @(
  [Environment]::GetFolderPath('StartMenu') + '\Programs',
  [Environment]::GetFolderPath('CommonStartMenu') + '\Programs'
)
foreach ($r in $roots) {
  if (Test-Path $r) {
    Get-ChildItem -Path $r -Filter '*.lnk' -Recurse -ErrorAction SilentlyContinue | ForEach-Object {
      try {
        $sc = $sh.CreateShortcut($_.FullName)
        if ($sc.TargetPath -and $sc.TargetPath.ToLower().EndsWith('.exe')) {
          Write-Output ($_.BaseName + '|' + $sc.TargetPath + '|' + $sc.Arguments)
        }
      } catch {}
    }
  }
}
"#;

    let Ok(output) = Command::new("powershell")
        .args(["-NoProfile", "-NonInteractive", "-Command", script])
        .creation_flags(CREATE_NO_WINDOW)
        .output()
    else {
        return;
    };

    let stdout = String::from_utf8_lossy(&output.stdout);
    for line in stdout.lines() {
        let mut parts = line.splitn(3, '|');
        let Some(name) = parts.next() else { continue };
        let Some(exe) = parts.next() else { continue };
        let args = parts.next().unwrap_or("").trim();

        let lower_name = name.to_ascii_lowercase();
        if lower_name.contains("uninstall") || lower_name.contains("readme") || lower_name.contains("help") {
            continue;
        }
        if !Path::new(exe).exists() {
            continue;
        }
        let norm = exe.to_ascii_lowercase();
        if seen.insert(norm.clone()) {
            out.push(AppEntry {
                id: format!("sm:{}", norm),
                name: name.trim().to_string(),
                executable_path: exe.to_string(),
                arguments: if args.is_empty() { None } else { Some(args.to_string()) },
                icon_data_url: None,
                group_id: "all".to_string(),
                pinned: false,
                hidden: false,
                launch_count: 0,
                last_launched_at: None,
                source: AppSource::StartMenu,
            });
        }
    }
}

fn scan_dir_shallow(
    dir: &Path,
    out: &mut Vec<AppEntry>,
    seen: &mut HashSet<String>,
    depth: usize,
) {
    if depth == 0 {
        return;
    }
    let Ok(entries) = std::fs::read_dir(dir) else {
        return;
    };
    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_dir() {
            scan_dir_shallow(&path, out, seen, depth - 1);
        } else if path
            .extension()
            .and_then(|s| s.to_str())
            .is_some_and(|e| e.eq_ignore_ascii_case("exe"))
        {
            let Some(stem) = path.file_stem().and_then(|s| s.to_str()) else {
                continue;
            };
            let lower_stem = stem.to_ascii_lowercase();
            if lower_stem.contains("unins") || lower_stem.contains("setup") {
                continue;
            }
            let full = path.to_string_lossy().to_string();
            let norm = full.to_ascii_lowercase();
            if seen.insert(norm.clone()) {
                out.push(AppEntry {
                    id: format!("pf:{}", norm),
                    name: stem.to_string(),
                    executable_path: full,
                    arguments: None,
                    icon_data_url: None,
                    group_id: "all".to_string(),
                    pinned: false,
                    hidden: false,
                    launch_count: 0,
                    last_launched_at: None,
                    source: AppSource::ProgramFiles,
                });
            }
        }
    }
}
