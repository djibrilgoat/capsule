//! Sauvegarde automatique : écrit une Capture déjà chiffrée (par l'interface) dans le dossier
//! choisi, puis ne garde que les plus récentes. Le contenu n'est jamais lu ici.

use std::fs;
use std::path::{Path, PathBuf};

/// Un nom de fichier sûr : « capsule-…​.capsule », sans dossier ni caractère spécial.
fn nom_valide(nom: &str) -> bool {
    nom.starts_with("capsule-")
        && nom.ends_with(".capsule")
        && nom.len() < 120
        && nom.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '.')
        && !nom.contains("..")
}

/// Les fichiers de sauvegarde du dossier, du plus récent au plus ancien (la date est dans le nom).
fn sauvegardes(dossier: &Path) -> Vec<PathBuf> {
    let mut v: Vec<PathBuf> = fs::read_dir(dossier)
        .map(|it| {
            it.filter_map(|e| e.ok())
                .map(|e| e.path())
                .filter(|p| p.is_file() && p.file_name().and_then(|n| n.to_str()).map(nom_valide).unwrap_or(false))
                .collect()
        })
        .unwrap_or_default();
    v.sort();
    v.reverse();
    v
}

fn ecrire(dossier: &Path, nom: &str, texte: &str, garder: usize) -> Result<PathBuf, String> {
    if !nom_valide(nom) {
        return Err("Nom de sauvegarde invalide.".into());
    }
    if !dossier.is_dir() {
        return Err("Le dossier de sauvegarde est introuvable (clé USB débranchée ?).".into());
    }
    let cible = dossier.join(nom);
    // Écriture dans un fichier temporaire puis renommage : jamais de sauvegarde à moitié écrite.
    let tmp = dossier.join(format!("{nom}.tmp"));
    fs::write(&tmp, texte).map_err(|e| format!("Écriture impossible : {e}"))?;
    fs::rename(&tmp, &cible).map_err(|e| format!("Écriture impossible : {e}"))?;
    for vieux in sauvegardes(dossier).into_iter().skip(garder.max(1)) {
        let _ = fs::remove_file(vieux);
    }
    Ok(cible)
}

#[tauri::command]
pub fn sauvegarde_ecrire(dossier: String, nom: String, texte: String, garder: usize) -> Result<String, String> {
    ecrire(Path::new(&dossier), &nom, &texte, garder).map(|p| p.to_string_lossy().into_owned())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn refuse_les_noms_dangereux() {
        assert!(nom_valide("capsule-alex-2026-12-19.capsule"));
        assert!(!nom_valide("../capsule-a.capsule"));
        assert!(!nom_valide("capsule-a/b.capsule"));
        assert!(!nom_valide("autre.capsule"));
        assert!(!nom_valide("capsule-a.txt"));
    }

    #[test]
    fn garde_les_plus_recentes() {
        let d = std::env::temp_dir().join(format!("capsule-test-{}", std::process::id()));
        let _ = fs::remove_dir_all(&d);
        fs::create_dir_all(&d).unwrap();
        fs::write(d.join("autre-fichier.txt"), "x").unwrap();
        for j in 1..=5 {
            ecrire(&d, &format!("capsule-alex-2026-12-0{j}.capsule"), "{}", 3).unwrap();
        }
        let restants: Vec<String> = sauvegardes(&d).iter().map(|p| p.file_name().unwrap().to_string_lossy().into_owned()).collect();
        assert_eq!(restants, vec!["capsule-alex-2026-12-05.capsule", "capsule-alex-2026-12-04.capsule", "capsule-alex-2026-12-03.capsule"]);
        assert!(d.join("autre-fichier.txt").exists());
        fs::remove_dir_all(&d).unwrap();
    }
}
