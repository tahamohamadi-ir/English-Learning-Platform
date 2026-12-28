#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::io::{Read, Write};
use std::net::{SocketAddr, TcpStream};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::Mutex;
use std::time::{Duration, Instant};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{Manager, RunEvent, Url};

#[cfg(windows)]
use std::os::windows::process::CommandExt;

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

const CANDIDATE_PORTS: [u16; 5] = [8390, 18390, 24190, 32890, 43190];
const OLLAMA_PORT: u16 = 18337;

struct ManagedProcesses {
    children: Mutex<Vec<Child>>,
}

impl ManagedProcesses {
    fn shutdown(&self) {
        if let Ok(mut list) = self.children.lock() {
            for mut child in list.drain(..) {
                let _ = child.kill();
                let _ = child.wait();
            }
        }
    }
}

fn is_academy_dir(dir: &Path) -> bool {
    let has_server =
        dir.join("backend").join("server.py").is_file() || dir.join("server.py").is_file();
    has_server && dir.join(".venv").join("Scripts").join("python.exe").is_file()
}

fn find_academy_root(start: &Path) -> Option<PathBuf> {
    let mut cur = Some(start);
    while let Some(dir) = cur {
        if is_academy_dir(dir) {
            return Some(dir.to_path_buf());
        }
        let nested = dir.join("Academy");
        if is_academy_dir(&nested) {
            return Some(nested);
        }
        cur = dir.parent();
    }
    None
}

fn is_port_open(port: u16) -> bool {
    let addr = SocketAddr::from(([127, 0, 0, 1], port));
    TcpStream::connect_timeout(&addr, Duration::from_millis(250)).is_ok()
}

fn http_ready_ok(response: &str) -> bool {
    let status_ok = response
        .lines()
        .next()
        .map(|line| line.contains(" 200 "))
        .unwrap_or(false);
    status_ok && response.contains("summit-academy-v1")
}

fn is_summit_ready(port: u16) -> bool {
    let addr = SocketAddr::from(([127, 0, 0, 1], port));
    let Ok(mut stream) = TcpStream::connect_timeout(&addr, Duration::from_millis(350)) else {
        return false;
    };
    let _ = stream.set_read_timeout(Some(Duration::from_millis(600)));
    let _ = stream.set_write_timeout(Some(Duration::from_millis(600)));
    let req = format!(
        "GET /api/summit-ready HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nConnection: close\r\n\r\n"
    );
    if stream.write_all(req.as_bytes()).is_err() {
        return false;
    }
    let mut buf = Vec::new();
    match stream.take(4096).read_to_end(&mut buf) {
        Ok(n) if n > 0 => http_ready_ok(&String::from_utf8_lossy(&buf)),
        _ => false,
    }
}

fn choose_port() -> (u16, bool) {
    for port in CANDIDATE_PORTS {
        if is_summit_ready(port) {
            return (port, true);
        }
    }
    for port in CANDIDATE_PORTS {
        if !is_port_open(port) {
            return (port, false);
        }
    }
    (CANDIDATE_PORTS[0], false)
}

fn configure_hidden(cmd: &mut Command) -> &mut Command {
    #[cfg(windows)]
    cmd.creation_flags(CREATE_NO_WINDOW);
    cmd.stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
}

fn maybe_spawn_ollama() -> Option<Child> {
    if is_port_open(OLLAMA_PORT) {
        return None;
    }
    let mut cmd = Command::new("ollama");
    cmd.arg("serve")
        .env("OLLAMA_HOST", format!("127.0.0.1:{OLLAMA_PORT}"))
        .env("OLLAMA_NO_CLOUD", "1");
    if let Ok(profile) = std::env::var("USERPROFILE") {
        cmd.env("OLLAMA_MODELS", Path::new(&profile).join(".ollama").join("models"));
    }
    configure_hidden(&mut cmd).spawn().ok()
}

