# Vaultify for Stream Deck

Keys and dials for the Vaultify running on the same computer. It needs Stream
Deck 7.1 or later on Windows 10 or later. macOS is supported but has not been
tried.

| Action | What it does |
| --- | --- |
| **Play/Pause** | Plays or pauses, and shows the cover of the song |
| **Volume up**, **Volume down** | 5 points a press; hold to keep going |
| **Mute** | Mutes, or brings the sound back |
| **Volume dial** | For Stream Deck +: turn for the volume, press to mute, tap to play or pause |
| **Repeat** | Off, everything, or one song (shown as **1**) |
| **Start artist**, **Start playlist** | Plays the one chosen in the key's settings |

## Install

Download `vaultify.streamDeckPlugin` from the
[latest release](https://github.com/Niveeyy/spotifast/releases/latest) and
double-click it. The actions are listed under **Vaultify** in Stream Deck.

For **Start artist** and **Start playlist**, choose one of your own in the
key's settings, your own artist profiles included, or paste a Spotify link or
type a name. A name means your own playlist or artist first, then the best
match on Spotify. Vaultify 1.0.0 does not offer the list or the covers of
local songs yet; links and names work with it.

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
