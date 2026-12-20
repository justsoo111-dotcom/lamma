// لمّة: التقديم داخل Netflix يصير من مشغّلهم نفسه (تغيير الوقت مباشرة يعطّل Netflix)
window.addEventListener('message', (e) => {
  if (e.source !== window || e.data?.lamma !== 'seek') return;
  try {
    const vp = window.netflix.appContext.state.playerApp.getAPI().videoPlayer;
    vp.getVideoPlayerBySessionId(vp.getAllPlayerSessionIds()[0]).seek(Math.round(e.data.t * 1000));
  } catch {
    const v = document.querySelector('video');
    if (v) v.currentTime = e.data.t;
  }
});