fn spawn_server(root: &Path, port: u16) -> Option<Child> {
    let python = root.join(".venv").join("Scripts").join("python.exe");
    let server_script = if root.join("backend").join("server.py").is_file() {
        "backend/server.py"
    } else {
        "server.py"
    };
    let mut cmd = Command::new(python);
    cmd.arg(server_script)
        .current_dir(root)
        .env("SUMMIT_PORT", port.to_string());
    #[cfg(windows)]
    cmd.creation_flags(CREATE_NO_WINDOW);
    cmd.stdin(Stdio::null());
    let log_dir = root.join("private");
    let _ = std::fs::create_dir_all(&log_dir);
    let log_path = log_dir.join("desktop-server.log");
    match std::fs::OpenOptions::new()
        .create(true)
        .write(true)
        .truncate(true)
        .open(&log_path)
    {
        Ok(out_file) => {
            if let Ok(err_file) = out_file.try_clone() {
                cmd.stdout(Stdio::from(out_file)).stderr(Stdio::from(err_file));
            } else {
                cmd.stdout(Stdio::null()).stderr(Stdio::null());
            }
        }
        Err(_) => {
            cmd.stdout(Stdio::null()).stderr(Stdio::null());
        }
    }
    cmd.spawn().ok()
}

fn splash_error_script(message: &str) -> String {
    let escaped = serde_json::to_string(message).unwrap_or_else(|_| "\"Startup failed\"".into());
    format!(
        "var s=document.getElementById('status');if(s)s.textContent={escaped};var b=document.getElementById('bar');if(b)b.style.display='none';"
    )
}

