use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::Mutex;

/// Scaffolded JSON-RPC LSP bridge: one language server per (workspace, language).
#[derive(Default)]
pub struct LspManager {
    servers: Mutex<HashMap<(PathBuf, String), u32>>,
}

impl LspManager {
    pub fn active_count(&self) -> usize {
        self.servers.lock().unwrap().len()
    }
}
