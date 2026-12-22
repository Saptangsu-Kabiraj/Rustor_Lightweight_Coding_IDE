use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::env;
use std::ffi::OsStr;
use std::fs;
use std::io::{Read, Write};
use std::net::TcpListener;
use std::path::{Path, PathBuf};
use std::process::{ChildStdin, Command, Stdio};
use std::sync::{Mutex, OnceLock};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::Emitter;
use tauri_plugin_opener::OpenerExt;

#[cfg(windows)]
use std::os::windows::process::CommandExt;

static ACTIVE_STDIN: OnceLock<Mutex<Option<ChildStdin>>> = OnceLock::new();
static ACTIVE_PID: OnceLock<Mutex<Option<u32>>> = OnceLock::new();
static COMPILER_CACHE: OnceLock<Mutex<HashMap<String, PathBuf>>> = OnceLock::new();

fn stdin_slot() -> &'static Mutex<Option<ChildStdin>> {
    ACTIVE_STDIN.get_or_init(|| Mutex::new(None))
}

fn pid_slot() -> &'static Mutex<Option<u32>> {
    ACTIVE_PID.get_or_init(|| Mutex::new(None))
}

fn compiler_cache() -> &'static Mutex<HashMap<String, PathBuf>> {
    COMPILER_CACHE.get_or_init(|| Mutex::new(HashMap::new()))
}

fn hidden_command<S: AsRef<OsStr>>(program: S) -> Command {
    let mut cmd = Command::new(program);
    #[cfg(windows)]
    {
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        cmd.creation_flags(CREATE_NO_WINDOW);
    }
    cmd
}

fn shell_command(cmd_str: &str) -> Command {
    #[cfg(windows)]
    {
        let mut c = hidden_command("cmd");
        c.args(["/C", cmd_str]);
        c
    }
    #[cfg(not(windows))]
    {
        let mut c = hidden_command("sh");
        c.args(["-c", cmd_str]);
        c
    }
}

fn kill_pid(pid: u32) {
    #[cfg(windows)]
    {
        let _ = hidden_command("taskkill")
            .args(["/PID", &pid.to_string(), "/T", "/F"])
            .output();
    }
    #[cfg(not(windows))]
    {
        let _ = hidden_command("kill")
            .args(["-9", &pid.to_string()])
            .output();
    }
}

// ---------- Strong Compiler Auto-Detection ----------

fn exe_name(tool: &str) -> String {
    #[cfg(target_os = "windows")]
    {
        if tool.ends_with(".exe") || tool.ends_with(".cmd") || tool.ends_with(".bat") {
            tool.to_string()
        } else {
            format!("{}.exe", tool)
        }
    }
    #[cfg(not(target_os = "windows"))]
    {
        tool.to_string()
    }
}

fn find_custom_compiler_override(tool: &str) -> Option<PathBuf> {
    let settings_path = config_dir().join("settings.json");
    let content = fs::read_to_string(settings_path).ok()?;
    let json: serde_json::Value = serde_json::from_str(&content).ok()?;
    let custom = json.get("compilers")?.get(tool)?.as_str()?;
    let p = PathBuf::from(custom);
    if p.is_file() { Some(p) } else { None }
}

fn find_in_path(tool: &str) -> Option<PathBuf> {
    let bin = exe_name(tool);
    let path_var = env::var_os("PATH")?;
    for dir in env::split_paths(&path_var) {
        let candidate = dir.join(&bin);
        if candidate.is_file() {
            return Some(candidate);
        }
    }
    None
}

