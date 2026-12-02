use tauri::menu::{Menu, MenuItem};
use tauri::tray::TrayIconBuilder;
use tauri::{AppHandle, Emitter, Manager};

pub fn setup_tray(app: &AppHandle) -> tauri::Result<()> {
    let show = MenuItem::with_id(app, "show", "Show Intrepid", true, None::<&str>)?;
    let youtube = MenuItem::with_id(app, "youtube", "Open YouTube Player", true, None::<&str>)?;
    let pause_policy = MenuItem::with_id(app, "pause_policy", "Pause Browser Policy", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&show, &youtube, &pause_policy, &quit])?;

    TrayIconBuilder::new()
        .menu(&menu)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "show" => {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
            "youtube" => {
                let _ = app.emit("tray://open-youtube", ());
            }
            "pause_policy" => {
                let _ = app.emit("tray://pause-policy", ());
            }
            "quit" => {
                app.exit(0);
            }
            _ => {}
        })
        .build(app)?;

    Ok(())
}
