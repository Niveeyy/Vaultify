<h1 align="center"><img src="docs/fork/banner-hero.webp" alt="Vaultify: the music you stream and the music you make, in one player" width="100%"></h1>

<h3 align="center">Your streaming library and your own files, finally in one place.</h3>

<p align="center">Free · Open source · Your music files stay on your PC</p>

<p align="center">
  <a href="https://github.com/Niveeyy/Vaultify/releases/latest"><img src="https://img.shields.io/badge/Download_for_Windows-E0288F?style=for-the-badge&logoColor=white" alt="Download for Windows" height="44"></a>
  <a href="#linux-and-macos"><img src="https://img.shields.io/badge/macOS_(experimental)-8B2BB8?style=for-the-badge&logo=apple&logoColor=white" alt="macOS, experimental" height="44"></a>
  <a href="#linux-and-macos"><img src="https://img.shields.io/badge/Linux_(experimental)-4A1470?style=for-the-badge&logo=linux&logoColor=white" alt="Linux, experimental" height="44"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Built_with-Rust-orange" alt="Built with Rust">
  <img src="https://img.shields.io/badge/License-MIT-lightgrey" alt="MIT license">
</p>

<p align="center">
  <a href="docs/fork/trailer.mp4"><img src="docs/fork/trailer-preview.webp" alt="Scenes from the Vaultify trailer" width="100%"></a>
</p>

<p align="center"><a href="docs/fork/trailer.mp4"><strong>▶ Watch the full trailer with sound (57 s)</strong></a></p>

<p align="center">
  <a href="#why">Why Vaultify?</a> · <a href="#albums">Your files</a> · <a href="#cover">Colours</a> · <a href="#more">More</a> · <a href="#changes">What’s new</a> · <a href="#start">Install</a>
</p>

<p align="center">
  <img src="docs/fork/main.png" alt="A playlist with the tabs at the top and the floating player" width="100%">
</p>

<p align="center"><sub>Screenshots from the Windows app in German, with adjusted colours. The trailer shows a rebuilt interface with invented songs.</sub></p>