fn find_in_known_locations(tool: &str) -> Option<PathBuf> {
    let bin = exe_name(tool);
    let mut dirs: Vec<PathBuf> = Vec::new();

    #[cfg(target_os = "windows")]
    {
        let user_profile = env::var("USERPROFILE").unwrap_or_default();
        let local_app_data = env::var("LOCALAPPDATA").unwrap_or_default();

        dirs.extend([
            PathBuf::from(r"C:\msys64\ucrt64\bin"),
            PathBuf::from(r"C:\msys64\mingw64\bin"),
            PathBuf::from(r"C:\msys64\clang64\bin"),
            PathBuf::from(r"C:\MinGW\bin"),
            PathBuf::from(r"C:\mingw64\bin"),
            PathBuf::from(r"C:\TDM-GCC-64\bin"),
            PathBuf::from(r"C:\Program Files\LLVM\bin"),
            PathBuf::from(r"C:\Program Files\nodejs"),
            PathBuf::from(r"C:\Program Files\Go\bin"),
            PathBuf::from(r"C:\ProgramData\chocolatey\bin"),
            // Common D: drive installs
            PathBuf::from(r"D:\msys64\ucrt64\bin"),
            PathBuf::from(r"D:\msys64\mingw64\bin"),
            PathBuf::from(r"D:\MinGW\bin"),
            PathBuf::from(r"D:\mingw64\bin"),
        ]);

        if !user_profile.is_empty() {
            dirs.push(Path::new(&user_profile).join(r".cargo\bin"));
            dirs.push(Path::new(&user_profile).join(r"scoop\shims"));
            dirs.push(Path::new(&user_profile).join(r"go\bin"));
        }

        if !local_app_data.is_empty() {
            let py_root = Path::new(&local_app_data).join(r"Programs\Python");
            if let Ok(entries) = fs::read_dir(py_root) {
                for entry in entries.flatten() {
                    dirs.push(entry.path());
                    dirs.push(entry.path().join("Scripts"));
                }
            }
        }
    }

    #[cfg(target_os = "macos")]
    {
        let home = env::var("HOME").unwrap_or_default();
        dirs.extend([
            PathBuf::from("/opt/homebrew/bin"),
            PathBuf::from("/usr/local/bin"),
            PathBuf::from("/usr/bin"),
        ]);
        if !home.is_empty() {
            dirs.push(Path::new(&home).join(".cargo/bin"));
            dirs.push(Path::new(&home).join(".local/bin"));
        }
    }

    #[cfg(target_os = "linux")]
    {
        let home = env::var("HOME").unwrap_or_default();
        dirs.extend([
            PathBuf::from("/usr/local/bin"),
            PathBuf::from("/usr/bin"),
            PathBuf::from("/snap/bin"),
        ]);
        if !home.is_empty() {
            dirs.push(Path::new(&home).join(".cargo/bin"));
            dirs.push(Path::new(&home).join(".local/bin"));
        }
    }

    for dir in dirs {
        let candidate = dir.join(&bin);
        if candidate.is_file() {
            return Some(candidate);
        }
    }

    None
}

fn resolve_tool(tool: &str) -> Option<PathBuf> {
    if let Some(custom) = find_custom_compiler_override(tool) {
        return Some(custom);
    }

    if let Ok(cache) = compiler_cache().lock() {
        if let Some(cached) = cache.get(tool) {
            if cached.exists() {
                return Some(cached.clone());
            }
        }
    }

    let found = find_in_path(tool).or_else(|| find_in_known_locations(tool));
    if let Some(ref path) = found {
        if let Ok(mut cache) = compiler_cache().lock() {
            cache.insert(tool.to_string(), path.clone());
        }
    }
    found
}

fn resolve_any_tool(tools: &[&str]) -> Option<PathBuf> {
    for tool in tools {
        if let Some(path) = resolve_tool(tool) {
            return Some(path);
        }
    }
    None
}

fn prepend_bin_to_path(cmd: &mut Command, bin_dir: &Path) {
    let current_path = env::var_os("PATH").unwrap_or_default();
    let mut paths = vec![bin_dir.to_path_buf()];
    paths.extend(env::split_paths(&current_path));
    if let Ok(new_path) = env::join_paths(paths) {
        cmd.env("PATH", new_path);
    }
}

fn resolved_hidden_command(
    tools: &[&str],
    friendly_name: &str,
    install_hint: &str,
) -> Result<(Command, Option<PathBuf>), String> {
    let tool_path = resolve_any_tool(tools).ok_or_else(|| {
        format!(
            "{} not found on your system.\nHint: {} (or set a custom path under \"compilers\" in settings.json)",
            friendly_name, install_hint
        )
    })?;

    let mut cmd = hidden_command(&tool_path);
    let bin_dir = tool_path.parent().map(|p| p.to_path_buf());
    if let Some(ref dir) = bin_dir {
        prepend_bin_to_path(&mut cmd, dir);
    }
    Ok((cmd, bin_dir))
}

fn open_file_in_browser(file_path: &Path) -> Result<(), String> {
    let path_str = file_path.to_string_lossy().to_string();
    #[cfg(target_os = "windows")]
    let res = hidden_command("cmd")
        .args(["/C", "start", "", &path_str])
        .spawn();

    #[cfg(target_os = "macos")]
    let res = hidden_command("open").arg(&path_str).spawn();

    #[cfg(target_os = "linux")]
    let res = hidden_command("xdg-open").arg(&path_str).spawn();

    res.map(|_| ())
        .map_err(|e| format!("Failed to open browser: {}", e))
}

// ---------- Data Structs & Helpers ----------

#[derive(Serialize)]
struct FileEntry {
    name: String,
    path: String,
    is_dir: bool,
}

