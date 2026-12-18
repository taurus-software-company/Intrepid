use crate::models::AppEntry;
use crate::platform::{PlatformError, PlatformProvider};

pub fn scan_applications(platform: &dyn PlatformProvider) -> Result<Vec<AppEntry>, PlatformError> {
    platform.discover_installed_apps()
}
