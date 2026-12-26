// The settings of "start artist" and "start playlist": a list of the
// listener's own, and a field for any other link or name.

const WORDS = {
  en: {
    artist: { own: "Your artists", text: "Or a Spotify link or name", none: "Choose an artist" },
    playlist: { own: "Your playlists", text: "Or a Spotify link or name", none: "Choose a playlist" },
    hint: "In Spotify or Vaultify: Share, then copy the link, and paste it here.",
  },
  de: {
    artist: { own: "Deine Künstler", text: "Oder ein Spotify-Link oder Name", none: "Künstler wählen" },
    playlist: { own: "Deine Playlists", text: "Oder ein Spotify-Link oder Name", none: "Playlist wählen" },
    hint: "In Spotify oder Vaultify: Teilen, dann den Link kopieren und hier einfügen.",
  },
};

const get = (id) => document.getElementById(id);

window.connectElgatoStreamDeckSocket = (port, uuid, event, info, actionInfo) => {
  const language = JSON.parse(info).application.language;
  const { action, payload } = JSON.parse(actionInfo);
  const kind = action.split(".").pop();
  const words = WORDS[language] ?? WORDS.en;
  let settings = payload.settings ?? {};
  let entries = [];

  document.querySelector("label[for=entries]").textContent = words[kind].own;
  document.querySelector("label[for=text]").textContent = words[kind].text;
  get("hint").textContent = words.hint;
  get("text").value = settings.text ?? "";

  const socket = new WebSocket(`ws://127.0.0.1:${port}`);
  const tell = (name, body) => socket.send(JSON.stringify({ event: name, action, context: uuid, payload: body }));
  const save = (next) => {
    settings = next;
    tell("setSettings", settings);
  };

  const list = () => {
    const chosen = settings.uri && !entries.some(({ uri }) => uri === settings.uri);
    const all = chosen ? [{ name: settings.name, uri: settings.uri }, ...entries] : entries;
    get("own").hidden = !all.length;
    get("entries").replaceChildren(
      new Option(words[kind].none, ""),
      ...all.map(({ name, uri }) => new Option(name, uri)),
    );
    get("entries").value = settings.uri ?? "";
  };

  get("entries").addEventListener("change", ({ target }) => {
    get("text").value = "";
    save(target.value ? { uri: target.value, name: target.selectedOptions[0].text } : {});
  });
  get("text").addEventListener("change", ({ target }) => {
    const text = target.value.trim();
    // A link says nothing readable, so only a name goes on the key.
    save(text ? { text, name: /^(https?:|spotify:)/.test(text) ? "" : text } : {});
    list();
  });

  socket.addEventListener("open", () => {
    socket.send(JSON.stringify({ event, uuid }));
    tell("sendToPlugin", { want: "library" });
  });
  socket.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    if (message.event === "sendToPropertyInspector" && message.payload.entries) {
      entries = message.payload.entries;
      list();
    }
  });
  list();
};
