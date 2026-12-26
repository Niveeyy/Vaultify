//! Lyrics the listener gave a song themselves, from a `.lrc` or text file.
//!
//! The app keeps a copy of its own for each song, so the file they chose may
//! move or go, and their music folder stays as it is. These words come
//! before any others, for local files and Spotify's songs alike. Everything
//! here waits for the disk, so it runs off the UI thread.

use std::io::Read;
use std::path::{Path, PathBuf};

use anyhow::{Context, Result, bail};
use sha1::{Digest, Sha1};

use crate::lyrics::{Lyrics, from_text};

/// What the file dialog offers.
pub const EXTENSIONS: &[&str] = &["lrc", "txt"];
/// Far more than the words of any song.
const MAX_FILE: u64 = 1024 * 1024;

/// Where the words given to the song `uri` are kept in `folder`.
pub fn file(folder: &Path, uri: &str) -> PathBuf {
    // A local file's URI can be spelled in more than one way.
    let key = Some(crate::app::local_file_key(uri))
        .filter(|key| !key.is_empty())
        .unwrap_or_else(|| uri.to_string());
    folder.join(format!("{:x}.lrc", Sha1::digest(key.as_bytes())))
}

/// The words in the lyrics file at `path`, if there are any.
pub fn read(path: &Path) -> Option<Lyrics> {
    from_text(&decode(&std::fs::read(path).ok()?))
}

/// Copies the words of the file at `chosen` to `kept`, in UTF-8.
pub fn keep(chosen: &Path, kept: &Path) -> Result<Lyrics> {
    let mut bytes = Vec::new();
    std::fs::File::open(chosen)
        .context("cannot open the file")?
        .take(MAX_FILE + 1)
        .read_to_end(&mut bytes)
        .context("cannot read the file")?;
    if bytes.len() as u64 > MAX_FILE {
        bail!("the file is too large for lyrics");
    }
    let text = decode(&bytes);
    if text.contains('\0') {
        bail!("the file is not text");
    }
    let lyrics = from_text(&text).context("the file holds no words")?;
    if let Some(folder) = kept.parent() {
        std::fs::create_dir_all(folder)?;
    }
    fastframe_file::write(kept, text.as_bytes()).context("cannot keep the lyrics")?;
    Ok(lyrics)
}

/// Deletes the words kept at `kept`.
pub fn forget(kept: &Path) -> Result<()> {
    match std::fs::remove_file(kept) {
        Err(error) if error.kind() != std::io::ErrorKind::NotFound => Err(error.into()),
        _ => Ok(()),
    }
}

/// The text of a lyrics file: UTF-8 or UTF-16 by its byte order mark, UTF-8
/// without one, or else what older Windows editors write, where umlauts and
/// accents are single bytes.
fn decode(bytes: &[u8]) -> String {
    use encoding_rs::{Encoding, UTF_8, WINDOWS_1252};

    let encoding = Encoding::for_bom(bytes).map_or_else(
        || {
            if std::str::from_utf8(bytes).is_ok() {
                UTF_8
            } else {
                WINDOWS_1252
            }
        },
        |(encoding, _)| encoding,
    );
    encoding.decode(bytes).0.into_owned()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn folder(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "spotifast-own-lyrics-{name}-{}",
            std::process::id()
        ));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn a_song_keeps_its_words_without_the_file_they_came_from() {
        let dir = folder("keep");
        let chosen = dir.join("Mine.lrc");
        let kept = file(&dir.join("lyrics"), "spotify:track:a");
        assert_eq!(read(&kept), None);
        std::fs::write(&chosen, "[00:01.50] First\n[00:03.00] Second").unwrap();
        let lyrics = keep(&chosen, &kept).unwrap();
        assert!(lyrics.synced);
        assert_eq!(lyrics.lines[0].at_ms, Some(1_500));
        std::fs::remove_file(&chosen).unwrap();
        assert_eq!(read(&kept), Some(lyrics));

        // Text without times still shows, and replaces what was there.
        std::fs::write(&chosen, "Only words").unwrap();
        assert!(!keep(&chosen, &kept).unwrap().synced);
        assert_eq!(read(&kept).unwrap().lines[0].text, "Only words");

        forget(&kept).unwrap();
        assert_eq!(read(&kept), None);
        forget(&kept).unwrap();
        let _ = std::fs::remove_dir_all(dir);
    }

    /// A file that is no lyrics leaves the words a song already has.
    #[test]
    fn a_file_without_words_changes_nothing() {
        let dir = folder("refused");
        let chosen = dir.join("chosen.txt");
        let kept = file(&dir, "spotify:track:a");
        std::fs::write(&chosen, "[00:01.00] Words").unwrap();
        let lyrics = keep(&chosen, &kept).unwrap();
        for contents in [
            &b"  \r\n "[..],
            &b"ID3\x03\0\0\0"[..],
            &vec![b'a'; MAX_FILE as usize + 1],
        ] {
            std::fs::write(&chosen, contents).unwrap();
            assert!(keep(&chosen, &kept).is_err());
        }
        assert!(keep(&dir.join("gone.lrc"), &kept).is_err());
        assert_eq!(read(&kept), Some(lyrics));
        let _ = std::fs::remove_dir_all(dir);
    }

    #[test]
    fn each_song_has_a_file_of_its_own_however_a_local_one_is_spelled() {
        let dir = Path::new("lyrics");
        let plus = file(dir, "spotify:local:The+Artist:An+Album:A+Song:215");
        let percent = file(dir, "spotify:local:The%20Artist:An%20Album:A%20Song:215");
        let other = file(dir, "spotify:local:The+Artist:An+Album:B+Song:215");
        assert_ne!(plus, other);
        assert_ne!(file(dir, "spotify:track:a"), file(dir, "spotify:track:b"));
        assert_eq!(plus.parent(), Some(dir));
        // The app matches songs to files by the same key.
        assert_eq!(
            plus == percent,
            crate::app::local_file_key("spotify:local:The+Artist:An+Album:A+Song:215")
                == crate::app::local_file_key("spotify:local:The%20Artist:An%20Album:A%20Song:215")
        );
    }

    #[test]
    fn umlauts_survive_every_common_encoding() {
        let text = "[00:01.00] Über „Grüße“";
        let mut marked = b"\xef\xbb\xbf".to_vec();
        marked.extend(text.as_bytes());
        let mut wide = b"\xff\xfe".to_vec();
        wide.extend(text.encode_utf16().flat_map(u16::to_le_bytes));
        let windows = b"[00:01.00] \xdcber \x84Gr\xfc\xdfe\x93";
        for bytes in [text.as_bytes(), &marked, &wide, windows] {
            assert_eq!(decode(bytes), text);
        }
    }
}
