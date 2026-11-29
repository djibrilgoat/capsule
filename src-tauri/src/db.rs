//! Noyau local : SQLite chiffrée (SQLCipher), tenue par le cœur Rust.
//! L'interface envoie du SQL paramétré ; les migrations sont les mêmes fichiers
//! que ceux du mode navigateur (src/db/migrations).

use std::path::{Path, PathBuf};
use std::sync::Mutex;

use rusqlite::types::{Value as SqlValue, ValueRef};
use rusqlite::{params_from_iter, Connection};
use serde_json::{Map, Number, Value};
use tauri::{AppHandle, Manager, State};

#[derive(Default)]
pub struct Db(Mutex<Option<Connection>>);

fn err<E: std::fmt::Display>(e: E) -> String {
    e.to_string()
}

fn path_for(app: &AppHandle, name: &str) -> Result<PathBuf, String> {
    if name.is_empty() || !name.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_') {
        return Err("Nom de base invalide.".into());
    }
    let dir = app.path().app_data_dir().map_err(err)?;
    std::fs::create_dir_all(&dir).map_err(err)?;
    Ok(dir.join(format!("{name}.db")))
}

/// Exécute une instruction en ignorant les lignes qu'elle renvoie (certains PRAGMA en renvoient).
fn run(conn: &Connection, sql: &str) -> rusqlite::Result<()> {
    let mut stmt = conn.prepare(sql)?;
    let mut rows = stmt.query([])?;
    while rows.next()?.is_some() {}
    Ok(())
}

/// Ouvre la base avec une clé brute de 256 bits. Une mauvaise clé échoue à la première lecture.
pub fn open_encrypted(path: &Path, key_hex: &str) -> Result<Connection, String> {
    if key_hex.len() != 64 || !key_hex.chars().all(|c| c.is_ascii_hexdigit()) {
        return Err("Clé invalide.".into());
    }
    let conn = Connection::open(path).map_err(err)?;
    run(&conn, &format!("PRAGMA key = \"x'{key_hex}'\";")).map_err(err)?;
    conn.query_row("SELECT count(*) FROM sqlite_master", [], |r| r.get::<_, i64>(0))
        .map_err(|_| "Mot de passe incorrect ou base illisible.".to_string())?;
    run(&conn, "PRAGMA foreign_keys = ON;").map_err(err)?;
    Ok(conn)
}

fn to_sql(v: &Value) -> SqlValue {
    match v {
        Value::Null => SqlValue::Null,
        Value::Bool(b) => SqlValue::Integer(i64::from(*b)),
        Value::Number(n) => match n.as_i64() {
            Some(i) => SqlValue::Integer(i),
            None => SqlValue::Real(n.as_f64().unwrap_or(0.0)),
        },
        Value::String(s) => SqlValue::Text(s.clone()),
        other => SqlValue::Text(other.to_string()),
    }
}

pub fn select(conn: &Connection, sql: &str, params: &[Value]) -> Result<Vec<Map<String, Value>>, String> {
    let mut stmt = conn.prepare(sql).map_err(err)?;
    let names: Vec<String> = stmt.column_names().into_iter().map(String::from).collect();
    let mut rows = stmt.query(params_from_iter(params.iter().map(to_sql))).map_err(err)?;
    let mut out = Vec::new();
    while let Some(row) = rows.next().map_err(err)? {
        let mut m = Map::new();
        for (i, n) in names.iter().enumerate() {
            let v = match row.get_ref(i).map_err(err)? {
                ValueRef::Null => Value::Null,
                ValueRef::Integer(x) => Value::from(x),
                ValueRef::Real(x) => Number::from_f64(x).map(Value::Number).unwrap_or(Value::Null),
                ValueRef::Text(t) => Value::String(String::from_utf8_lossy(t).into_owned()),
                ValueRef::Blob(_) => Value::Null,
            };
            m.insert(n.clone(), v);
        }
        out.push(m);
    }
    Ok(out)
}

