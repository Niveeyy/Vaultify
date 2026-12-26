// The settings of every action, on one page that shows the fields the
// selected action has.

const WORDS = {
  en: {
    artist: "Your artists",
    playlist: "Your playlists",
    none: "Choose one",
    text: "Spotify link or name",
    shuffle: "Shuffle",
    asLast: "As last time",
    on: "Always shuffled",
    off: "Always in order",
    step: "Step in percent",
    minutes: "Minutes",
    turn: "Turning the dial",
    volume: "Changes the volume",
    skip: "Changes the song",
    link: "In Spotify or Vaultify: Share, then copy the link, and paste it here.",
    taps: "One tap: play or pause\nTwo taps: next song\nThree taps: song from the start",
    timer: "Pauses the music when the time is up. Press again to stop the timer.",
  },
  de: {
    artist: "Deine Künstler",
    playlist: "Deine Playlists",
    none: "Bitte wählen",
    text: "Spotify-Link oder Name",
    shuffle: "Zufällige Wiedergabe",
    asLast: "Wie beim letzten Mal",
    on: "Immer zufällig",
    off: "Immer der Reihe nach",
    step: "Schritt in Prozent",
    minutes: "Minuten",
    turn: "Drehen am Regler",
    volume: "Ändert die Lautstärke",
    skip: "Wechselt den Song",
    link: "In Spotify oder Vaultify: Teilen, dann den Link kopieren und hier einfügen.",
    taps: "Einmal tippen: Wiedergabe oder Pause\nZweimal tippen: nächster Song\nDreimal tippen: Song von vorn",
    timer: "Pausiert die Musik, wenn die Zeit um ist. Nochmal drücken stoppt den Timer.",
  },
};

window.connectElgatoStreamDeckSocket = (port, uuid, event, info, actionInfo) => {
  const words = WORDS[JSON.parse(info).application.language] ?? WORDS.en;
  const { action, payload } = JSON.parse(actionInfo);
  const kind = action.split(".").pop();
  const form = document.querySelector("form");
  const hint = document.querySelector("p");
  let settings = payload.settings ?? {};
  let entries = [];

  const socket = new WebSocket(`ws://127.0.0.1:${port}`);
  const tell = (name, body) => socket.send(JSON.stringify({ event: name, action, context: uuid, payload: body }));
  const save = (changes) => {
    settings = { ...settings, ...changes };
    tell("setSettings", settings);
  };

  /** Adds a labelled field and calls `change` with its new value. */
  const field = (name, input, change) => {
    const label = document.createElement("label");
    label.htmlFor = input.id = name;
    label.textContent = words[name];
    input.addEventListener("change", () => change(input));
    form.append(label, input);
    return input;
  };
  const choice = (name, options, value, change) => {
    const select = document.createElement("select");
    select.append(...options.map(([key, text]) => new Option(text, key)));
    select.value = value;
    return field(name, select, change);
  };
  const number = (name, normal, max) => {
    const input = Object.assign(document.createElement("input"), { type: "number", min: 1, max, step: 1 });
    input.value = settings.step ?? normal;
    return field(name, input, () => {
      input.value = Math.min(max, Math.max(1, Math.round(Number(input.value)) || normal));
      save({ step: Number(input.value) });
    });
  };

  let own;
  const list = () => {
    const away = settings.uri && !entries.some(({ uri }) => uri === settings.uri);
    const all = away ? [{ name: settings.name, uri: settings.uri }, ...entries] : entries;
    own.hidden = own.previousSibling.hidden = !all.length;
    own.replaceChildren(new Option(words.none, ""), ...all.map(({ name, uri }) => new Option(name, uri)));
    own.value = settings.uri ?? "";
  };

  form.addEventListener("submit", (submit) => submit.preventDefault());
  switch (kind) {
    case "play-pause":
      hint.textContent = words.taps;
      break;
    case "volume-up":
    case "volume-down":
      number("step", 5, 50);
      break;
    case "sleep":
      number("minutes", 30, 600);
      hint.textContent = words.timer;
      break;
    case "volume":
      choice("turn", [["volume", words.volume], ["skip", words.skip]], settings.turn ?? "volume", ({ value }) => save({ turn: value }));
      number("step", 2, 50);
      hint.textContent = words.taps;
      break;
    case "artist":
    case "playlist": {
      const text = Object.assign(document.createElement("input"), { type: "text", maxLength: 200, spellcheck: false });
      own = choice(kind, [], "", ({ value, selectedOptions }) => {
        text.value = "";
        save({ uri: value, name: value ? selectedOptions[0].text : "", text: "" });
      });
      field("text", text, () => {
        const typed = text.value.trim();
        // A link is no name; the plugin asks Spotify for it.
        save({ uri: "", name: /^(https?:|spotify:)/.test(typed) ? "" : typed, text: typed });
        list();
      });
      text.value = settings.text ?? "";
      const modes = [["", words.asLast], ["on", words.on], ["off", words.off]];
      choice("shuffle", modes, settings.shuffle ?? "", ({ value }) => save({ shuffle: value }));
      hint.textContent = words.link;
      list();
      break;
    }
  }

  socket.addEventListener("open", () => {
    socket.send(JSON.stringify({ event, uuid }));
    if (own) tell("sendToPlugin", { want: "library" });
  });
  socket.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    if (own && message.event === "sendToPropertyInspector" && message.payload.entries) {
      entries = message.payload.entries;
      list();
    }
  });
};
