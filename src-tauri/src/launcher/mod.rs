use crate::platform::{PlatformError, PlatformProvider};

pub fn launch_app_by_path(
    platform: &dyn PlatformProvider,
    executable_path: &str,
    arguments: Option<&str>,
) -> Result<u32, PlatformError> {
    let args: Vec<String> = arguments
        .map(|s| s.split_whitespace().map(str::to_string).collect())
        .unwrap_or_default();

    platform.launch_executable(executable_path, &args)
}
