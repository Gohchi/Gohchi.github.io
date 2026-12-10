(function () {
  const button = document.getElementById('share');
  const toast = document.getElementById('toast');
  const shareData = {
    title: document.title,
    text: 'Gohchi\'s links',
    url: location.origin + location.pathname
  };
  let toastTimer;

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 2000);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareData.url);
      showToast('Link copied');
    } catch {
      window.prompt('Copy this link:', shareData.url);
    }
  }

  button.addEventListener('click', async () => {
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (error) {
        // AbortError means the user closed the share sheet.
        if (error.name !== 'AbortError') copyLink();
      }
      return;
    }
    copyLink();
  });
})();
