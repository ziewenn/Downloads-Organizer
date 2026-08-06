<p align="center">
  <img src="public/icon.png" width="128" height="128" alt="Downloads Organizer Pro Logo" style="border-radius: 24px;" />
</p>

<h1 align="center">Downloads Organizer Pro</h1>

<p align="center">
  <strong>An intelligent, high-speed desktop file organizer and duplicate installer cleaner for Windows PCs.</strong>
</p>

<p align="center">
  <a href="#key-features">Key Features</a> •
  <a href="#how-it-works">How It Works</a> •
  <a href="#installation--download">Installation</a> •
  <a href="#tech-stack">Tech Stack</a> •
  <a href="#license">License</a>
</p>

---

## 🌟 Overview

**Downloads Organizer Pro** is a modern desktop application built for Windows 10 & 11 to solve messy Downloads folders forever. It categorizes files into clean subdirectories, scans Windows Registry to identify and delete redundant installer `.exe` files for apps already installed on your PC, removes exact duplicate downloads using SHA-256 hashes, and provides 1-click transaction undo safety.

---

## ✨ Key Features

### 📁 1. Smart Category & Strategy Organization
- **Categorizes Files Automatically**:
  - 📄 **Documents**: `.pdf`, `.docx`, `.xlsx`, `.pptx`, `.txt`, `.csv`, `.epub`
  - 🖼️ **Images**: `.jpg`, `.png`, `.gif`, `.svg`, `.webp`, `.psd`, `.ai`
  - 🎥 **Videos**: `.mp4`, `.mkv`, `.avi`, `.mov`, `.webm`
  - 🎵 **Audio**: `.mp3`, `.wav`, `.flac`, `.aac`, `.m4a`
  - 📦 **Archives**: `.zip`, `.rar`, `.7z`, `.tar`, `.gz`, `.iso`
  - ⚙️ **Installers**: `.exe`, `.msi`, `.bat`, `.cmd`, `.ps1`
  - 💻 **Code**: `.js`, `.ts`, `.py`, `.html`, `.css`, `.json`, `.cpp`, `.rs`
  - 📊 **Datasets**: `.sql`, `.db`, `.sqlite`, `.parquet`, `.jsonl`
- **Flexible Sorting Strategies**:
  - *By File Category* (Default)
  - *By File Extension* (e.g. `PDFs/`, `PNGs/`)
  - *By Download Date* (e.g. `2026/August/`)
  - *Hybrid Strategy* (Category + Year)

---

### 🛡️ 2. Already-Installed PC App Installer Cleaner
- **Windows Registry Integration**: Scans 32-bit & 64-bit Windows Uninstall Registry keys (`HKLM` & `HKCU`) to detect software currently installed on your PC.
- **Installer Metadata Inspector**: Extracts Product Name, Description, Company, and Version information from executable installers.
- **Automatic Installer Matching**: Matches `.exe` / `.msi` downloads against installed applications (e.g., identifies `CodeSetup-x64-1.85.exe` matches installed `Visual Studio Code`).
- **1-Click Deletion**: Safely sends duplicate installer executables directly to the **Windows Recycle Bin** (or permanent delete option).

---

### 🔍 3. SHA-256 Duplicate File Finder
- Computes cryptographic SHA-256 hashes for files of matching sizes.
- Identifies exact duplicate downloads (e.g. `report.pdf` vs `report (1).pdf`) regardless of file name.
- Single-click copy removal to free up wasted disk space.

---

### ↺ 4. Visual Dry-Run Preview & 1-Click Undo
- **Dry-Run Plan**: Displays a complete, interactive preview table of proposed file moves before making any changes on disk.
- **Full Session History**: Every batch operation is logged with timestamp details so you can revert/undo any file move at any time with 1 click.

---

### 👁️ 5. Automated Real-Time Directory Watcher
- Background watcher service (`chokidar`) monitors your Downloads folder in real-time.
- Automatically sorts newly completed browser downloads as soon as they land in your Downloads directory.

---

## 🎨 Interface Preview & Aesthetics

The desktop interface features a **dark-mode glassmorphic design system**:
- Luminous indigo and cyan accent glows.
- Interactive live stats counter (Total Files, Folder Size, Temp/Junk Files).
- Color-coded badges for Installed Software matches (`ALREADY INSTALLED ON PC`).
- Clean table previews with smooth micro-animations.

---

## 🚀 How It Works

1. **Launch App**: Open *Downloads Organizer Pro* on your desktop.
2. **Scan Directory**: The app automatically detects your Windows Downloads directory path (`C:\Users\<Username>\Downloads`).
3. **Preview Plan**: Click **Preview Organization Plan** to review proposed target subfolders.
4. **Execute**: Click **Execute Organization Now**. Files move instantly into organized subfolders.
5. **Clean EXEs**: Navigate to the **Delete Installed EXEs** tab to scan and clean installer executables for software already installed on Windows.

---

## 📦 Installation & Download

### Option A: Official Windows Setup Installer (`.exe`)
1. Go to the [**Releases Page**](https://github.com/ziewenn/Downloads-Organizer/releases) on GitHub.
2. Download `Downloads Organizer Pro Setup 1.0.0.exe`.
3. Run the installer — it will create a **Desktop Shortcut**, **Start Menu Shortcut**, and pin to your **Taskbar**.

---

### Option B: Build from Source

#### Prerequisites
- [Node.js](https://nodejs.org/) v18 or higher
- Windows 10 or 11

#### Setup Commands
```bash
# Clone the repository
git clone https://github.com/ziewenn/Downloads-Organizer.git
cd Downloads-Organizer

# Install dependencies
npm install

# Run Desktop Application in Development Mode
npx electron .

# Package Standalone Windows Setup (.exe)
npm run dist
```

---

## 🛠️ Tech Stack

- **Desktop Container**: Electron
- **Frontend Framework**: React 18 + Vite
- **Backend API**: Node.js + Express + WebSockets (`ws`)
- **File System Watcher**: Chokidar
- **System Integration**: Native Windows PowerShell PowerShell assemblies (`Microsoft.VisualBasic.FileIO.FileSystem`, `Win32 Registry`)
- **Icons**: Lucide React

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
