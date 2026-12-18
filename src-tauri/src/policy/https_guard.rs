use serde::{Deserialize, Serialize};
use specta::Type;
use url::Url;

use crate::error::{AppError, ErrorKind};

#[derive(Debug, Clone, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct HttpsGuardResult {
    pub url: String,
    pub upgraded: bool,
    pub notice: Option<String>,
}

/// Enforces HTTPS-only outbound URLs for the Productivity Catalog, AI tools, and Flows.
/// Rewrites `http://` to `https://` with a notice; blocks non-HTTP(S) schemes.
pub struct HttpsGuard;

impl HttpsGuard {
    pub fn validate_and_upgrade(raw: &str) -> Result<HttpsGuardResult, AppError> {
        let trimmed = raw.trim();
        let mut parsed = Url::parse(trimmed)
            .map_err(|_| AppError::new(ErrorKind::Policy, format!("Invalid URL: {trimmed}")))?;

        match parsed.scheme() {
            "https" => Ok(HttpsGuardResult {
                url: parsed.to_string(),
                upgraded: false,
                notice: None,
            }),
            "http" => {
                parsed
                    .set_scheme("https")
                    .map_err(|_| AppError::new(ErrorKind::Policy, "Failed to upgrade URL to HTTPS."))?;
                Ok(HttpsGuardResult {
                    url: parsed.to_string(),
                    upgraded: true,
                    notice: Some("Upgraded to HTTPS.".to_string()),
                })
            }
            other => Err(AppError::new(
                ErrorKind::Policy,
                format!("Blocked insecure or unsupported URL scheme: '{other}'"),
            )),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn upgrades_http_and_blocks_javascript() {
        let res = HttpsGuard::validate_and_upgrade("http://example.com/docs").unwrap();
        assert_eq!(res.url, "https://example.com/docs");
        assert!(res.upgraded);

        assert!(HttpsGuard::validate_and_upgrade("javascript:alert(1)").is_err());
    }
}
