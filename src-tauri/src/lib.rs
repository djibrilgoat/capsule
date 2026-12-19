//! Cœur de Capsule : données (SQLCipher), trousseau, fenêtres d'apps.
//! L'interface ne parle jamais directement aux services externes : elle lit le
//! Noyau, et ce sont les connecteurs qui le remplissent.

mod appview;
mod db;
mod natif;
mod raccourci;
mod sauvegarde;
mod secrets;

use tauri_plugin_window_state::StateFlags;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // En premier : un deuxième lancement ramène la Capsule déjà ouverte.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| natif::montrer(app)))
        // Taille et position retenues ; la visibilité reste gérée par l'interface.
        .plugin(
            tauri_plugin_window_state::Builder::default()
                .with_state_flags(StateFlags::all() & !StateFlags::VISIBLE)
                .build(),
        )
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_autostart::init(tauri_plugin_autostart::MacosLauncher::LaunchAgent, None))
        .setup(|app| {
            natif::icone_zone_notification(app.handle())?;
            natif::filet_affichage(app.handle());
            #[cfg(desktop)]
            raccourci::installer(app.handle())?;
            Ok(())
        })
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        // Choix du dossier de sauvegarde (fenêtre du système).
        .plugin(tauri_plugin_dialog::init())
        .manage(db::Db::default())
        .manage(appview::AppViews::default())
        .invoke_handler(tauri::generate_handler![
            db::db_open,
            db::db_close,
            db::db_execute,
            db::db_select,
            db::db_batch,
            db::db_delete,
            secrets::secret_set,
            secrets::secret_get,
            secrets::secret_delete,
            appview::appview_show,
            appview::appview_hide,
            appview::appview_navigate,
            appview::appview_reparer,
            appview::appview_close,
            appview::appview_close_all,
            appview::appwindow_open,
            sauvegarde::sauvegarde_ecrire,
        ])
        .run(tauri::generate_context!())
        .expect("Capsule n'a pas pu démarrer");
}