#[derive(Serialize)]
struct RunResult {
    stdout: String,
    stderr: String,
    code: i32,
}

#[derive(Serialize, Deserialize, Clone)]
struct DeletedEntry {
    id: String,
    name: String,
    original_path: String,
    trashed_path: String,
    is_dir: bool,
    deleted_at: u64,
}

fn config_dir() -> PathBuf {
    let home = std::env::var("USERPROFILE")
        .or_else(|_| std::env::var("HOME"))
        .unwrap_or_else(|_| ".".to_string());
    let dir = PathBuf::from(home).join(".rustor");
    let _ = fs::create_dir_all(&dir);
    dir
}

fn deleted_files_dir() -> PathBuf {
    let dir = config_dir().join("deleted_files");
    let _ = fs::create_dir_all(&dir);
    dir
}

fn deleted_index_path() -> PathBuf {
    config_dir().join("deleted_index.json")
}

fn read_deleted_index() -> Vec<DeletedEntry> {
    let path = deleted_index_path();
    fs::read_to_string(&path)
        .ok()
        .and_then(|s| serde_json::from_str::<Vec<DeletedEntry>>(&s).ok())
        .unwrap_or_default()
}

fn write_deleted_index(entries: &[DeletedEntry]) -> Result<(), String> {
    let path = deleted_index_path();
    let json = serde_json::to_string_pretty(entries).map_err(|e| e.to_string())?;
    fs::write(&path, json).map_err(|e| e.to_string())
}

fn copy_dir_all(src: &Path, dst: &Path) -> std::io::Result<()> {
    fs::create_dir_all(dst)?;
    for entry in fs::read_dir(src)? {
        let entry = entry?;
        let ty = entry.file_type()?;
        if ty.is_dir() {
            copy_dir_all(&entry.path(), &dst.join(entry.file_name()))?;
        } else {
            fs::copy(entry.path(), dst.join(entry.file_name()))?;
        }
    }
    Ok(())
}

fn move_path(src: &Path, dst: &Path) -> Result<(), String> {
    if fs::rename(src, dst).is_ok() {
        return Ok(());
    }
    if src.is_dir() {
        copy_dir_all(src, dst).map_err(|e| e.to_string())?;
        fs::remove_dir_all(src).map_err(|e| e.to_string())?;
    } else {
        fs::copy(src, dst).map_err(|e| e.to_string())?;
        fs::remove_file(src).map_err(|e| e.to_string())?;
    }
    Ok(())
}

// ---------- Process Control Commands ----------

#[tauri::command]
fn stop_process(app: tauri::AppHandle) -> Result<bool, String> {
    if let Ok(mut guard) = stdin_slot().lock() {
        *guard = None;
    }
    let pid = {
        let mut guard = pid_slot().lock().map_err(|e| e.to_string())?;
        guard.take()
    };
    if let Some(pid) = pid {
        kill_pid(pid);
        let _ = app.emit("term-output", "\n[Stopped by user]\n".to_string());
        Ok(true)
    } else {
        Ok(false)
    }
}

#[tauri::command]
fn send_stdin(input: String) -> Result<(), String> {
    let mut guard = stdin_slot().lock().map_err(|e| e.to_string())?;
    if let Some(ref mut stdin) = *guard {
        writeln!(stdin, "{}", input).map_err(|e| e.to_string())?;
        stdin.flush().map_err(|e| e.to_string())?;
        Ok(())
    } else {
        Err("No active process waiting for input".to_string())
    }
}

