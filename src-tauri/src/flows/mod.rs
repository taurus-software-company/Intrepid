use std::collections::HashMap;

use serde::{Deserialize, Serialize};
use specta::Type;

use crate::error::AppError;

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum FlowTrigger {
    Hotkey { shortcut: String },
    Schedule { cron: String },
    AppEvent { event: String, app_id: Option<String> },
    FileEvent { workspace: String, pattern: String, event: String, debounce_ms: Option<u64> },
    Command { name: String },
    AiEvent { event: String },
    Webhook { path: String, enabled: bool },
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum FlowAction {
    LaunchApp { app_id: String },
    RunTerminal { session: String, command: Vec<String>, requires_approval: bool },
    WriteFile { path: String, content: String },
    AppendFile { path: String, content: String },
    OpenUrl { url: String },
    Notify { title: String, body: String },
    AiPrompt { prompt: String, allowed_tools: Vec<String> },
    CatalogInstall { item_id: String },
    Delay { ms: u64 },
    SetVariable { key: String, value: String },
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct FlowDefinition {
    pub name: String,
    pub description: String,
    #[serde(default)]
    pub enabled: bool,
    pub trigger: FlowTrigger,
    pub actions: Vec<FlowAction>,
}

pub fn parse_flow_toml(raw: &str) -> Result<FlowDefinition, AppError> {
    toml::from_str::<FlowDefinition>(raw)
        .map_err(|e| AppError::validation(format!("Invalid flow TOML: {e}")))
}

pub fn interpolate_template(template: &str, vars: &HashMap<String, String>) -> String {
    let mut out = template.to_string();
    for (k, v) in vars {
        let needle = format!("{{{{{k}}}}}");
        out = out.replace(&needle, v);
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_flow_toml_and_interpolates() {
        let raw = r#"
name = "Save and typecheck"
description = "Run tsc"
enabled = false

[trigger]
type = "file_event"
workspace = "current"
pattern = "**/*.ts"
event = "modified"
debounce_ms = 800

[[actions]]
type = "run_terminal"
session = "workspace"
command = ["npx", "tsc", "--noEmit"]
requires_approval = false
"#;
        let flow = parse_flow_toml(raw).unwrap();
        assert!(!flow.enabled);
        assert_eq!(flow.actions.len(), 1);

        let mut vars = HashMap::new();
        vars.insert("trigger.file_path".to_string(), "src/App.tsx".to_string());
        assert_eq!(
            interpolate_template("Changed {{trigger.file_path}}", &vars),
            "Changed src/App.tsx"
        );
    }
}
