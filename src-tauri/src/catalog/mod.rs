use serde::{Deserialize, Serialize};
use specta::Type;

use crate::error::AppError;

#[derive(Debug, Clone, Copy, Serialize, Deserialize, Type, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum CatalogSource {
    Aitmpl,
    OpenSourceAlternative,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct CatalogItem {
    pub id: String,
    pub source: CatalogSource,
    pub kind: String,
    pub category: String,
    pub name: String,
    pub description: String,
    pub author: Option<String>,
    pub license: Option<String>,
    pub repo_url: Option<String>,
    pub install_cmd: Option<String>,
    pub downloads: u64,
    pub stars: u64,
    pub requires_security_review: bool,
}

pub fn requires_security_gate(kind: &str) -> bool {
    matches!(
        kind.trim().to_ascii_lowercase().as_str(),
        "hook" | "hooks" | "mcp" | "mcps" | "mod" | "mods"
    )
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct SyncResult {
    pub source: CatalogSource,
    pub updated: bool,
    pub item_count: usize,
    pub sha256: Option<String>,
}

pub trait CatalogProvider: Send + Sync {
    fn search(&self, query: &str, kind: Option<&str>) -> Result<Vec<CatalogItem>, AppError>;
    fn sync(&self) -> Result<SyncResult, AppError>;
}
