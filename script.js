// Draw trend chart on canvas
document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('trendChart');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;

  function drawChart() {
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;
    const padding = { top: 20, right: 20, bottom: 40, left: 50 };
    const chartW = w - padding.left - padding.right;
    const chartH = h - padding.top - padding.bottom;

    // Data points (exponential growth curve)
    const labels = ['Jan 5', 'Jan 12', 'Jan 19', 'Jan 26', 'Feb 2', 'Feb 9', 'Feb 16', 'Feb 23', 'Mar 2', 'Mar 9', 'Mar 23'];
    const data = [200, 400, 800, 1500, 3000, 5000, 10000, 20000, 35000, 55000, 70000];
    const maxVal = 80000;

    // Grid lines
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 0.5;
    const gridSteps = [0, 10000, 20000, 30000, 40000, 50000, 60000, 70000];
    gridSteps.forEach(val => {
      const y = padding.top + chartH - (val / maxVal) * chartH;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(w - padding.right, y);
      ctx.stroke();

      // Y-axis labels
      ctx.fillStyle = '#9ca3af';
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(val >= 1000 ? (val / 1000) + 'k' : val, padding.left - 8, y + 3);
    });

    // X-axis labels
    ctx.fillStyle = '#9ca3af';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    labels.forEach((label, i) => {
      const x = padding.left + (i / (labels.length - 1)) * chartW;
      if (i % 2 === 0) {
        ctx.fillText(label, x, h - padding.bottom + 20);
      }
    });

    // Area fill
    const gradient = ctx.createLinearGradient(0, padding.top, 0, padding.top + chartH);
    gradient.addColorStop(0, 'rgba(249, 115, 22, 0.3)');
    gradient.addColorStop(1, 'rgba(249, 115, 22, 0.02)');

    ctx.beginPath();
    ctx.moveTo(padding.left, padding.top + chartH);
    data.forEach((val, i) => {
      const x = padding.left + (i / (data.length - 1)) * chartW;
      const y = padding.top + chartH - (val / maxVal) * chartH;
      if (i === 0) ctx.lineTo(x, y);
      else {
        const prevX = padding.left + ((i - 1) / (data.length - 1)) * chartW;
        const prevY = padding.top + chartH - (data[i - 1] / maxVal) * chartH;
        const cpX = (prevX + x) / 2;
        ctx.bezierCurveTo(cpX, prevY, cpX, y, x, y);
      }
    });
    ctx.lineTo(padding.left + chartW, padding.top + chartH);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // Line
    ctx.beginPath();
    data.forEach((val, i) => {
      const x = padding.left + (i / (data.length - 1)) * chartW;
      const y = padding.top + chartH - (val / maxVal) * chartH;
      if (i === 0) ctx.moveTo(x, y);
      else {
        const prevX = padding.left + ((i - 1) / (data.length - 1)) * chartW;
        const prevY = padding.top + chartH - (data[i - 1] / maxVal) * chartH;
        const cpX = (prevX + x) / 2;
        ctx.bezierCurveTo(cpX, prevY, cpX, y, x, y);
      }
    });
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  drawChart();
  window.addEventListener('resize', () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawChart();
  });

  // FAQ toggle
  document.querySelectorAll('.faq-question').forEach(q => {
    q.addEventListener('click', () => {
      const item = q.closest('.faq-item');
      item.classList.toggle('open');
      const toggle = q.querySelector('.faq-toggle');
      toggle.textContent = item.classList.contains('open') ? '{-}' : '{+}';
    });
  });

  // Close banner
  const closeBanner = document.querySelector('.close-banner');
  if (closeBanner) {
    closeBanner.addEventListener('click', () => {
      document.querySelector('.manus-banner').style.display = 'none';
    });
  }
});