fn main() {
    let app = tauri::Builder::default()
        .manage(ManagedProcesses {
            children: Mutex::new(Vec::new()),
        })
        .setup(|app| {
            if let (Ok(open_item), Ok(reload_item), Ok(quit_item)) = (
                MenuItem::with_id(app, "open", "Open Summit", true, None::<&str>),
                MenuItem::with_id(app, "reload", "Reload App", true, None::<&str>),
                MenuItem::with_id(app, "quit", "Quit Summit", true, None::<&str>),
            ) {
                if let Ok(menu) = Menu::with_items(app, &[&open_item, &reload_item, &quit_item]) {
                    let mut tray = TrayIconBuilder::new()
                        .tooltip("Summit · IELTS Academic")
                        .menu(&menu)
                        .show_menu_on_left_click(false)
                        .on_menu_event(|app_handle, event| match event.id.as_ref() {
                            "open" => {
                                if let Some(w) = app_handle.get_webview_window("main") {
                                    let _ = w.unminimize();
                                    let _ = w.show();
                                    let _ = w.set_focus();
                                }
                            }
                            "reload" => {
                                if let Some(w) = app_handle.get_webview_window("main") {
                                    let _ = w.eval("location.reload()");
                                }
                            }
                            "quit" => {
                                app_handle.state::<ManagedProcesses>().shutdown();
                                app_handle.exit(0);
                            }
                            _ => {}
                        })
                        .on_tray_icon_event(|tray_icon, event| {
                            if let TrayIconEvent::Click {
                                button: MouseButton::Left,
                                button_state: MouseButtonState::Up,
                                ..
                            } = event
                            {
                                if let Some(w) = tray_icon.app_handle().get_webview_window("main") {
                                    let _ = w.unminimize();
                                    let _ = w.show();
                                    let _ = w.set_focus();
                                }
                            }
                        });
                    if let Some(icon) = app.default_window_icon() {
                        tray = tray.icon(icon.clone());
                    }
                    let _ = tray.build(app);
                }
            }
            let handle = app.handle().clone();
            std::thread::spawn(move || {
                let exe_dir = std::env::current_exe()
                    .ok()
                    .and_then(|p| p.parent().map(Path::to_path_buf));
                let cwd = std::env::current_dir().ok();
                let root = exe_dir
                    .as_deref()
                    .and_then(find_academy_root)
                    .or_else(|| cwd.as_deref().and_then(find_academy_root));

                let (port, already_running) = choose_port();
                let Some(root) = root else {
                    if let Some(window) = handle.get_webview_window("main") {
                        let _ = window.eval(&splash_error_script(
                            "Could not find server.py and .venv. Place Summit Desktop.exe inside the Academy folder. · پوشهٔ Academy پیدا نشد.",
                        ));
                    }
                    return;
                };

                let mut spawn_failed = false;
                {
                    let state = handle.state::<ManagedProcesses>();
                    if let Some(ollama) = maybe_spawn_ollama() {
                        if let Ok(mut list) = state.children.lock() {
                            list.push(ollama);
                        }
                    }
                    if !already_running {
                        if let Some(server) = spawn_server(&root, port) {
                            if let Ok(mut list) = state.children.lock() {
                                list.push(server);
                            }
                        } else {
                            spawn_failed = true;
                        }
                    }
                }

                if spawn_failed {
                    if let Some(window) = handle.get_webview_window("main") {
                        let _ = window.eval(&splash_error_script(
                            "Could not launch server.py using .venv Python. Try Start Summit.cmd to inspect errors. · اجرای سرور محلی ناموفق بود.",
                        ));
                    }
                    return;
                }

                if !already_running {
                    let deadline = Instant::now() + Duration::from_secs(25);
                    while Instant::now() < deadline {
                        if is_summit_ready(port) {
                            break;
                        }
                        std::thread::sleep(Duration::from_millis(250));
                    }
                }

                if let Some(window) = handle.get_webview_window("main") {
                    if is_summit_ready(port) {
                        if let Ok(url) = Url::parse(&format!("http://127.0.0.1:{port}")) {
                            let _ = window.navigate(url);
                        }
                    } else {
                        let _ = window.eval(&splash_error_script(
                            "Summit server did not respond in time. Try Start Summit.cmd to inspect errors. · سرور محلی آماده نشد.",
                        ));
                    }
                }
            });
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("Failed to build Summit IELTS Academy");

    app.run(|app_handle, event| {
        if matches!(event, RunEvent::Exit) {
            app_handle.state::<ManagedProcesses>().shutdown();
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_http_ready_status_line() {
        assert!(http_ready_ok(
            "HTTP/1.1 200 OK\r\nContent-Length: 17\r\n\r\nsummit-academy-v1"
        ));
        assert!(!http_ready_ok("HTTP/1.1 200 OK\r\n\r\n<html></html>"));
        assert!(!http_ready_ok("HTTP/1.1 503 Service Unavailable\r\n\r\n"));
        assert!(!http_ready_ok(""));
    }

    #[test]
    fn finds_academy_root_from_project_and_subdir() {
        let base = std::env::temp_dir().join(format!("summit_test_{}", std::process::id()));
        let venv = base.join(".venv").join("Scripts");
        let backend = base.join("backend");
        std::fs::create_dir_all(&venv).unwrap();
        std::fs::create_dir_all(&backend).unwrap();
        std::fs::write(backend.join("server.py"), "").unwrap();
        std::fs::write(venv.join("python.exe"), "").unwrap();
        let nested = base.join("src-tauri").join("target").join("release");
        std::fs::create_dir_all(&nested).unwrap();

        assert_eq!(find_academy_root(&base), Some(base.clone()));
        assert_eq!(find_academy_root(&nested), Some(base.clone()));

        let _ = std::fs::remove_dir_all(&base);
    }

    #[test]
    fn candidate_ports_include_default_summit_ports() {
        assert_eq!(CANDIDATE_PORTS[0], 8390);
        assert!(CANDIDATE_PORTS.contains(&18390));
    }

    #[test]
    fn formats_splash_error_script_safely() {
        let script = splash_error_script("Server \"failed\" · خطا");
        assert!(script.contains("getElementById('status')"));
        assert!(script.contains("Server \\\"failed\\\""));
        assert!(script.contains("display='none'"));
    }

    #[test]
    fn probes_ready_endpoint_with_port_host_and_split_body() {
        use std::net::TcpListener;

        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let port = listener.local_addr().unwrap().port();
        let expected_host = format!("Host: 127.0.0.1:{port}\r\n");

        let handle = std::thread::spawn(move || {
            let (mut stream, _) = listener.accept().unwrap();
            let _ = stream.set_read_timeout(Some(Duration::from_millis(500)));
            let mut req = [0u8; 512];
            let n = stream.read(&mut req).unwrap();
            let req_str = String::from_utf8_lossy(&req[..n]);
            if !req_str.contains(&expected_host) {
                let _ = stream.write_all(b"HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
                return;
            }
            stream
                .write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 17\r\nConnection: close\r\n\r\n")
                .unwrap();
            stream.flush().unwrap();
            std::thread::sleep(Duration::from_millis(15));
            stream.write_all(b"summit-academy-v1").unwrap();
            stream.flush().unwrap();
        });

        assert!(is_summit_ready(port));
        handle.join().unwrap();
    }
}
