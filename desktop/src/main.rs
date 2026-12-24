mod files;
use tauri::WebviewWindowBuilder;

#[tauri::command]
fn check_studio(message: String, app: tauri::AppHandle) {
    if std::env::args().any(|a| a == "--smoke") {
        println!("GUI {}", message.chars().take(400).collect::<String>());
        if message == "DONE" || message.starts_with("ERROR") {
            app.exit(if message == "DONE" { 0 } else { 1 });
        }
    }
}
fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![check_studio, files::save_artifact])
        .setup(|app| {
            let mut builder = WebviewWindowBuilder::from_config(app, &app.config().app.windows[0])?
                .on_navigation(|url| {
                    url.scheme() == "tauri" && url.host_str() == Some("localhost")
                });
            if std::env::args().any(|a| a == "--smoke") {
                builder = builder.initialization_script(include_str!("../smoke.js"));
            }
            builder.build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("FloraFold 启动失败")
}
