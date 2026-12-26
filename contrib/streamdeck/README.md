# Vaultify for Stream Deck

Keys and dials for the Vaultify running on the same computer. It needs Stream
Deck 7.1 or later on Windows 10 or later. macOS is supported but has not been
tried.

| Action | What it does |
| --- | --- |
| **Play/Pause** | One tap plays or pauses, two go to the next song, three start the song over. Shows the cover |
| **Next**, **Previous** | Changes the song; Previous starts it over unless it has only just begun |
| **Volume up**, **Volume down** | 5 percent a press, or the step you set; hold to keep going |
| **Mute** | Mutes, or brings the sound back |
| **Multimedia** | For the dials of Stream Deck +: turn for the volume or, if you choose so, the song. Press like the Play/Pause key, touch to mute |
| **Shuffle** | Turns shuffle on or off |
| **Repeat** | Off, everything, or one song (shown as **1**) |
| **Like** | Adds the song to Liked Songs, or takes it out |
| **Sleep timer** | Pauses the music after 30 minutes, or the time you set. Press again to stop it |
| **Start artist**, **Start playlist** | Plays the one chosen in the key's settings, always shuffled or in order if you like, and shows its picture |

## Install

Download `vaultify.streamDeckPlugin` from the
[latest release](https://github.com/Niveeyy/spotifast/releases/latest) and
double-click it. The actions are listed under **Vaultify** in Stream Deck.

For **Start artist** and **Start playlist**, choose one of your own in the
key's settings, your own artist profiles included, or paste a Spotify link or
type a name. A name means your own playlist or artist first, then the best
match on Spotify. Vaultify 1.0.0 does not offer the list, the pictures of
artists and playlists set by name, or the covers of local songs yet.

For a link that is not in your library, the plugin asks Spotify's public link
preview (`open.spotify.com/oembed`) for the name and picture. Nothing else
leaves your computer, apart from loading the pictures themselves.

A key shows a warning triangle when Vaultify is not running.

## Working on it

The plugin is plain JavaScript without dependencies and has no build step.
It reaches Vaultify the way the `spotifast` command does
(`src/single_instance.rs`), and Stream Deck over its
[WebSocket API](https://docs.elgato.com/streamdeck/sdk/references/websocket/plugin/).

```sh
node --test contrib/streamdeck/test/plugin.test.js
bash contrib/streamdeck/package.sh vaultify.streamDeckPlugin
```
