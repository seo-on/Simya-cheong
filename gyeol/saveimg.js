/* 결과 화면을 이미지로 저장하는 공통 스크립트.
   각 페이지에서 <script src="saveimg.js" data-target=".card" data-name="심야청-등록증"></script> 처럼 넣는다.
   '복사' 버튼(#copy)이 생기면 그 옆에 '이미지로 저장' 버튼을 붙인다. */
{
  const me = document.currentScript;
  const SEL = me.dataset.target, NAME = me.dataset.name || '심야청';
  let lib = null;
  const load = () => lib || (lib = new Promise((ok, no) => {
    if (window.html2canvas) return ok();
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
    s.onload = ok; s.onerror = no; document.head.append(s);
  }));

  let data = null;
  const loadImgData = () => data || (data = new Promise(ok => {
    if (window.SIMYA_IMG) return ok();
    const s = document.createElement('script');
    s.src = me.src.replace(/saveimg\.js(\?.*)?$/, 'imgdata.js');
    s.onload = ok; s.onerror = ok; document.head.append(s);
  }));

  const css = document.createElement('style');
  css.textContent = `
  #saveimg{margin-left:0}
  .simg-bg{position:fixed;inset:0;z-index:99;background:rgba(0,0,0,.82);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:20px}
  .simg-bg img{max-width:min(520px,100%);max-height:72vh;border-radius:8px;box-shadow:0 10px 40px rgba(0,0,0,.6)}
  .simg-bg p{color:#eee;font-size:15px;text-align:center;margin:0;line-height:1.5}
  .simg-bg .row{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}`;
  document.head.append(css);

  async function shoot(btn) {
    const el = document.querySelector(SEL);
    if (!el) return;
    const old = btn.textContent; btn.disabled = true; btn.textContent = '이미지 만드는 중…';
    try {
      await load();
      await loadImgData();
      /* 사진을 미리 넣어 둔 데이터로 바꿔서, 파일로 열거나 Claude 화면에서도 사진이 빠지지 않게 한다 */
      const M = window.SIMYA_IMG || {};
      const imgs = [...el.querySelectorAll('img')];
      await Promise.all(imgs.map(i => {
        const k = i.getAttribute('src');
        if (!M[k]) return null;
        i.src = M[k];
        return i.decode ? i.decode().catch(() => {}) : null;
      }));
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      const bg = getComputedStyle(document.body).backgroundColor;
      const cv = await html2canvas(el, { backgroundColor: bg, scale: Math.min(3, Math.max(2, devicePixelRatio || 1)), useCORS: true, logging: false,
        onclone: d => { const s = d.createElement('style'); s.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}'; d.head.append(s); } });
      const url = cv.toDataURL('image/png');
      const file = `${NAME}.png`;
      /* Claude 뷰어 밖(직접 호스팅, 내 컴퓨터)에서는 바로 다운로드된다 */
      try { const a = document.createElement('a'); a.href = url; a.download = file; document.body.append(a); a.click(); a.remove(); } catch (e) {}
      /* 다운로드가 막힌 곳(Claude 뷰어, 일부 앱 내 브라우저)에서는 이미지를 띄워 길게 눌러 저장하게 한다 */
      const box = document.createElement('div'); box.className = 'simg-bg'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '저장할 이미지');
      box.innerHTML = `<img alt="결과 이미지" src="${url}"><p>다운로드가 안 되면 이미지를 길게 누르거나<br>오른쪽 클릭해서 저장해 주세요.</p><div class="row"><button class="btn" type="button">닫기</button></div>`;
      const close = () => { box.remove(); btn.focus(); };
      box.querySelector('button').onclick = close;
      box.addEventListener('click', e => { if (e.target === box) close(); });
      addEventListener('keydown', function k(e) { if (e.key === 'Escape') { close(); removeEventListener('keydown', k); } });
      document.body.append(box); box.querySelector('button').focus();
      btn.disabled = false; btn.textContent = old;
    } catch (e) {
      btn.disabled = false; btn.textContent = '실패했어요. 화면을 캡처해 주세요';
      setTimeout(() => { btn.textContent = old; }, 3000);
    }
  }

  function attach() {
    const copy = document.getElementById('copy');
    if (!copy || document.getElementById('saveimg')) return;
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'saveimg'; b.className = copy.className.replace(/\bdark\b/, '').trim() || 'btn';
    b.textContent = '이미지로 저장';
    b.onclick = () => shoot(b);
    copy.after(b);
  }
  new MutationObserver(attach).observe(document.body, { childList: true, subtree: true });
  attach();
}