> **Unofficial fork.** Vaultify is built on [crmne/spotifast](https://github.com/crmne/spotifast) and is not affiliated with it or with Spotify. The original app does not include the changes described here, so please don’t report problems with Vaultify there.

<br>

<a name="why"></a>

<h2><img src="docs/fork/banner-why.webp" alt="Why Vaultify?" width="100%"></h2>

Some songs never made it to streaming: remixes, rare versions, your own edits. In your playlists they sit greyed out. Vaultify plays them right where they belong, between the songs streamed through **Spotify Soloist**, Spotify’s own player, and switches between the two automatically.

It is a small native desktop app written in Rust, not a website in a window.

<br>

<a name="albums"></a>

<h2><img src="docs/fork/banner-albums.webp" alt="Your files, as real albums" width="100%"></h2>

Local files are grouped into albums using their tags, sorted by disc and track number, with cover art. Click an album or artist name to jump straight to it.

Your music files are only read, never changed.

<p align="center">
  <img src="docs/fork/album.png" alt="A local album with numbered tracks and cover art" width="900">
</p>

### Your own artist profile

Make music yourself? Choose **New artist profile** on the Artists page and give it your name, a picture and the folder with your songs. Everything in that folder, and every file tagged with your name, shows up on a page of your own, and clicking your name leads there instead of to a namesake on Spotify. WAV files without tags work too: the file name becomes the title, the subfolder the album, and a picture in the folder the cover. New songs appear on their own. The profile exists only on your computer.

### On the artist page, too

Artist pages get their own **Local albums** and **Local songs** sections, right below the official releases.

### 🏷️ Tag your files first

Albums only look right if your files are tagged properly. You can edit the tags with a free tool like [Mp3tag](https://www.mp3tag.de/en/):

| Tag | What to enter |
| --- | --- |
| **Title** | The song name |
| **Artist** | The artist, e.g. `Kanye West` |
| **Album** | Exactly the same for every song of the album |
| **Album Artist** | Also the same for every song |
| **Track** | The position on the album: 1, 2, 3 … |
| **Cover** | Add the album art and save it into the file |

Files without an album tag stay single songs. If a song is already in a Spotify playlist, changing its tags can break the match, so you may need to add it to the playlist again.

<br>

<a name="cover"></a>

<h2><img src="docs/fork/banner-cover.webp" alt="The whole app wears the cover" width="100%"></h2>

A soft gradient based on the current album cover fills the entire window and fades smoothly between songs. Black and grey covers stay neutral, colourful covers bring their colour. Prefer it plain? Turn it off in Settings.

<br>

<a name="more"></a>

<h2><img src="docs/fork/banner-more.webp" alt="More improvements" width="100%"></h2>

- 🔊 Volume stays put when switching between local and streamed songs
- 🔤 Futura as the interface font, with Jost as fallback
- 🖥️ Tabs at the top, a floating player and a layout made for vertical monitors too
- 🎤 A panel for the playing song, with its cover, lyrics and credits
- 📝 Your own lyrics for any song, from an LRC or text file
- 🖱️ Cleaner hover states and tidier long titles
- 🔄 Updates come from this fork’s own signed releases
- 🎵 Local files can be MP3, WAV, FLAC or M4A/MP4

<p align="center">
  <img src="docs/fork/artist.png" alt="An artist page in an upright window" width="600">
</p>

<br>

<a name="changes"></a>

<h2><img src="docs/fork/banner-changes.webp" alt="What changed and what’s next" width="100%"></h2>

As of 31 December 2026.

### ✅ Released

| Version | What changed |
| --- | --- |
| [1.2.0](https://github.com/Niveeyy/Vaultify/releases/tag/v1.2.0) | Your own songs in Spotify playlists, stronger cover colours, smoother long lists, and no NVIDIA overlay on Vaultify. Details below |
| [1.1.0](https://github.com/Niveeyy/Vaultify/releases/tag/v1.1.0) | Your own lyrics from a file, a Stream Deck plugin, and less memory use with local covers. Details below |
| [1.0.0](https://github.com/Niveeyy/Vaultify/releases/tag/v1.0.0) | New layout, your own artist profile, a panel for the playing song, a new logo, the changes from Spotifast 0.18.1 beta 3, and a first experimental Mac download. Details below |
| [0.18.102](https://github.com/Niveeyy/Vaultify/releases/tag/v0.18.102) | New name: Vaultify. Magenta login screen, credit to the original in the app, first experimental Linux build |
| [0.18.101](https://github.com/Niveeyy/Vaultify/releases/tag/v0.18.101) | Fork label in Settings, released to test automatic updates |
| [0.18.100](https://github.com/Niveeyy/Vaultify/releases/tag/v0.18.100) | Local albums, local music on artist pages, cover gradient, new interface font, Windows installer and updates from this fork |
| [fork-v0.1](https://github.com/Niveeyy/Vaultify/releases/tag/fork-v0.1) | Local files play inside your playlists, alongside Spotify Soloist |

**Fixed since the first version:**

- The volume no longer resets when switching between local and streamed songs.
- Automatic updates come from this fork, so the original app no longer replaces it.

### 📦 New in 1.2.0

- **Your own songs in Spotify playlists:** add local files, or whole local albums, to a Spotify playlist. They show up on your other devices, too, and play there once the same file is on that device. The audio is never uploaded ([#29](https://github.com/Niveeyy/Vaultify/pull/29)).
- **Stronger colours:** the gradient behind the app is as vivid as the cover, with more contrast ([#33](https://github.com/Niveeyy/Vaultify/pull/33)).
- **Smoother:** long lists and the library need less work while you scroll ([#30](https://github.com/Niveeyy/Vaultify/pull/30)).
- **NVIDIA overlay (Windows):** Vaultify asks once whether to keep it off the app, so that its FPS display stays with your game ([#31](https://github.com/Niveeyy/Vaultify/pull/31)).
- **Its own name:** the Mac app and the installers now say Vaultify instead of Spotifast ([#28](https://github.com/Niveeyy/Vaultify/pull/28)).

### 📦 New in 1.1.0

- **Your own lyrics:** add them to any song, local or from Spotify, from an `.lrc` or `.txt` file ([#23](https://github.com/Niveeyy/Vaultify/pull/23)).
- **Stream Deck plugin:** one key for pause, next song and starting over, with the cover on it, keys for volume, shuffle, repeat, likes and a sleep timer, and keys with pictures that start an artist or a playlist, your own artist profile included ([#22](https://github.com/Niveeyy/Vaultify/pull/22)). [How to install it](contrib/streamdeck/README.md).
- **Less memory:** large covers of local files are scaled down to the size they are shown at ([#24](https://github.com/Niveeyy/Vaultify/pull/24)).
- **Fixed:** a Spotify song's lyrics no longer stay on screen when a local file plays next ([#23](https://github.com/Niveeyy/Vaultify/pull/23)).

### 📦 New in 1.0.0

**New:**

- **New layout:** tabs at the top instead of the sidebar, a new Home, a floating player bar, redesigned album and search pages, and proper support for vertical monitors. `Ctrl+B` brings the sidebar back ([#6](https://github.com/Niveeyy/Vaultify/pull/6), [#12](https://github.com/Niveeyy/Vaultify/pull/12)).
- **Your own artist profile:** a page for the music you make, with your name, picture and songs. WAV files work now too ([#17](https://github.com/Niveeyy/Vaultify/pull/17)).
- **Now playing panel:** cover, lyrics and credits of the current song, beside the page ([#13](https://github.com/Niveeyy/Vaultify/pull/13)).
- **New logo:** a V made of music bars replaces the original app’s green play icon ([#8](https://github.com/Niveeyy/Vaultify/pull/8)).
- **Shuffle:** remembered separately for each playlist and album ([#9](https://github.com/Niveeyy/Vaultify/pull/9)).
- **Updates on Windows:** a copy that can’t update itself, such as one you built yourself, now offers to install the new version from inside the app instead of only linking to GitHub ([#16](https://github.com/Niveeyy/Vaultify/pull/16)).
- **From the original app:** a sleep timer, quick search with `Ctrl+K`, word-by-word lyrics, Indonesian and Vietnamese, and many playback fixes from [crmne/spotifast](https://github.com/crmne/spotifast) ([#10](https://github.com/Niveeyy/Vaultify/pull/10)).
- **macOS download:** a first build for Apple silicon and Intel. It is experimental ([#2](https://github.com/Niveeyy/Vaultify/pull/2)).

**Fixed:**

- **Visualizer:** with Soloist on, the option to turn off the one in the player bar is always there for local files. It used to be missing until you had streamed a song ([#15](https://github.com/Niveeyy/Vaultify/pull/15)).
- **Liked Songs:** songs liked in one go no longer show in the wrong order ([#14](https://github.com/Niveeyy/Vaultify/pull/14)).
- **Links:** help and download links in the app lead to this fork instead of the original app ([#4](https://github.com/Niveeyy/Vaultify/pull/4)).
- **Sidebar on German Macs:** the Library heading no longer disappears when it is too wide ([#7](https://github.com/Niveeyy/Vaultify/pull/7)).
- **Translations:** the fork credit is available in every language the app supports ([#3](https://github.com/Niveeyy/Vaultify/pull/3)).
- **Safer releases:** a release only goes out once all its checks pass and the Linux app has been started successfully ([#1](https://github.com/Niveeyy/Vaultify/pull/1)).

### 🗓️ Ideas for later

- **Full screen for vertical monitors:** a big cover with the lyrics below it.
- **Monthly recap:** what you listened to most, local files included.

<br>

<a name="start"></a>

<h2><img src="docs/fork/banner-start.webp" alt="Get started" width="100%"></h2>

1. Download the `.msi` from the [latest release](https://github.com/Niveeyy/Vaultify/releases/latest) and run it. The installer is not code-signed, so Windows SmartScreen may show a warning.
2. Create an app in the [Spotify developer dashboard](https://developer.spotify.com/dashboard) with the redirect URI `http://127.0.0.1:8989/login` and **Web API** ticked.
3. Paste its Client ID into Vaultify and sign in. Playback needs **Spotify Premium**.
4. Set up Spotify Soloist when asked.
5. Choose your local music folder in Settings.

### Linux and macOS

The [latest release](https://github.com/Niveeyy/Vaultify/releases/latest) also has builds for Linux and macOS. **They are experimental.** The Mac version has been tried by hand on one Mac so far, the Linux version not at all.

- **Linux x64:** an AppImage and a `.tar.gz`. The automatic tests run on Linux.
- **macOS:** a `.dmg` for Apple silicon and Intel. It is not notarized by Apple, so macOS blocks it at first. To open it anyway, go to **System Settings → Privacy & Security** and choose **Open Anyway**.
  - **Newer Macs with an Apple chip:** it works on a MacBook Neo, including signing in to Spotify. Other models should work too.
  - **Intel Macs:** not tested yet.

---

## ⚠️ Good to know

- This is a personal, experimental project, tried out by hand mainly on Windows. I may not update it or answer bug reports, so use it at your own risk.
- Local files you add to a Spotify playlist are listed on all your devices, but the audio is not uploaded. They play there once the same file, with the same tags, is on that device.
- The equalizer does not affect Soloist audio on Windows.

## 🛠️ Build from source

Only needed for development. On Windows this requires Rust, Git and the Visual Studio Build Tools.

```sh
git clone https://github.com/Niveeyy/Vaultify.git
cd Vaultify
cargo build --release --no-default-features --features soloist-native-audio
```

## ❤️ Credits and license

Vaultify is a fork of [Spotifast](https://github.com/crmne/spotifast), the work of [Carmine Paolino](https://github.com/crmne) and its contributors. This fork adds the features above, written with the help of AI tools. Licensed under the [MIT License](LICENSE). Not affiliated with Spotify.