#[tauri::command]
async fn run_file(app: tauri::AppHandle, path: String) -> Result<(), String> {
    if let Ok(mut guard) = stdin_slot().lock() {
        *guard = None;
    }
    if let Ok(mut guard) = pid_slot().lock() {
        if let Some(old_pid) = guard.take() {
            kill_pid(old_pid);
        }
    }

    std::thread::spawn(move || {
        let p = Path::new(&path);
        let parent = p.parent().unwrap_or_else(|| Path::new("."));
        let ext = p
            .extension()
            .and_then(|e| e.to_str())
            .unwrap_or("")
            .to_lowercase();

        // Direct Browser Preview for HTML / CSS
        match ext.as_str() {
            "html" | "htm" => {
                match open_file_in_browser(p) {
                    Ok(_) => {
                        let _ = app.emit(
                            "term-output",
                            format!("[Preview] Opened {} in your default browser.\n", path),
                        );
                        let _ = app.emit("term-exit", 0);
                    }
                    Err(e) => {
                        let _ = app.emit("term-output", format!("[Error] {}\n", e));
                        let _ = app.emit("term-exit", -1);
                    }
                }
                return;
            }
            "css" => {
                let index_html = parent.join("index.html");
                if index_html.is_file() {
                    match open_file_in_browser(&index_html) {
                        Ok(_) => {
                            let _ = app.emit(
                                "term-output",
                                format!(
                                    "[Preview] Opened {} in your default browser.\n",
                                    index_html.display()
                                ),
                            );
                            let _ = app.emit("term-exit", 0);
                        }
                        Err(e) => {
                            let _ = app.emit("term-output", format!("[Error] {}\n", e));
                            let _ = app.emit("term-exit", -1);
                        }
                    }
                } else {
                    let _ = app.emit(
                        "term-output",
                        "[Info] CSS files cannot run standalone. Create an index.html in the same folder to preview it in the browser.\n"
                            .to_string(),
                    );
                    let _ = app.emit("term-exit", 0);
                }
                return;
            }
            _ => {}
        }

        let temp_dir = std::env::temp_dir().join("rustor_build");
        let _ = fs::create_dir_all(&temp_dir);
        let out_exe = temp_dir.join(if cfg!(windows) {
            "rustor_out.exe"
        } else {
            "rustor_out"
        });
        let out_exe_str = out_exe.to_string_lossy().to_string();
        let out_jar = temp_dir.join("rustor_out.jar");
        let out_jar_str = out_jar.to_string_lossy().to_string();

        let cmd_result: Result<Command, String> = match ext.as_str() {
            "py" => {
                let py_candidates = if cfg!(windows) {
                    &["python", "python3", "py"][..]
                } else {
                    &["python3", "python"][..]
                };
                resolved_hidden_command(
                    py_candidates,
                    "Python",
                    "Install Python from python.org or via winget install Python.Python.3",
                )
                .map(|(mut c, _)| {
                    c.args(["-u", &path]);
                    c
                })
            }
            "js" | "mjs" | "cjs" => {
                resolved_hidden_command(&["node"], "Node.js", "Install Node.js from nodejs.org")
                    .map(|(mut c, _)| {
                        c.arg(&path);
                        c
                    })
            }
            "ts" | "tsx" => Ok(shell_command(&format!("npx ts-node \"{}\"", path))),
            "php" => resolved_hidden_command(&["php"], "PHP", "Install PHP and add it to PATH")
                .map(|(mut c, _)| {
                    c.arg(&path);
                    c
                }),
            "rb" => resolved_hidden_command(&["ruby"], "Ruby", "Install Ruby from ruby-lang.org")
                .map(|(mut c, _)| {
                    c.arg(&path);
                    c
                }),
            "dart" => resolved_hidden_command(&["dart"], "Dart", "Install the Dart SDK").map(
                |(mut c, _)| {
                    c.args(["run", &path]);
                    c
                },
            ),
            "rs" => {
                if parent.join("Cargo.toml").exists()
                    || parent
                        .parent()
                        .map(|d| d.join("Cargo.toml").exists())
                        .unwrap_or(false)
                {
                    resolved_hidden_command(&["cargo"], "Cargo", "Install Rust from rustup.rs").map(
                        |(mut c, _)| {
                            c.arg("run");
                            c
                        },
                    )
                } else {
                    match resolved_hidden_command(
                        &["rustc"],
                        "Rust compiler (rustc)",
                        "Install Rust from rustup.rs",
                    ) {
                        Err(err) => Err(err),
                        Ok((mut comp_cmd, bin_dir)) => {
                            match comp_cmd
                                .args([&path, "-o", &out_exe_str])
                                .current_dir(&temp_dir)
                                .output()
                            {
                                Ok(comp) if !comp.status.success() => {
                                    let _ = app.emit(
                                        "term-output",
                                        String::from_utf8_lossy(&comp.stderr).to_string(),
                                    );
                                    let _ = app.emit("term-exit", comp.status.code().unwrap_or(-1));
                                    return;
                                }
                                Err(e) => {
                                    let _ = app.emit("term-output", format!("[Error] {}\n", e));
                                    let _ = app.emit("term-exit", -1);
                                    return;
                                }
                                _ => {
                                    let mut run_cmd = hidden_command(&out_exe);
                                    if let Some(dir) = bin_dir {
                                        prepend_bin_to_path(&mut run_cmd, &dir);
                                    }
                                    Ok(run_cmd)
                                }
                            }
                        }
                    }
                }
            }
            "cpp" | "cc" | "cxx" | "c" | "f90" | "f95" => {
                let (tools, name, hint): (&[&str], &str, &str) = match ext.as_str() {
                    "c" => (
                        &["gcc", "clang"],
                        "C compiler (gcc/clang)",
                        "Install MSYS2 (winget install MSYS2.MSYS2) or MinGW-w64",
                    ),
                    "f90" | "f95" => (
                        &["gfortran"],
                        "Fortran compiler (gfortran)",
                        "Install gfortran via MSYS2 or Homebrew",
                    ),
                    _ => (
                        &["g++", "clang++"],
                        "C++ compiler (g++/clang++)",
                        "Install MSYS2 (winget install MSYS2.MSYS2) or MinGW-w64",
                    ),
                };

                match resolved_hidden_command(tools, name, hint) {
                    Err(err) => Err(err),
                    Ok((mut comp_cmd, bin_dir)) => {
                        match comp_cmd
                            .args([&path, "-o", &out_exe_str])
                            .current_dir(&temp_dir)
                            .output()
                        {
                            Ok(comp) if !comp.status.success() => {
                                let _ = app.emit(
                                    "term-output",
                                    String::from_utf8_lossy(&comp.stderr).to_string(),
                                );
                                let _ = app.emit("term-exit", comp.status.code().unwrap_or(-1));
                                return;
                            }
                            Err(e) => {
                                let _ = app.emit("term-output", format!("[Error] {}\n", e));
                                let _ = app.emit("term-exit", -1);
                                return;
                            }
                            _ => {
                                let mut run_cmd = hidden_command(&out_exe);
                                if let Some(dir) = bin_dir {
                                    prepend_bin_to_path(&mut run_cmd, &dir);
                                }
                                Ok(run_cmd)
                            }
                        }
                    }
                }
            }
            "go" => resolved_hidden_command(&["go"], "Go", "Install Go from go.dev").map(
                |(mut c, _)| {
                    c.args(["run", &path]);
                    c
                },
            ),
            "zig" => resolved_hidden_command(&["zig"], "Zig", "Install Zig from ziglang.org").map(
                |(mut c, _)| {
                    c.args(["run", &path]);
                    c
                },
            ),
            "nim" => resolved_hidden_command(&["nim"], "Nim", "Install Nim from nim-lang.org").map(
                |(mut c, _)| {
                    c.args(["c", "-r", "--verbosity:0", &path]);
                    c
                },
            ),
            "v" => {
                resolved_hidden_command(&["v"], "V", "Install V from vlang.io").map(|(mut c, _)| {
                    c.args(["run", &path]);
                    c
                })
            }
            "d" => resolved_hidden_command(&["rdmd"], "D (rdmd)", "Install DMD from dlang.org")
                .map(|(mut c, _)| {
                    c.arg(&path);
                    c
                }),
            "cr" => resolved_hidden_command(
                &["crystal"],
                "Crystal",
                "Install Crystal from crystal-lang.org",
            )
            .map(|(mut c, _)| {
                c.args(["run", &path]);
                c
            }),
            "java" => resolved_hidden_command(&["java"], "Java", "Install a JDK (e.g. Adoptium)")
                .map(|(mut c, _)| {
                    c.arg(&path);
                    c
                }),
            "kt" => {
                match shell_command(&format!(
                    "kotlinc \"{}\" -include-runtime -d \"{}\"",
                    path, out_jar_str
                ))
                .current_dir(&temp_dir)
                .output()
                {
                    Ok(comp) if !comp.status.success() => {
                        let _ = app.emit(
                            "term-output",
                            String::from_utf8_lossy(&comp.stderr).to_string(),
                        );
                        let _ = app.emit("term-exit", comp.status.code().unwrap_or(-1));
                        return;
                    }
                    Err(e) => {
                        let _ = app.emit("term-output", format!("[Error] {}\n", e));
                        let _ = app.emit("term-exit", -1);
                        return;
                    }
                    _ => resolved_hidden_command(&["java"], "Java", "Install a JDK").map(
                        |(mut c, _)| {
                            c.args(["-jar", &out_jar_str]);
                            c
                        },
                    ),
                }
            }
            "scala" => {
                resolved_hidden_command(&["scala"], "Scala", "Install Scala").map(|(mut c, _)| {
                    c.arg(&path);
                    c
                })
            }
            "groovy" => resolved_hidden_command(&["groovy"], "Groovy", "Install Apache Groovy")
                .map(|(mut c, _)| {
                    c.arg(&path);
                    c
                }),
            "clj" => resolved_hidden_command(&["clojure"], "Clojure", "Install Clojure CLI").map(
                |(mut c, _)| {
                    c.arg(&path);
                    c
                },
            ),
            "cs" => Ok(shell_command(&format!("dotnet script \"{}\"", path))),
            "fsx" => resolved_hidden_command(&["dotnet"], ".NET SDK", "Install .NET SDK").map(
                |(mut c, _)| {
                    c.args(["fsi", &path]);
                    c
                },
            ),
            "swift" => resolved_hidden_command(&["swift"], "Swift", "Install Swift toolchain").map(
                |(mut c, _)| {
                    c.arg(&path);
                    c
                },
            ),
            "lua" => resolved_hidden_command(&["lua"], "Lua", "Install Lua").map(|(mut c, _)| {
                c.arg(&path);
                c
            }),
            "pl" => resolved_hidden_command(&["perl"], "Perl", "Install Perl").map(|(mut c, _)| {
                c.arg(&path);
                c
            }),
            "r" => resolved_hidden_command(&["Rscript"], "R", "Install R from r-project.org").map(
                |(mut c, _)| {
                    c.arg(&path);
                    c
                },
            ),
            "jl" => {
                resolved_hidden_command(&["julia"], "Julia", "Install Julia from julialang.org")
                    .map(|(mut c, _)| {
                        c.arg(&path);
                        c
                    })
            }
            "ex" | "exs" => resolved_hidden_command(&["elixir"], "Elixir", "Install Elixir").map(
                |(mut c, _)| {
                    c.arg(&path);
                    c
                },
            ),
            "hs" => resolved_hidden_command(&["runghc"], "Haskell (GHC)", "Install GHC via ghcup")
                .map(|(mut c, _)| {
                    c.arg(&path);
                    c
                }),
            "ml" => {
                resolved_hidden_command(&["ocaml"], "OCaml", "Install OCaml").map(|(mut c, _)| {
                    c.arg(&path);
                    c
                })
            }
            "rkt" => resolved_hidden_command(&["racket"], "Racket", "Install Racket").map(
                |(mut c, _)| {
                    c.arg(&path);
                    c
                },
            ),
            "ps1" => {
                let mut c = hidden_command("powershell");
                c.args(["-ExecutionPolicy", "Bypass", "-File", &path]);
                Ok(c)
            }
            "bat" | "cmd" => {
                let mut c = hidden_command("cmd");
                c.args(["/C", &path]);
                Ok(c)
            }
            "sh" => {
                let mut c = hidden_command("bash");
                c.arg(&path);
                Ok(c)
            }
            _ => Err(format!("Unsupported file type: .{}", ext)),
        };

        let mut cmd = match cmd_result {
            Ok(c) => c,
            Err(msg) => {
                let _ = app.emit("term-output", format!("[Error] {}\n", msg));
                let _ = app.emit("term-exit", -1);
                return;
            }
        };

        let child = cmd
            .current_dir(parent)
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .spawn();

        let mut child = match child {
            Ok(c) => c,
            Err(e) => {
                let _ = app.emit("term-output", format!("[Error] {}\n", e));
                let _ = app.emit("term-exit", -1);
                return;
            }
        };

        let pid = child.id();
        if let Ok(mut guard) = pid_slot().lock() {
            *guard = Some(pid);
        }

        if let Some(stdin) = child.stdin.take() {
            if let Ok(mut guard) = stdin_slot().lock() {
                *guard = Some(stdin);
            }
        }

        let app_out = app.clone();
        let out_handle = child.stdout.take().map(|mut stdout| {
            std::thread::spawn(move || {
                let mut buf = [0u8; 1024];
                while let Ok(n) = stdout.read(&mut buf) {
                    if n == 0 {
                        break;
                    }
                    let chunk = String::from_utf8_lossy(&buf[..n]).to_string();
                    let _ = app_out.emit("term-output", chunk);
                }
            })
        });

        let app_err = app.clone();
        let err_handle = child.stderr.take().map(|mut stderr| {
            std::thread::spawn(move || {
                let mut buf = [0u8; 1024];
                while let Ok(n) = stderr.read(&mut buf) {
                    if n == 0 {
                        break;
                    }
                    let chunk = String::from_utf8_lossy(&buf[..n]).to_string();
                    let _ = app_err.emit("term-output", chunk);
                }
            })
        });

        let code = child.wait().ok().and_then(|s| s.code()).unwrap_or(-1);

        if let Some(h) = out_handle {
            let _ = h.join();
        }
        if let Some(h) = err_handle {
            let _ = h.join();
        }
        if let Ok(mut guard) = stdin_slot().lock() {
            *guard = None;
        }
        if let Ok(mut guard) = pid_slot().lock() {
            if *guard == Some(pid) {
                *guard = None;
            }
        }

        let _ = app.emit("term-exit", code);
    });

    Ok(())
}

