use std::collections::HashSet;
use std::sync::Mutex;

use serde::{Deserialize, Serialize};
use specta::Type;

#[derive(Debug, Clone, Copy, Serialize, Deserialize, Type, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum AiProviderKind {
    LocalOllama,
    OpenRouter,
    Custom,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, Type, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum ToolApprovalDecision {
    AllowOnce,
    AllowSession,
    Deny,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct AiProviderConfig {
    pub kind: AiProviderKind,
    pub base_url: String,
    pub model: String,
    pub session_only: bool,
}

impl Default for AiProviderConfig {
    fn default() -> Self {
        Self {
            kind: AiProviderKind::LocalOllama,
            base_url: "http://127.0.0.1:11434".to_string(),
            model: "qwen2.5-coder:7b".to_string(),
            session_only: false,
        }
    }
}

pub const CURATED_OPENROUTER_FREE_MODELS: &[&str] = &[
    "qwen/qwen3-coder:free",
    "minimax/minimax-m2.5:free",
    "meta-llama/llama-3.3-70b-instruct:free",
    "openrouter/free",
];

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct AiToolCall {
    pub id: String,
    pub name: String,
    pub arguments_json: String,
    pub requires_approval: bool,
    pub status: String,
}

#[derive(Default)]
pub struct ToolApprovalRegistry {
    session_allowed: Mutex<HashSet<String>>,
}

impl ToolApprovalRegistry {
    pub fn is_read_only_tool(name: &str) -> bool {
        matches!(
            name,
            "list_apps"
                | "read_file"
                | "search_workspace"
                | "get_browser_policy_status"
                | "search_catalog"
                | "vpn_status"
                | "list_flows"
                | "get_flow"
        )
    }

    pub fn requires_approval(&self, tool_name: &str) -> bool {
        if Self::is_read_only_tool(tool_name) {
            return false;
        }
        !self.session_allowed.lock().unwrap().contains(tool_name)
    }

    pub fn record_decision(&self, tool_name: &str, decision: ToolApprovalDecision) -> bool {
        match decision {
            ToolApprovalDecision::AllowOnce => true,
            ToolApprovalDecision::AllowSession => {
                self.session_allowed
                    .lock()
                    .unwrap()
                    .insert(tool_name.to_string());
                true
            }
            ToolApprovalDecision::Deny => false,
        }
    }
}
