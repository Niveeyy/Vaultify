//! Keeps NVIDIA's in-game overlay off Vaultify.
//!
//! The overlay takes any program that draws through the graphics driver for a
//! game. Its FPS, CPU and GPU readout then leaves the game being played and
//! follows the music player instead. NVIDIA's driver profiles can keep the
//! overlay out of one program, so Vaultify gets a profile that says so. The
//! overlay stays as it is in every other program.
//!
//! Writing a driver profile needs administrator rights, which Vaultify never
//! has otherwise. So the first start on a computer with the overlay asks once,
//! and on a yes a second copy of the program, started with `--nvidia-profile`,
//! writes the profile behind Windows' own prompt and ends. Reading needs no
//! rights. Nothing here runs without NVIDIA's overlay installed.

#[cfg(windows)]
mod nvapi;
#[cfg(windows)]
mod win;

#[cfg(windows)]
pub use win::{keep_off, write_profile_and_exit};

/// The one argument of the elevated copy.
#[cfg(windows)]
const WRITE_PROFILE: &str = "--nvidia-profile";

#[cfg(any(windows, test))]
/// What an earlier start left in its marker file.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Asked {
    /// No start has asked yet.
    Never,
    /// The answer was no, or the profile could not be written. Asking on
    /// every start would be worse than the overlay.
    LeaveAlone,
    /// The profile was in place.
    Written,
}

#[cfg(any(windows, test))]
const LEAVE_ALONE: &str = "leave alone";
#[cfg(any(windows, test))]
const WRITTEN: &str = "written";

#[cfg(any(windows, test))]
impl Asked {
    fn read(marker: Option<&str>) -> Self {
        match marker.map(str::trim) {
            None => Self::Never,
            Some(WRITTEN) => Self::Written,
            // Also anything unreadable: a question too few, not too many.
            Some(_) => Self::LeaveAlone,
        }
    }

    fn marker(self) -> Option<&'static str> {
        match self {
            Self::Never => None,
            Self::LeaveAlone => Some(LEAVE_ALONE),
            Self::Written => Some(WRITTEN),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_answer_survives_a_restart() {
        for asked in [Asked::Never, Asked::LeaveAlone, Asked::Written] {
            assert_eq!(Asked::read(asked.marker()), asked);
        }
        assert_eq!(Asked::read(Some("written\r\n")), Asked::Written);
    }

    #[test]
    fn a_damaged_marker_does_not_ask_again() {
        assert_eq!(Asked::read(Some("")), Asked::LeaveAlone);
        assert_eq!(Asked::read(Some("???")), Asked::LeaveAlone);
    }
}
