//! When to ask, and the elevated copy that writes the profile.

use super::nvapi::Profiles;
use super::{Asked, WRITE_PROFILE};
use crate::i18n::{Locale, gettext};
use std::ffi::OsStr;
use std::os::windows::ffi::OsStrExt;
use std::path::{Path, PathBuf};
use std::ptr::null_mut;
use windows_sys::Win32::Foundation::CloseHandle;
use windows_sys::Win32::System::Threading::{GetExitCodeProcess, INFINITE, WaitForSingleObject};
use windows_sys::Win32::UI::Shell::{
    SEE_MASK_NOASYNC, SEE_MASK_NOCLOSEPROCESS, SHELLEXECUTEINFOW, ShellExecuteExW,
};
use windows_sys::Win32::UI::WindowsAndMessaging::{
    IDYES, MB_ICONQUESTION, MB_SETFOREGROUND, MB_YESNO, MessageBoxW, SW_HIDE,
};

/// Asks, on the first start on a computer with NVIDIA's overlay, whether to
/// keep it off Vaultify, and does so. Call before the window opens: the driver
/// reads the profile when the program first draws, so the answer counts for
/// this very run.
pub fn keep_off(locale: Locale, state: &Path) {
    let marker = state.join("nvidia-overlay");
    let asked = Asked::read(std::fs::read_to_string(&marker).ok().as_deref());
    if asked == Asked::LeaveAlone || !overlay_installed() {
        return;
    }
    let Some(program) = program() else { return };
    if asked == Asked::Written {
        // Reading takes a moment, so not while the window waits. A driver
        // installed from scratch forgets its profiles; then ask once more.
        std::thread::spawn(move || {
            if Profiles::open().is_ok_and(|profiles| !profiles.overlay_is_off(&program)) {
                log::info!("the NVIDIA driver no longer keeps its overlay off; asking next time");
                let _ = std::fs::remove_file(marker);
            }
        });
        return;
    }
    let profiles = match Profiles::open() {
        Ok(profiles) => profiles,
        Err(error) => {
            log::info!("cannot read the NVIDIA profiles: {error}");
            return;
        }
    };
    let off = profiles.overlay_is_off(&program) || (ask(locale) && write_elevated());
    log::info!("NVIDIA overlay kept off: {off}");
    let answer = if off {
        Asked::Written
    } else {
        Asked::LeaveAlone
    };
    if let Some(text) = answer.marker()
        && let Err(error) = std::fs::write(&marker, text)
    {
        log::warn!("cannot remember the answer about the NVIDIA overlay: {error}");
    }
}

/// Writes the profile and ends, when this is the elevated copy.
pub fn write_profile_and_exit() {
    let mut arguments = std::env::args_os().skip(1);
    if arguments.next().as_deref() != Some(OsStr::new(WRITE_PROFILE)) {
        return;
    }
    let written = program()
        .ok_or_else(|| "this program has no name".to_owned())
        .and_then(|program| Profiles::open()?.turn_overlay_off(&program));
    if let Err(error) = &written {
        eprintln!("cannot keep the NVIDIA overlay off: {error}");
    }
    std::process::exit(i32::from(written.is_err()));
}

/// The part of the overlay the driver loads into programs.
fn overlay_installed() -> bool {
    std::env::var_os("SystemRoot").is_some_and(|root| {
        PathBuf::from(root)
            .join("System32")
            .join("nvspcap64.dll")
            .is_file()
    })
}

/// The file name the driver knows this program by, in the lower case it uses.
fn program() -> Option<String> {
    let path = std::env::current_exe().ok()?;
    Some(path.file_name()?.to_str()?.to_lowercase())
}

fn ask(locale: Locale) -> bool {
    let text = wide(gettext(
        locale,
        "NVIDIA's overlay takes Vaultify for a game, so its FPS display can jump here while you play. Keep the overlay off Vaultify? It stays on in your games. Windows will ask for permission once.",
    )
    .as_ref());
    let title = wide("Vaultify");
    let answer = unsafe {
        MessageBoxW(
            null_mut(),
            text.as_ptr(),
            title.as_ptr(),
            MB_YESNO | MB_ICONQUESTION | MB_SETFOREGROUND,
        )
    };
    answer == IDYES
}

/// Runs the elevated copy and waits for it. `false` also when Windows' prompt
/// was declined.
fn write_elevated() -> bool {
    let Ok(program) = std::env::current_exe() else {
        return false;
    };
    let (verb, program, argument) = (
        wide("runas"),
        wide(program.as_os_str()),
        wide(WRITE_PROFILE),
    );
    let mut launch = SHELLEXECUTEINFOW {
        cbSize: size_of::<SHELLEXECUTEINFOW>() as u32,
        fMask: SEE_MASK_NOCLOSEPROCESS | SEE_MASK_NOASYNC,
        lpVerb: verb.as_ptr(),
        lpFile: program.as_ptr(),
        lpParameters: argument.as_ptr(),
        nShow: SW_HIDE,
        // SAFETY: plain numbers and pointers, for which zero is valid.
        ..unsafe { std::mem::zeroed() }
    };
    if unsafe { ShellExecuteExW(&mut launch) } == 0 || launch.hProcess.is_null() {
        log::info!(
            "the NVIDIA profile was not written: {}",
            std::io::Error::last_os_error()
        );
        return false;
    }
    let mut code = 1;
    unsafe {
        WaitForSingleObject(launch.hProcess, INFINITE);
        GetExitCodeProcess(launch.hProcess, &mut code);
        CloseHandle(launch.hProcess);
    }
    if code != 0 {
        log::warn!("the NVIDIA profile could not be written");
    }
    code == 0
}

fn wide(text: impl AsRef<OsStr>) -> Vec<u16> {
    text.as_ref().encode_wide().chain([0]).collect()
}
