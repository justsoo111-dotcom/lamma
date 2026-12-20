// لمّة: يوصل الإضافة بموقع لمّة (حسابك والغرفة المفتوحة)
(() => {
  document.documentElement.dataset.lammaExt = chrome.runtime.getManifest().version;
  function readSession() {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!/^sb-.*-auth-token$|^lamma-\w+$/.test(k)) continue;
      try {
        const s = JSON.parse(localStorage.getItem(k));
        const tok = s?.access_token || s?.currentSession?.access_token;
        if (tok) return { token: tok, uid: s.user?.id || s.currentSession?.user?.id || '' };
      } catch { /* not a session */ }
    }
    return null;
  }
  let last = '';
  function push() {
    const s = readSession();
    if (s && s.token !== last) { last = s.token; chrome.storage.local.set(s); }
  }
  push();
  setInterval(push, 20000);
  window.addEventListener('storage', push);
  window.addEventListener('message', (e) => {
    if (e.source !== window || e.data?.lamma !== 'room') return;
    push();
    chrome.storage.local.set({ room: e.data.room || null });
  });
})();
