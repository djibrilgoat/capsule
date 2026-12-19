//! Saisie rapide : Ctrl + Maj + Espace ramène Capsule et ouvre la saisie,
//! même quand Capsule est en arrière-plan.

use tauri::{AppHandle, Emitter};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

fn raccourci() -> Shortcut {
    Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::Space)
}

pub fn installer(app: &AppHandle) -> tauri::Result<()> {
    let cible = raccourci();
    app.plugin(
        tauri_plugin_global_shortcut::Builder::new()
            .with_handler(move |app, shortcut, event| {
                if shortcut == &cible && event.state() == ShortcutState::Pressed {
                    crate::natif::montrer(app);
                    let _ = app.emit("saisie-rapide", ());
                }
            })
            .build(),
    )?;
    // Un autre logiciel tient peut-être déjà ce raccourci : Capsule s'en passe, sans erreur.
    let _ = app.global_shortcut().register(raccourci());
    Ok(())
}
