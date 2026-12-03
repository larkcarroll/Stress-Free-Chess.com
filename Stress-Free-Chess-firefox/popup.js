const api = globalThis.browser ?? globalThis.chrome;

api.storage.local.get(["enabled", "hideRatings"]).then((s) => {
  const values = {
    enabled: s.enabled !== false,
    hideRatings: s.hideRatings === true,
  };
  for (const [key, value] of Object.entries(values)) {
    const box = document.getElementById(key);
    box.checked = value;
    box.addEventListener("change", () =>
      api.storage.local.set({
        [key]: box.checked,
      }),
    );
  }
});