#[tauri::command]
pub fn db_open(app: AppHandle, state: State<'_, Db>, name: String, key_hex: String) -> Result<(), String> {
    let path = path_for(&app, &name)?;
    let conn = open_encrypted(&path, &key_hex)?;
    *state.0.lock().map_err(err)? = Some(conn);
    Ok(())
}

#[tauri::command]
pub fn db_close(state: State<'_, Db>) -> Result<(), String> {
    *state.0.lock().map_err(err)? = None;
    Ok(())
}

#[tauri::command]
pub fn db_execute(state: State<'_, Db>, sql: String, params: Vec<Value>) -> Result<usize, String> {
    let guard = state.0.lock().map_err(err)?;
    let conn = guard.as_ref().ok_or("Capsule est verrouillée.")?;
    conn.execute(&sql, params_from_iter(params.iter().map(to_sql))).map_err(err)
}

#[tauri::command]
pub fn db_select(state: State<'_, Db>, sql: String, params: Vec<Value>) -> Result<Vec<Map<String, Value>>, String> {
    let guard = state.0.lock().map_err(err)?;
    let conn = guard.as_ref().ok_or("Capsule est verrouillée.")?;
    select(conn, &sql, &params)
}

#[tauri::command]
pub fn db_batch(state: State<'_, Db>, sql: String) -> Result<(), String> {
    let guard = state.0.lock().map_err(err)?;
    let conn = guard.as_ref().ok_or("Capsule est verrouillée.")?;
    conn.execute_batch(&sql).map_err(err)
}

/// RGPD : suppression du compte, la base et ses fichiers annexes sont effacés.
#[tauri::command]
pub fn db_delete(app: AppHandle, state: State<'_, Db>, name: String) -> Result<(), String> {
    *state.0.lock().map_err(err)? = None;
    let path = path_for(&app, &name)?;
    for suffix in ["", "-wal", "-shm", "-journal"] {
        let p = PathBuf::from(format!("{}{suffix}", path.display()));
        if p.exists() {
            std::fs::remove_file(&p).map_err(err)?;
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    const KEY: &str = "00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff";
    const AUTRE: &str = "ffeeddccbbaa99887766554433221100ffeeddccbbaa99887766554433221100";

    fn tmp(name: &str) -> PathBuf {
        let p = std::env::temp_dir().join(format!("capsule-test-{name}-{}.db", std::process::id()));
        let _ = std::fs::remove_file(&p);
        p
    }

    #[test]
    fn chiffre_et_refuse_une_mauvaise_cle() {
        let path = tmp("cle");
        {
            let conn = open_encrypted(&path, KEY).unwrap();
            conn.execute_batch("CREATE TABLE t (id TEXT PRIMARY KEY, n INTEGER, x REAL);").unwrap();
            conn.execute("INSERT INTO t VALUES (?, ?, ?)", params_from_iter([to_sql(&Value::from("a")), to_sql(&Value::from(3)), to_sql(&Value::from(1.5))]))
                .unwrap();
        }
        // Le fichier ne contient pas l'en-tête SQLite en clair.
        let bytes = std::fs::read(&path).unwrap();
        assert!(!bytes.starts_with(b"SQLite format 3"));
        assert!(open_encrypted(&path, AUTRE).is_err());
        let conn = open_encrypted(&path, KEY).unwrap();
        let rows = select(&conn, "SELECT * FROM t WHERE id = ?", &[Value::from("a")]).unwrap();
        assert_eq!(rows.len(), 1);
        assert_eq!(rows[0]["n"], Value::from(3));
        assert_eq!(rows[0]["x"], Value::from(1.5));
        drop(conn);
        let _ = std::fs::remove_file(&path);
    }

    #[test]
    fn refuse_une_cle_mal_formee() {
        assert!(open_encrypted(&tmp("mal"), "pas-une-cle").is_err());
    }
}
