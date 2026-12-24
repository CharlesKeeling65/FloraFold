use base64::{engine::general_purpose::STANDARD, Engine};
use std::{
    io::{self, Write},
    path::{Path, PathBuf},
    sync::mpsc,
};
use tauri::{
    ipc::{InvokeBody, Request},
    WebviewWindow,
};
use tempfile::NamedTempFile;

const FORMATS: &[&str] = &[".flower.json", ".png", ".webm", ".mp4", ".html"];

fn validate(name: &str, data: &[u8]) -> Result<&'static str, String> {
    if name.starts_with('.')
        || name.len() > 245
        || name.contains(['/', '\\'])
        || name.chars().any(char::is_control)
    {
        return Err("非法文件名".into());
    }
    if data.is_empty() || data.len() > 64 * 1024 * 1024 {
        return Err("文件为空或超过 64 MiB".into());
    }
    let ext = FORMATS
        .iter()
        .copied()
        .find(|ext| name.ends_with(ext))
        .ok_or("文件格式不支持")?;
    match ext {
        ".flower.json" => {
            let doc: serde_json::Value =
                serde_json::from_slice(data).map_err(|_| "作品解析失败")?;
            if doc["format"] != "FloraFold/1" || !doc["stems"].is_array() {
                return Err("作品格式错误".into());
            }
        }
        ".png" if !data.starts_with(b"\x89PNG\r\n\x1a\n") => return Err("图片格式错误".into()),
        _ => {}
    }
    Ok(ext)
}

// A single completed file replaces the confirmed destination. Never truncate
// an existing project before the entire new payload has reached disk.
fn write_file(path: &Path, bytes: &[u8], overwrite: bool) -> io::Result<()> {
    let dir = path
        .parent()
        .ok_or_else(|| io::Error::other("Missing directory"))?;
    let mut file = NamedTempFile::new_in(dir)?;
    file.write_all(bytes)?;
    file.as_file().sync_all()?;
    if overwrite {
        file.persist(path)?;
    } else {
        file.persist_noclobber(path)?;
    }
    Ok(())
}

#[cfg(target_os = "linux")]
fn choose(window: WebviewWindow, name: &str) -> Result<Option<PathBuf>, String> {
    use gtk::prelude::*;
    let parent = window.gtk_window().map_err(|e| e.to_string())?;
    let picker = gtk::FileChooserNative::new(
        Some("保存到本机"),
        Some(&parent),
        gtk::FileChooserAction::Save,
        Some("保存"),
        Some("取消"),
    );
    picker.set_current_name(name);
    picker.set_do_overwrite_confirmation(true);
    let selected = if picker.run() == gtk::ResponseType::Accept {
        picker.filename()
    } else {
        None
    };
    picker.hide();
    Ok(selected)
}

#[tauri::command]
pub async fn save_artifact(window: WebviewWindow, request: Request<'_>) -> Result<bool, String> {
    let encoded = request
        .headers()
        .get("x-florafold-name")
        .and_then(|v| v.to_str().ok())
        .ok_or("缺少文件名")?;
    let name = String::from_utf8(STANDARD.decode(encoded).map_err(|_| "文件名无效")?)
        .map_err(|_| "文件名无效")?;
    let InvokeBody::Raw(data) = request.body() else {
        return Err("文件内容无效".into());
    };
    let ext = validate(&name, data)?;
    if std::env::args().any(|v| v == "--smoke") {
        let dir = tempfile::tempdir().map_err(|e| e.to_string())?;
        let path = dir.path().join(&name);
        write_file(&path, data, false).map_err(|e| e.to_string())?;
        if std::fs::read(&path).map_err(|e| e.to_string())? != *data {
            return Err("试写不一致".into());
        }
        println!("GUI round-trip: {ext}, {} bytes", data.len());
        return Ok(true);
    }
    let (tx, rx) = mpsc::channel();
    let parent = window.clone();
    window
        .run_on_main_thread(move || {
            let _ = tx.send(choose(parent, &name));
        })
        .map_err(|e| e.to_string())?;
    let dest = tauri::async_runtime::spawn_blocking(move || rx.recv())
        .await
        .map_err(|e| e.to_string())?
        .map_err(|e| e.to_string())??;
    let Some(path) = dest else { return Ok(false) };
    if !path
        .file_name()
        .and_then(|v| v.to_str())
        .is_some_and(|v| v.ends_with(ext))
    {
        return Err(format!("请保留 {ext} 扩展名"));
    }
    write_file(&path, data, path.exists()).map_err(|e| e.to_string())?;
    Ok(true)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn names_and_artifacts() {
        let p = br#"{"format":"FloraFold/1","stems":[]}"#;
        assert_eq!(validate("绣球.flower.json", p).unwrap(), ".flower.json");
        for n in [
            ".hidden.flower.json",
            "../x.flower.json",
            "2/2.flower.json",
            "x.txt",
            "x\0.flower.json",
        ] {
            assert!(validate(n, p).is_err())
        }
        assert!(validate("x.png", p).is_err());
        assert!(validate("x.flower.json", b"{}").is_err());
    }
    #[test]
    fn saves_are_atomic_and_obey_overwrite() {
        let d = tempfile::tempdir().unwrap();
        let path = d.path().join("绣球.flower.json");
        write_file(&path, b"previous", false).unwrap();
        assert!(write_file(&path, b"new", false).is_err());
        assert_eq!(std::fs::read(&path).unwrap(), b"previous");
        write_file(&path, b"new", true).unwrap();
        assert_eq!(std::fs::read(&path).unwrap(), b"new");
    }
}
