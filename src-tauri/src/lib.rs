//! Cœur de Capsule : données (SQLCipher), trousseau, fenêtres d'apps.
//! L'interface ne parle jamais directement aux services externes : elle lit le
//! Noyau, et ce sont les connecteurs qui le remplissent.

mod appview;
mod db;
mod secrets;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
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
            appview::appview_close,
            appview::appview_close_all,
            appview::appwindow_open,
        ])
        .run(tauri::generate_context!())
        .expect("Capsule n'a pas pu démarrer");
}
