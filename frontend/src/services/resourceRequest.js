// One owner per route/request. Cleanup prevents even a non-cooperative transport
// from publishing an old response after navigation or unmount.
export function startResourceRequest({ key, catalog, load, onState }) {
  const controller = new AbortController();
  let active = true;
  onState({ key, status: "loading" });
  Promise.resolve().then(() => load(catalog, controller.signal, key)).then(
    (data) => { if (active) onState({ key, status: "ready", data }); },
    (error) => { if (active && error?.name !== "AbortError") onState({ key, status: "error", error }); },
  );
  return () => { active = false; controller.abort(); };
}
