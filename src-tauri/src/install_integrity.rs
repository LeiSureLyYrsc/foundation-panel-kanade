//! An install that lost files: an update that failed halfway, a cleaning tool, a restore from a
//! backup. The Web UI folder (`assets\web`) is the case that shows worst: the host then answers
//! with its built-in English sign-in page and the pages inside the Control Panel stay empty.
//!
//! Read-only diagnostics. This check does not fetch or run an installer.
use std::path::Path;

/// The pages the host serves first. Without them the Web UI cannot show anything.
const REQUIRED_FILES: &[&str] = &["assets\\web\\index.html", "assets\\web\\login.html"];

/// What an install folder lacks. Empty for a folder that is not an install (no `sunshine.exe`):
/// a development tree or a portable copy is not asked to repair itself.
pub(crate) fn missing_files(install_dir: &Path) -> Vec<&'static str> {
    if !install_dir.join("sunshine.exe").is_file() {
        return Vec::new();
    }
    REQUIRED_FILES
        .iter()
        .copied()
        .filter(|relative| !install_dir.join(relative).is_file())
        .collect()
}

#[tauri::command]
pub fn install_integrity_status() -> Vec<String> {
    missing_files(&crate::sunshine::install_dir())
        .into_iter()
        .map(str::to_string)
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn install_with(files: &[&str]) -> tempfile::TempDir {
        let dir = tempfile::tempdir().unwrap();
        for relative in files {
            let path = dir.path().join(relative);
            std::fs::create_dir_all(path.parent().unwrap()).unwrap();
            std::fs::write(path, b"x").unwrap();
        }
        dir
    }

    #[test]
    fn a_complete_install_lacks_nothing() {
        let dir = install_with(&["sunshine.exe", "assets\\web\\index.html", "assets\\web\\login.html"]);
        assert!(missing_files(dir.path()).is_empty());
    }

    #[test]
    fn a_missing_web_folder_is_named() {
        let dir = install_with(&["sunshine.exe", "assets\\gui\\sunshine-gui.exe"]);
        assert_eq!(
            missing_files(dir.path()),
            vec!["assets\\web\\index.html", "assets\\web\\login.html"]
        );
    }

    #[test]
    fn one_missing_page_is_named() {
        let dir = install_with(&["sunshine.exe", "assets\\web\\index.html"]);
        assert_eq!(missing_files(dir.path()), vec!["assets\\web\\login.html"]);
    }

    #[test]
    fn a_folder_that_is_not_an_install_is_left_alone() {
        let dir = install_with(&["assets\\gui\\sunshine-gui.exe"]);
        assert!(missing_files(dir.path()).is_empty());
    }

}
