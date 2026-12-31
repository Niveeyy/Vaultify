//! The few calls of NVIDIA's NVAPI that driver profiles need.
//!
//! `nvapi64.dll` comes with the driver and exports one function, which hands
//! out the others by number. The numbers and layouts are those of NVIDIA's
//! public `nvapi.h`.

use std::ffi::c_void;
use std::ptr::null_mut;
use windows_sys::Win32::System::LibraryLoader::{
    GetProcAddress, LOAD_LIBRARY_SEARCH_SYSTEM32, LoadLibraryExW,
};

/// The driver setting that says what the overlay may do in a program. NVIDIA
/// does not document it; its own profiles use it for programs that are not
/// games.
const OVERLAY: u32 = 0x809D_5F60;
/// Its value for "stay out": no overlay, no readout, no instant replay.
const OVERLAY_OFF: u32 = 0x1000_0000;

/// The profile's name, as NVIDIA's settings list it.
const PROFILE: &str = "Vaultify";

const INITIALIZE: u32 = 0x0150_E828;
const UNLOAD: u32 = 0xD22B_DD7E;
const CREATE_SESSION: u32 = 0x0694_D52E;
const DESTROY_SESSION: u32 = 0xDAD9_CFF8;
const LOAD_SETTINGS: u32 = 0x375D_BD6B;
const SAVE_SETTINGS: u32 = 0xFCBC_7E14;
const FIND_PROFILE: u32 = 0x7E4A_9A0B;
const CREATE_PROFILE: u32 = 0xCC17_6068;
const FIND_APPLICATION: u32 = 0xEEE5_66B2;
const CREATE_APPLICATION: u32 = 0x4347_A9DE;
const GET_SETTING: u32 = 0x73BF_8338;
const SET_SETTING: u32 = 0x577D_D202;

type Handle = *mut c_void;
type Status = i32;
type Text = [u16; 2048];

#[repr(C)]
struct Profile {
    version: u32,
    name: Text,
    gpu_support: u32,
    is_predefined: u32,
    applications: u32,
    settings: u32,
}

#[repr(C)]
struct Application {
    version: u32,
    is_predefined: u32,
    name: Text,
    friendly_name: Text,
    launcher: Text,
    file_in_folder: Text,
    flags: u32,
    command_line: Text,
}

#[repr(C)]
struct Setting {
    version: u32,
    name: Text,
    id: u32,
    /// 0 is a number, the only kind used here.
    kind: u32,
    location: u32,
    is_current_predefined: u32,
    is_predefined_valid: u32,
    /// Each value is a union as large as its binary form, a length and 4096
    /// bytes. A number is its first four bytes.
    predefined: [u32; 1025],
    current: [u32; 1025],
}

// The version field carries the size, and the driver refuses any other.
const _: () = assert!(size_of::<Profile>() == 4116);
const _: () = assert!(size_of::<Application>() == 20492);
const _: () = assert!(size_of::<Setting>() == 12320);

/// A structure of zeroes on the heap: these are large for a stack.
///
/// # Safety
/// `T` must be valid when every byte is zero.
unsafe fn zeroed<T>() -> Box<T> {
    unsafe { Box::<T>::new_zeroed().assume_init() }
}

const fn version<T>(number: u32) -> u32 {
    size_of::<T>() as u32 | (number << 16)
}

fn text(value: &str) -> Text {
    let mut text = [0; 2048];
    // The last place stays zero, which ends the text.
    for (to, from) in text[..2047].iter_mut().zip(value.encode_utf16()) {
        *to = from;
    }
    text
}

fn check(call: &str, status: Status) -> Result<(), String> {
    match status {
        0 => Ok(()),
        // NVAPI_INVALID_USER_PRIVILEGE
        -137 => Err(format!("{call} needs administrator rights")),
        status => Err(format!("{call} failed with {status}")),
    }
}

/// The driver's profiles, read when this was opened.
pub struct Profiles {
    query: unsafe extern "C" fn(u32) -> *mut c_void,
    session: Handle,
}

/// Looks up `$id` and calls it with these arguments.
macro_rules! call {
    ($profiles:expr, $id:expr, ($($kind:ty),*), ($($argument:expr),*)) => {{
        let function = unsafe { ($profiles.query)($id) };
        if function.is_null() {
            Err(format!("this driver has no {}", stringify!($id)))
        } else {
            // SAFETY: the number stands for this signature in nvapi.h.
            let function: unsafe extern "C" fn($($kind),*) -> Status =
                unsafe { std::mem::transmute(function) };
            check(stringify!($id), unsafe { function($($argument),*) })
        }
    }};
}

