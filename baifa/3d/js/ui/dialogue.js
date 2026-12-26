// 對話：上下黑邊、底部漸層壓暗、金色名字置中、逐字浮現、選項右側豎排 pill
const $ = (id) => document.getElementById(id);

export function createDialogue() {
  const root = $('dialogue');
  const nameEl = $('dlg-name');
  const textEl = $('dlg-text');
  const nextEl = $('dlg-next');

  // 上下黑邊
  const barTop = document.createElement('div');
  const barBot = document.createElement('div');
  for (const [el, pos] of [[barTop, 'top'], [barBot, 'bottom']]) {
    el.style.cssText = `position:absolute;left:0;right:0;${pos}:0;height:0;background:#06090a;transition:height 400ms cubic-bezier(0.16,1,0.3,1);`;
    root.appendChild(el);
  }
  // 選項容器（右側豎排）
  const optBox = document.createElement('div');
  optBox.style.cssText = `position:absolute;right:4%;bottom:170px;display:flex;flex-direction:column;gap:10px;align-items:flex-end;`;
  root.appendChild(optBox);

  let typing = null;
  let advance = null;

  root.addEventListener('pointerdown', () => { advance?.(); });
  window.addEventListener('keydown', (e) => {
    if ((e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') && !root.classList.contains('hidden')) {
      e.preventDefault();
      advance?.();
    }
  });

  function typewrite(text) {
    return new Promise((resolve) => {
      let i = 0;
      textEl.textContent = '';
      nextEl.style.visibility = 'hidden';
      let done = false;
      typing = setInterval(() => {
        i++;
        textEl.textContent = text.slice(0, i);
        if (i >= text.length) finish();
      }, 28);
      const finish = () => {
        if (done) return;
        done = true;
        clearInterval(typing);
        textEl.textContent = text;
        nextEl.style.visibility = 'visible';
        advance = () => { advance = null; resolve(); };
      };
      advance = finish; // 打字中點擊＝直接顯示全文
    });
  }

  return {
    get open() { return !root.classList.contains('hidden'); },

    /** lines 逐句；options（可選）在最後一句後出現，回傳選中的 value */
    async show({ name, lines, options = null }) {
      root.classList.remove('hidden');
      requestAnimationFrame(() => {
        barTop.style.height = '9%';
        barBot.style.height = '9%';
      });
      nameEl.textContent = name;
      for (const line of lines) {
        await typewrite(line);
      }
      let picked = null;
      if (options && options.length) {
        picked = await new Promise((resolve) => {
          optBox.innerHTML = '';
          for (const opt of options) {
            const b = document.createElement('button');
            b.textContent = opt.label;
            b.style.cssText = `
              font-family: var(--font-ui); font-size: 15px; letter-spacing: 0.08em;
              color: #2a3438; background: rgba(245,234,211,0.92);
              border: none; border-radius: 999px; padding: 10px 22px;
              cursor: pointer; box-shadow: 0 2px 10px rgba(0,0,0,0.35);
            `;
            b.addEventListener('pointerdown', (e) => {
              e.stopPropagation();
              optBox.innerHTML = '';
              resolve(opt.value);
            });
            optBox.appendChild(b);
          }
        });
      }
      barTop.style.height = '0';
      barBot.style.height = '0';
      root.classList.add('hidden');
      return picked;
    },
  };
}
