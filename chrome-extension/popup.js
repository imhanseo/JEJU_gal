const msg = document.getElementById('msg');

async function fill(toEnd) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !/^https:\/\/docs\.google\.com\/forms\/d\/e\//.test(tab.url || '')) {
    msg.textContent = '구글 폼 응답 페이지에서 눌러 주세요.';
    return;
  }
  try {
    const res = await chrome.tabs.sendMessage(tab.id, { type: 'gal-fill', toEnd });
    if (res.status === 'next') msg.textContent = `${res.filled}문항 채움 → 다음 페이지로 넘어가며 계속 채워요.`;
    else if (res.status === 'last') msg.textContent = `${res.filled}문항 채움. 마지막 페이지예요. 확인 후 [제출]을 누르세요.`;
    else msg.textContent = `${res.filled}문항 채웠어요.`;
  } catch (e) {
    msg.textContent = '페이지를 새로고침(F5)한 뒤 다시 눌러 주세요.';
  }
}

document.getElementById('page').addEventListener('click', () => fill(false));
document.getElementById('all').addEventListener('click', () => fill(true));