impl Profiles {
    /// Reads the profiles, or says why there are none, such as on a computer
    /// without an NVIDIA driver.
    pub fn open() -> Result<Self, String> {
        let name: Vec<u16> = "nvapi64.dll\0".encode_utf16().collect();
        // Only from System32, so a file beside the program is never loaded.
        let library =
            unsafe { LoadLibraryExW(name.as_ptr(), null_mut(), LOAD_LIBRARY_SEARCH_SYSTEM32) };
        if library.is_null() {
            return Err("no NVIDIA driver".to_owned());
        }
        let query = unsafe { GetProcAddress(library, c"nvapi_QueryInterface".as_ptr().cast()) }
            .ok_or("nvapi64.dll has no nvapi_QueryInterface")?;
        let mut profiles = Self {
            // SAFETY: this export's signature, unchanged in every driver.
            query: unsafe {
                std::mem::transmute::<
                    unsafe extern "system" fn() -> isize,
                    unsafe extern "C" fn(u32) -> *mut c_void,
                >(query)
            },
            session: null_mut(),
        };
        call!(profiles, INITIALIZE, (), ())?;
        let mut session = null_mut();
        call!(profiles, CREATE_SESSION, (*mut Handle), (&mut session))?;
        profiles.session = session;
        call!(profiles, LOAD_SETTINGS, (Handle), (session))?;
        Ok(profiles)
    }

    /// The profile that lists `program`, a file name such as `app.exe`.
    fn of(&self, program: &str) -> Option<Handle> {
        let mut name = text(program);
        let mut profile = null_mut();
        // SAFETY: plain numbers and text, for which zero is valid.
        let mut application = unsafe { zeroed::<Application>() };
        application.version = version::<Application>(4);
        call!(
            self,
            FIND_APPLICATION,
            (Handle, *mut u16, *mut Handle, *mut Application),
            (
                self.session,
                name.as_mut_ptr(),
                &mut profile,
                &mut *application
            )
        )
        .ok()?;
        Some(profile)
    }

    /// Whether the overlay already stays out of `program`.
    pub fn overlay_is_off(&self, program: &str) -> bool {
        let Some(profile) = self.of(program) else {
            return false;
        };
        // SAFETY: plain numbers and text, for which zero is valid.
        let mut setting = unsafe { zeroed::<Setting>() };
        setting.version = version::<Setting>(1);
        call!(
            self,
            GET_SETTING,
            (Handle, Handle, u32, *mut Setting),
            (self.session, profile, OVERLAY, &mut *setting)
        )
        .is_ok()
            && setting.current[0] == OVERLAY_OFF
    }

    /// Keeps the overlay out of `program` from its next start on. Needs
    /// administrator rights.
    pub fn turn_overlay_off(&self, program: &str) -> Result<(), String> {
        let profile = match self.of(program) {
            Some(profile) => profile,
            None => self.add(program)?,
        };
        // SAFETY: plain numbers and text, for which zero is valid.
        let mut setting = unsafe { zeroed::<Setting>() };
        setting.version = version::<Setting>(1);
        setting.id = OVERLAY;
        setting.current[0] = OVERLAY_OFF;
        call!(
            self,
            SET_SETTING,
            (Handle, Handle, *mut Setting),
            (self.session, profile, &mut *setting)
        )?;
        call!(self, SAVE_SETTINGS, (Handle), (self.session))
    }

    /// Puts `program` in the app's own profile, which is made if need be.
    fn add(&self, program: &str) -> Result<Handle, String> {
        let mut name = text(PROFILE);
        let mut profile = null_mut();
        let found = call!(
            self,
            FIND_PROFILE,
            (Handle, *mut u16, *mut Handle),
            (self.session, name.as_mut_ptr(), &mut profile)
        );
        if found.is_err() {
            // SAFETY: plain numbers and text, for which zero is valid.
            let mut new = unsafe { zeroed::<Profile>() };
            new.version = version::<Profile>(1);
            new.name = name;
            call!(
                self,
                CREATE_PROFILE,
                (Handle, *mut Profile, *mut Handle),
                (self.session, &mut *new, &mut profile)
            )?;
        }
        // SAFETY: plain numbers and text, for which zero is valid.
        let mut application = unsafe { zeroed::<Application>() };
        application.version = version::<Application>(4);
        application.name = text(program);
        call!(
            self,
            CREATE_APPLICATION,
            (Handle, Handle, *mut Application),
            (self.session, profile, &mut *application)
        )?;
        Ok(profile)
    }
}

impl Drop for Profiles {
    fn drop(&mut self) {
        if !self.session.is_null() {
            let _ = call!(self, DESTROY_SESSION, (Handle), (self.session));
        }
        let _ = call!(self, UNLOAD, (), ());
    }
}
