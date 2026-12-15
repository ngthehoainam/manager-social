// const form = document.getElementById('sync-form');
// const status = document.getElementById('status');
// const result = document.getElementById('result');
// window.managerSocial.onStatus((message) => {
//   status.textContent = message.stage === 'reading' ? `Đang đọc ${message.scope}` : message.stage === 'sending' ? `Đang gửi lô ${message.current}/${message.total}` : message.stage === 'complete' ? 'Hoàn tất' : 'Đang kiểm tra quyền';
// });
// form.addEventListener('submit', async (event) => {
//   event.preventDefault();
//   const values = new FormData(form);
//   status.textContent = 'Đang kết nối…';
//   result.textContent = '';
//   try {
//     const response = await window.managerSocial.runSync({ systemUrl: String(values.get('systemUrl')), connectionId: String(values.get('connectionId')), desktopToken: String(values.get('desktopToken')) });
//     result.textContent = JSON.stringify(response, null, 2);
//   } catch (error) {
//     status.textContent = error instanceof Error ? error.message : 'Đồng bộ thất bại';
//   }
// });