#[tauri::command]
async fn run_command(cmd: String, cwd: String) -> Result<RunResult, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let dir = if cwd.is_empty() { "." } else { &cwd };
        let output = shell_command(&cmd)
            .current_dir(dir)
            .output()
            .map_err(|e| e.to_string())?;

        Ok(RunResult {
            stdout: String::from_utf8_lossy(&output.stdout).to_string(),
            stderr: String::from_utf8_lossy(&output.stderr).to_string(),
            code: output.status.code().unwrap_or(-1),
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
fn open_browser(app: tauri::AppHandle, url: String) -> Result<(), String> {
    app.opener()
        .open_url(url, None::<&str>)
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn start_oauth_listener() -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(|| {
        let listener = TcpListener::bind("127.0.0.1:54321").map_err(|e| e.to_string())?;

        for stream in listener.incoming().flatten() {
            let mut stream = stream;
            let mut buffer = [0u8; 4096];
            let n = stream.read(&mut buffer).unwrap_or(0);
            let req = String::from_utf8_lossy(&buffer[..n]);
            let first_line = req.lines().next().unwrap_or("");

            if first_line.starts_with("GET /callback") {
                let html = r#"<!doctype html><html><body style="background:#0d0d10;color:#fff;font-family:sans-serif;display:grid;place-items:center;height:100vh;">
                <h2 id="msg">Signing you into Rustor...</h2>
                <script>
                  const hash = window.location.hash.substring(1);
                  if (hash) {
                    fetch('/token?' + hash).then(() => {
                      document.getElementById('msg').textContent = 'Signed in to Rustor! You can close this tab.';
                    });
                  } else {
                    document.getElementById('msg').textContent = 'No token found. Please try again.';
                  }
                </script></body></html>"#;
                let resp = format!(
                    "HTTP/1.1 200 OK\r\nContent-Type: text/html\r\nContent-Length: {}\r\n\r\n{}",
                    html.len(),
                    html
                );
                let _ = stream.write_all(resp.as_bytes());
            } else if first_line.starts_with("GET /token?") {
                let query = first_line
                    .split_whitespace()
                    .nth(1)
                    .unwrap_or("")
                    .trim_start_matches("/token?")
                    .to_string();
                let resp = "HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\nOK";
                let _ = stream.write_all(resp.as_bytes());
                return Ok(query);
            }
        }
        Err("OAuth listener closed".to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
fn pick_folder() -> Option<String> {
    rfd::FileDialog::new()
        .pick_folder()
        .map(|p| p.to_string_lossy().to_string())
}

#[tauri::command]
fn pick_file() -> Option<String> {
    rfd::FileDialog::new()
        .pick_file()
        .map(|p| p.to_string_lossy().to_string())
}

#[tauri::command]
fn get_config_file(name: String) -> Result<String, String> {
    let path = config_dir().join(&name);
    if !path.exists() {
        let default_content = match name.as_str() {
            "settings.json" => {
                "{\n  \"fontSize\": 13,\n  \"tabSize\": 4,\n  \"wordWrap\": false,\n  \"compilers\": {}\n}\n"
            }
            "keybindings.json" => {
                "{\n  \"save\": \"ctrl+s\",\n  \"openFolder\": \"ctrl+shift+o\",\n  \"openFile\": \"ctrl+o\",\n  \"toggleAI\": \"ctrl+l\",\n  \"closeTab\": \"ctrl+w\"\n}\n"
            }
            "theme.json" => {
                "{\n  \"background\": \"#0d0d10\",\n  \"editorBg\": \"#0b0b0e\",\n  \"accent\": \"#1d4f77\",\n  \"text\": \"#f4f4f5\"\n}\n"
            }
            "user.json" => "null\n",
            _ => "{}\n",
        };
        fs::write(&path, default_content).map_err(|e| e.to_string())?;
    }
    Ok(path.to_string_lossy().to_string())
}

#[tauri::command]
fn list_dir(path: String) -> Result<Vec<FileEntry>, String> {
    let entries = fs::read_dir(&path).map_err(|e| e.to_string())?;
    let mut result = Vec::new();

    for entry in entries.flatten() {
        let p = entry.path();
        let name = entry.file_name().to_string_lossy().to_string();
        let is_dir = p.is_dir();
        result.push(FileEntry {
            name,
            path: p.to_string_lossy().to_string(),
            is_dir,
        });
    }

    result.sort_by(|a, b| {
        b.is_dir
            .cmp(&a.is_dir)
            .then(a.name.to_lowercase().cmp(&b.name.to_lowercase()))
    });
    Ok(result)
}

#[tauri::command]
fn create_file(path: String) -> Result<String, String> {
    let p = Path::new(&path);
    if p.exists() {
        return Err("File already exists".to_string());
    }
    if let Some(parent) = p.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    fs::write(p, "").map_err(|e| e.to_string())?;
    Ok(path)
}

#[tauri::command]
fn create_folder(path: String) -> Result<String, String> {
    let p = Path::new(&path);
    if p.exists() {
        return Err("Folder already exists".to_string());
    }
    fs::create_dir_all(p).map_err(|e| e.to_string())?;
    Ok(path)
}

#[tauri::command]
fn rename_entry(old_path: String, new_path: String) -> Result<String, String> {
    let dest = Path::new(&new_path);
    if dest.exists() {
        return Err("Target name already exists".to_string());
    }
    fs::rename(&old_path, &new_path).map_err(|e| e.to_string())?;
    Ok(new_path)
}

// Moves deleted files/folders into ~/.rustor/deleted_files instead of permanently erasing them
#[tauri::command]
fn delete_entry(path: String) -> Result<(), String> {
    let p = Path::new(&path);
    if !p.exists() {
        return Err("File or folder does not exist".to_string());
    }
    let name = p
        .file_name()
        .map(|n| n.to_string_lossy().to_string())
        .unwrap_or_else(|| "item".to_string());
    let is_dir = p.is_dir();
    let ts = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0);
    let id = format!("{}", ts);
    let trashed_path = deleted_files_dir().join(format!("{}_{}", id, name));

    move_path(p, &trashed_path)?;

    let mut index = read_deleted_index();
    index.insert(
        0,
        DeletedEntry {
            id,
            name,
            original_path: path,
            trashed_path: trashed_path.to_string_lossy().to_string(),
            is_dir,
            deleted_at: ts,
        },
    );
    write_deleted_index(&index)?;
    Ok(())
}

#[tauri::command]
fn list_deleted_files() -> Result<Vec<DeletedEntry>, String> {
    let mut index = read_deleted_index();
    index.retain(|e| Path::new(&e.trashed_path).exists());
    let _ = write_deleted_index(&index);
    Ok(index)
}

#[tauri::command]
fn restore_deleted_file(id: String) -> Result<String, String> {
    let mut index = read_deleted_index();
    let pos = index
        .iter()
        .position(|e| e.id == id)
        .ok_or_else(|| "Deleted item not found".to_string())?;
    let entry = index[pos].clone();

    let src = Path::new(&entry.trashed_path);
    let dest = Path::new(&entry.original_path);
    if !src.exists() {
        index.remove(pos);
        let _ = write_deleted_index(&index);
        return Err("Backup file is missing".to_string());
    }
    if dest.exists() {
        return Err("A file with that name already exists at the original location".to_string());
    }
    if let Some(parent) = dest.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }

    move_path(src, dest)?;
    index.remove(pos);
    write_deleted_index(&index)?;
    Ok(entry.original_path)
}

#[tauri::command]
fn permanently_delete_file(id: String) -> Result<(), String> {
    let mut index = read_deleted_index();
    if let Some(pos) = index.iter().position(|e| e.id == id) {
        let entry = index.remove(pos);
        let p = Path::new(&entry.trashed_path);
        if p.exists() {
            if p.is_dir() {
                fs::remove_dir_all(p).map_err(|e| e.to_string())?;
            } else {
                fs::remove_file(p).map_err(|e| e.to_string())?;
            }
        }
        write_deleted_index(&index)?;
    }
    Ok(())
}

#[tauri::command]
fn empty_deleted_files() -> Result<(), String> {
    let index = read_deleted_index();
    for entry in index {
        let p = Path::new(&entry.trashed_path);
        if p.exists() {
            let _ = if p.is_dir() {
                fs::remove_dir_all(p)
            } else {
                fs::remove_file(p)
            };
        }
    }
    write_deleted_index(&[])?;
    Ok(())
}

#[tauri::command]
fn read_file(path: String) -> Result<String, String> {
    fs::read_to_string(&path).map_err(|e| e.to_string())
}

#[tauri::command]
fn write_file(path: String, content: String) -> Result<(), String> {
    fs::write(&path, content).map_err(|e| e.to_string())
}

#[tauri::command]
fn get_startup_file() -> Option<String> {
    std::env::args()
        .skip(1)
        .find(|arg| !arg.starts_with('-') && Path::new(arg).is_file())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_window_state::Builder::new().build())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            run_file,
            stop_process,
            send_stdin,
            run_command,
            open_browser,
            start_oauth_listener,
            pick_folder,
            pick_file,
            get_config_file,
            list_dir,
            create_file,
            create_folder,
            rename_entry,
            delete_entry,
            list_deleted_files,
            restore_deleted_file,
            permanently_delete_file,
            empty_deleted_files,
            read_file,
            write_file,
            get_startup_file
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
