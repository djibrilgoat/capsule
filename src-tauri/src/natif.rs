//! Ce qui fait de Capsule une vraie app de bureau : une seule instance,
//! une icône près de l'horloge, une fenêtre qui n'apparaît qu'une fois prête.

use std::time::Duration;

use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Manager};

/// Ramène la fenêtre principale au premier plan.
pub fn montrer(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
    }
}

/// Icône dans la zone de notification : clic pour ouvrir, menu pour quitter.
pub fn icone_zone_notification(app: &AppHandle) -> tauri::Result<()> {
    let ouvrir = MenuItem::with_id(app, "ouvrir", "Ouvrir Capsule", true, None::<&str>)?;
    let quitter = MenuItem::with_id(app, "quitter", "Quitter Capsule", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&ouvrir, &quitter])?;
    let mut builder = TrayIconBuilder::with_id("capsule")
        .tooltip("Capsule")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "ouvrir" => montrer(app),
            "quitter" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                montrer(tray.app_handle());
            }
        });
    if let Some(icone) = app.default_window_icon() {
        builder = builder.icon(icone.clone());
    }
    builder.build(app)?;
    Ok(())
}

/// La fenêtre part cachée (pas de flash blanc) et l'interface l'affiche une fois
/// dessinée. Filet de sécurité : si l'interface ne l'a pas fait en 4 s, on l'affiche.
pub fn filet_affichage(app: &AppHandle) {
    let handle = app.clone();
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_secs(4));
        if let Some(w) = handle.get_webview_window("main") {
            if !w.is_visible().unwrap_or(true) {
                let _ = w.show();
            }
        }
    });
}
