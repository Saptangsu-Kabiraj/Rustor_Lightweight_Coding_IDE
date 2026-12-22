 <div align="center">
  <img src="./app-icon.png" width="96" alt="Rustor Logo" />
  <h1>Rustor</h1>
  <p><strong>A lightweight, fast, cross-platform code editor with built-in AI and a 35-language runner.</strong></p>

  <p>
    <img src="https://img.shields.io/github/v/release/Saptangsu-Kabiraj/Rustor?style=flat-square&color=orange" alt="Latest Release" />
    <img src="https://img.shields.io/badge/Built%20with-Tauri%20%2B%20Rust-DEA584?style=flat-square" alt="Built with Tauri + Rust" />
    <img src="https://img.shields.io/badge/Platforms-Windows%20%7C%20macOS%20%7C%20Linux-blue?style=flat-square" alt="Platforms" />
  </p>
</div>

---

## Why Rustor?

Most modern editors bundle an entire Chromium browser and eat gigabytes of RAM just to open a text file. **Rustor** is powered by a **Rust backend (Tauri)** and a lightweight native WebView frontend—keeping the installer around **~4 MB**, startup instant, and memory usage minimal.

## Features

- **Ultra-Lightweight Footprint:** ~4 MB installer and low RAM usage—runs smoothly even on 4 GB RAM machines.
- **35-Language Code Runner:** Run code across 35+ languages directly inside the editor (Python, Rust, C/C++, Java, JavaScript, TypeScript, Go, Zig, Swift, Dart, Ruby, Lua, and more).
- **Built-in AI Support:** Integrated AI assistance right inside your workflow without heavy third-party plugins.
- **Native OS Integration:** Full **"Open With Rustor"** file associations for 45+ source code and config file types.
- **Extensions & Customization:** Modular architecture with support for custom extensions and local configuration.
- **Cross-Platform:** Native builds for Windows, macOS (Apple Silicon & Intel), and Linux.

## Installation

Download the latest installer for your OS from the [**Releases**](https://github.com/Saptangsu-Kabiraj/Rustor/releases) page:

| Platform | Available Formats |
| :--- | :--- |
| **Windows (x64)** | `.exe` (NSIS Setup), `.msi` (Windows Installer) |
| **macOS (Apple Silicon & Intel)** | `.dmg` (`aarch64` & `x86_64`) |
| **Linux (x86_64)** | `.deb` (Ubuntu/Debian), `.rpm` (Fedora/openSUSE), `.AppImage` (Universal) |

## Tech Stack

- **Backend:** Rust + [Tauri](https://tauri.app/) (file I/O, process execution, OS integration)
- **Frontend:** Vanilla HTML, CSS, and JavaScript (zero framework bloat)
- **CI/CD:** Automated multi-platform builds via GitHub Actions

## Building from Source

Make sure you have **Node.js** and **Rust (Cargo)** installed, then run:

```bash
git clone [https://github.com/Saptangsu-Kabiraj/Rustor.git](https://github.com/Saptangsu-Kabiraj/Rustor.git)
cd Rustor
npm install
npm run tauri dev
