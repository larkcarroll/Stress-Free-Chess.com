const api = globalThis.browser ?? globalThis.chrome;

const action = api.action ?? api.browserAction;

async function botNamesOn() {
  const { enabled: enabled = true } = await api.storage.local.get("enabled");
  return enabled !== false;
}

function showState(on) {
  action.setBadgeText({
    text: on ? "" : "off",
  });
  action.setBadgeBackgroundColor({
    color: "#777",
  });
}

api.commands.onCommand.addListener(async (cmd) => {
  if (cmd === "toggle-hide")
    await api.storage.local.set({
      enabled: !(await botNamesOn()),
    });
});

api.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && "enabled" in changes) showState(changes.enabled.newValue !== false);
});

botNamesOn().then(showState);
