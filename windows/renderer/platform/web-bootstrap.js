// The minimal web entry point starts before the full ES module graph. Import
// failures are otherwise invisible behind the original static boot message.
const overlay = document.getElementById('boot');
const line = document.getElementById('bootLine');
const bar = document.getElementById('bootBar');
line.textContent = 'Starting NeuroCause…';
bar.style.width = '5%';
let expired = false;
const timeout = setTimeout(() => {
  expired = true;
  showFailure('The application modules are taking too long to load. Check your connection and retry.');
}, 90000);
function showFailure(message) {
  line.textContent = message;
  overlay.classList.add('failed');
  if (!document.getElementById('bootRetry')) {
    const button = document.createElement('button');
    button.id = 'bootRetry'; button.type = 'button'; button.className = 'btn primary';
    button.textContent = 'Retry'; button.addEventListener('click', () => location.reload());
    overlay.append(button);
  }
}
import('../app.js').then(() => {
  clearTimeout(timeout);
  if (expired) { overlay.classList.remove('failed'); document.getElementById('bootRetry')?.remove(); }
}).catch((error) => {
  clearTimeout(timeout);
  console.error('NeuroCause bootstrap:', error);
  showFailure(`Could not load NeuroCause: ${error?.message ?? error}`);
});
