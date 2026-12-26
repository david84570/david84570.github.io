// 名相小考：答對給武學點、答錯不扣分並顯示正解與出處
const $ = (id) => document.getElementById(id);

export function createQuiz() {
  const root = $('quiz');
  const qEl = $('quiz-q');
  const choicesEl = $('quiz-choices');
  const resultEl = $('quiz-result');

  return {
    get open() { return !root.classList.contains('hidden'); },

    /** 顯示一題，回傳 { correct } */
    show(item) {
      return new Promise((resolve) => {
        root.classList.remove('hidden');
        qEl.textContent = item.q;
        resultEl.classList.add('hidden');
        resultEl.innerHTML = '';
        choicesEl.innerHTML = '';
        let answered = false;
        item.choices.forEach((text, i) => {
          const b = document.createElement('button');
          b.className = 'quiz-choice';
          b.textContent = text;
          b.addEventListener('pointerdown', () => {
            if (answered) return;
            answered = true;
            const correct = i === item.answer;
            b.classList.add(correct ? 'right' : 'wrong');
            choicesEl.children[item.answer]?.classList.add('right');
            resultEl.classList.remove('hidden');
            resultEl.innerHTML = `
              <div>${correct ? '答對了，武學點 +1' : '不扣分——記下這一條：'}</div>
              <div style="margin-top:6px">${item.explain || ''}</div>
              ${item.source ? `<div class="src" style="margin-top:4px">出處：${item.source}</div>` : ''}
            `;
            const go = document.createElement('button');
            go.className = 'quiz-choice go';
            go.style.textAlign = 'center';
            go.textContent = '繼 續';
            go.addEventListener('pointerdown', () => {
              root.classList.add('hidden');
              resolve({ correct });
            });
            resultEl.appendChild(go);
          });
          choicesEl.appendChild(b);
        });
      });
    },
  };
}
