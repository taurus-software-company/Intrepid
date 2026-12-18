use std::collections::HashMap;
use std::io::{Read, Write};
use std::path::Path;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Mutex;

use portable_pty::{native_pty_system, CommandBuilder, MasterPty, PtySize};
use serde::{Deserialize, Serialize};
use specta::Type;
use tauri::{AppHandle, Emitter};

use crate::error::{AppError, ErrorKind};

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct TerminalOutputEvent {
    pub session_id: String,
    pub generation: u64,
    pub data: String,
}

struct PtySession {
    generation: u64,
    master: Box<dyn MasterPty + Send>,
    writer: Box<dyn Write + Send>,
}

#[derive(Default)]
pub struct PtyManager {
    sessions: Mutex<HashMap<String, PtySession>>,
    next_gen: AtomicU64,
}

impl PtyManager {
    /// Spawn a PTY with an explicit program and argument vector (never a shell string).
    pub fn spawn_terminal(
        &self,
        app: &AppHandle,
        session_id: String,
        program: &str,
        args: &[String],
        cwd: &Path,
        cols: u16,
        rows: u16,
    ) -> Result<u64, AppError> {
        if program.trim().is_empty() {
            return Err(AppError::validation("Terminal program path cannot be empty."));
        }
        if !cwd.exists() || !cwd.is_dir() {
            return Err(AppError::not_found(format!(
                "Terminal working directory does not exist: {}",
                cwd.display()
            )));
        }

        let pty_system = native_pty_system();
        let pair = pty_system
            .openpty(PtySize {
                rows: rows.max(4),
                cols: cols.max(20),
                pixel_width: 0,
                pixel_height: 0,
            })
            .map_err(|e| AppError::new(ErrorKind::Process, format!("Failed to open PTY: {e}")))?;

        let mut cmd = CommandBuilder::new(program);
        for arg in args {
            cmd.arg(arg);
        }
        cmd.cwd(cwd);

        let _child = pair
            .slave
            .spawn_command(cmd)
            .map_err(|e| AppError::new(ErrorKind::Process, format!("Failed to spawn shell: {e}")))?;

        let mut reader = pair
            .master
            .try_clone_reader()
            .map_err(|e| AppError::new(ErrorKind::Process, format!("Failed to clone PTY reader: {e}")))?;
        let writer = pair
            .master
            .take_writer()
            .map_err(|e| AppError::new(ErrorKind::Process, format!("Failed to take PTY writer: {e}")))?;

        let generation = self.next_gen.fetch_add(1, Ordering::SeqCst) + 1;
        {
            let mut guard = self.sessions.lock().unwrap();
            guard.insert(
                session_id.clone(),
                PtySession {
                    generation,
                    master: pair.master,
                    writer,
                },
            );
        }

        let app_handle = app.clone();
        std::thread::spawn(move || {
            let mut buf = [0u8; 4096];
            loop {
                match reader.read(&mut buf) {
                    Ok(0) | Err(_) => break,
                    Ok(n) => {
                        let text = String::from_utf8_lossy(&buf[..n]).to_string();
                        let _ = app_handle.emit(
                            "terminal://output",
                            TerminalOutputEvent {
                                session_id: session_id.clone(),
                                generation,
                                data: text,
                            },
                        );
                    }
                }
            }
        });

        Ok(generation)
    }

    pub fn write_terminal(&self, session_id: &str, data: &str) -> Result<(), AppError> {
        let mut guard = self.sessions.lock().unwrap();
        let session = guard
            .get_mut(session_id)
            .ok_or_else(|| AppError::not_found(format!("Terminal session not found: {session_id}")))?;
        session
            .writer
            .write_all(data.as_bytes())
            .map_err(|e| AppError::new(ErrorKind::Process, format!("PTY write failed: {e}")))?;
        let _ = session.writer.flush();
        Ok(())
    }

    pub fn resize_terminal(&self, session_id: &str, cols: u16, rows: u16) -> Result<(), AppError> {
        let guard = self.sessions.lock().unwrap();
        let session = guard
            .get(session_id)
            .ok_or_else(|| AppError::not_found(format!("Terminal session not found: {session_id}")))?;
        session
            .master
            .resize(PtySize {
                rows: rows.max(4),
                cols: cols.max(20),
                pixel_width: 0,
                pixel_height: 0,
            })
            .map_err(|e| AppError::new(ErrorKind::Process, format!("PTY resize failed: {e}")))?;
        Ok(())
    }

    pub fn kill_terminal(&self, session_id: &str) -> Result<(), AppError> {
        let mut guard = self.sessions.lock().unwrap();
        guard.remove(session_id);
        Ok(())
    }
}
