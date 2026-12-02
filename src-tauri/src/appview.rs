//! Fenêtres d'apps : chaque app s'ouvre dans une webview intégrée à la fenêtre
//! Capsule, posée sur la zone que l'interface lui réserve. Les webviews natives
//! ne sont pas soumises aux refus d'affichage des iframes (X-Frame-Options).
//! Les sites chargés ici n'ont accès à aucune commande de Capsule.

use std::collections::HashMap;
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::Mutex;

use tauri::webview::{NewWindowResponse, WebviewBuilder};
use tauri::{AppHandle, LogicalPosition, LogicalSize, Manager, State, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_opener::OpenerExt;
use url::Url;

static POPUPS: AtomicU32 = AtomicU32::new(0);

/// Webview d'app qui accepte les fenêtres pop-up (connexion Google, Notion…).
/// La pop-up s'ouvre dans une fenêtre Capsule qui partage la session de l'app
/// et garde le lien `window.opener` : la connexion revient bien dans l'app.
/// Si la fenêtre ne peut pas être créée, l'adresse s'ouvre dans le navigateur.
fn builder_avec_popups(app: &AppHandle, label: &str, url: Url) -> WebviewBuilder<tauri::Wry> {
    let handle = app.clone();
    WebviewBuilder::new(label, WebviewUrl::External(url)).on_new_window(move |cible, features| {
        let n = POPUPS.fetch_add(1, Ordering::Relaxed);
        let fenetre = WebviewWindowBuilder::new(
            &handle,
            format!("popup-{n}"),
            WebviewUrl::External("about:blank".parse().expect("adresse vide valide")),
        )
        .window_features(features)
        .on_document_title_changed(|w, titre| {
            let _ = w.set_title(&titre);
        })
        .title(cible.as_str())
        .build();
        match fenetre {
            Ok(window) => NewWindowResponse::Create { window },
            Err(_) => {
                let _ = handle.opener().open_url(cible.as_str(), None::<&str>);
                NewWindowResponse::Deny
            }
        }
    })
}

/// Dernière adresse demandée par l'interface pour chaque webview.
#[derive(Default)]
pub struct AppViews(Mutex<HashMap<String, String>>);

fn err<E: std::fmt::Display>(e: E) -> String {
    e.to_string()
}

fn check_label(label: &str) -> Result<(), String> {
    if label.starts_with("app-") && label.len() < 64 && label.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_') {
        Ok(())
    } else {
        Err("Identifiant de fenêtre invalide.".into())
    }
}

fn parse(url: &str) -> Result<Url, String> {
    let u = Url::parse(url).map_err(err)?;
    match u.scheme() {
        "https" | "http" => Ok(u),
        _ => Err("Seules les adresses web peuvent s'ouvrir dans Capsule.".into()),
    }
}

const HORS_ECRAN: f64 = -30000.0;

#[tauri::command]
#[allow(clippy::too_many_arguments)]
pub async fn appview_show(
    app: AppHandle,
    views: State<'_, AppViews>,
    label: String,
    url: String,
    x: f64,
    y: f64,
    width: f64,
    height: f64,
) -> Result<(), String> {
    check_label(&label)?;
    let target = parse(&url)?;
    let pos = LogicalPosition::new(x, y);
    let size = LogicalSize::new(width.max(1.0), height.max(1.0));
    let previous = views.0.lock().map_err(err)?.insert(label.clone(), url.clone());
    if let Some(wv) = app.get_webview(&label) {
        if previous.as_deref() != Some(url.as_str()) {
            wv.navigate(target).map_err(err)?;
        }
        wv.set_position(pos).map_err(err)?;
        wv.set_size(size).map_err(err)?;
        return Ok(());
    }
    let window = app.get_window("main").ok_or("Fenêtre principale introuvable.")?;
    window
        .add_child(builder_avec_popups(&app, &label, target), pos, size)
        .map_err(err)?;
    Ok(())
}

/// Garde la page en mémoire (session conservée) mais la sort de l'écran.
#[tauri::command]
pub async fn appview_hide(app: AppHandle, label: String) -> Result<(), String> {
    check_label(&label)?;
    if let Some(wv) = app.get_webview(&label) {
        wv.set_position(LogicalPosition::new(HORS_ECRAN, HORS_ECRAN)).map_err(err)?;
    }
    Ok(())
}

#[tauri::command]
pub async fn appview_navigate(app: AppHandle, views: State<'_, AppViews>, label: String, url: String) -> Result<(), String> {
    check_label(&label)?;
    let target = parse(&url)?;
    views.0.lock().map_err(err)?.insert(label.clone(), url);
    if let Some(wv) = app.get_webview(&label) {
        wv.navigate(target).map_err(err)?;
    }
    Ok(())
}

/// « Réparer cette app » : vide le cache et les données enregistrées du navigateur intégré
/// (communs à toutes les apps ouvertes dans Capsule), puis recharge l'app.
/// Il faudra se reconnecter une fois aux sites ; les données de Capsule ne sont pas touchées.
#[tauri::command]
pub async fn appview_reparer(app: AppHandle, views: State<'_, AppViews>, label: String) -> Result<(), String> {
    check_label(&label)?;
    let url = views.0.lock().map_err(err)?.get(&label).cloned();
    if let Some(wv) = app.get_webview(&label) {
        wv.clear_all_browsing_data().map_err(err)?;
        if let Some(u) = url {
            wv.navigate(parse(&u)?).map_err(err)?;
        }
    }
    Ok(())
}

#[tauri::command]
pub async fn appview_close(app: AppHandle, views: State<'_, AppViews>, label: String) -> Result<(), String> {
    check_label(&label)?;
    views.0.lock().map_err(err)?.remove(&label);
    if let Some(wv) = app.get_webview(&label) {
        wv.close().map_err(err)?;
    }
    Ok(())
}

/// Au verrouillage, plus aucune app n'est affichée.
#[tauri::command]
pub async fn appview_close_all(app: AppHandle, views: State<'_, AppViews>) -> Result<(), String> {
    views.0.lock().map_err(err)?.clear();
    for (label, wv) in app.webviews() {
        if label.starts_with("app-") {
            wv.close().map_err(err)?;
        }
    }
    Ok(())
}

/// Repli : quand un outil refuse l'affichage intégré, il s'ouvre dans une fenêtre Capsule séparée.
#[tauri::command]
pub async fn appwindow_open(app: AppHandle, label: String, url: String, title: String) -> Result<(), String> {
    check_label(&label)?;
    if let Some(w) = app.get_webview_window(&label) {
        w.set_focus().map_err(err)?;
        return Ok(());
    }
    WebviewWindowBuilder::new(&app, &label, WebviewUrl::External(parse(&url)?))
        .title(title)
        .inner_size(1200.0, 800.0)
        .build()
        .map_err(err)?;
    Ok(())
}
