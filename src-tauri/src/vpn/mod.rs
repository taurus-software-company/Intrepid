use serde::{Deserialize, Serialize};
use specta::Type;

use crate::error::AppError;

#[derive(Debug, Clone, Copy, Serialize, Deserialize, Type, PartialEq, Eq, Default)]
#[serde(rename_all = "snake_case")]
pub enum VpnRoutingMode {
    #[default]
    ProxyOnly,
    SystemWide,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct VpnProfile {
    pub id: String,
    pub name: String,
    pub endpoint: String,
    pub address: String,
    pub dns: Option<String>,
    pub listen_port: Option<u16>,
    pub routing_mode: VpnRoutingMode,
}

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct VpnStatus {
    pub connected: bool,
    pub active_profile_name: Option<String>,
    pub endpoint: Option<String>,
    pub routing_mode: VpnRoutingMode,
    pub socks5_port: Option<u16>,
}

/// Parse a WireGuard `.conf` file without persisting the private key in SQLite.
/// Private keys must be stored in the OS credential vault via `keyring`.
pub fn parse_wireguard_conf(name: &str, raw_conf: &str) -> Result<(VpnProfile, String), AppError> {
    let mut endpoint = String::new();
    let mut address = String::new();
    let mut dns = None;
    let mut private_key = String::new();

    for line in raw_conf.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() || trimmed.starts_with('#') || trimmed.starts_with('[') {
            continue;
        }
        if let Some((k, v)) = trimmed.split_once('=') {
            let key = k.trim().to_ascii_lowercase();
            let val = v.trim();
            match key.as_str() {
                "privatekey" => private_key = val.to_string(),
                "address" => address = val.to_string(),
                "dns" => dns = Some(val.to_string()),
                "endpoint" => endpoint = val.to_string(),
                _ => {}
            }
        }
    }

    if private_key.is_empty() || endpoint.is_empty() || address.is_empty() {
        return Err(AppError::validation(
            "WireGuard config must include PrivateKey, Address, and Endpoint.",
        ));
    }

    let profile = VpnProfile {
        id: format!("vpn-{}", uuid::Uuid::new_v4()),
        name: name.trim().to_string(),
        endpoint,
        address,
        dns,
        listen_port: None,
        routing_mode: VpnRoutingMode::ProxyOnly,
    };

    Ok((profile, private_key))
}
