/* ============================================
   co//ab.lab — App JavaScript
   ============================================ */

// ---- Page Transition ----
function navigateTo(url) {
  const overlay = document.createElement('div');
  overlay.style.cssText = `
    position:fixed;inset:0;background:#050505;z-index:9999;
    transform:scaleY(0);transform-origin:bottom;
    transition:transform 0.35s cubic-bezier(0.4,0,0.2,1);
  `;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => {
    overlay.style.transform = 'scaleY(1)';
    setTimeout(() => { window.location.href = url; }, 350);
  });
}

// Intercept internal links
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-nav]').forEach(el => {
    el.addEventListener('click', e => {
      e.preventDefault();
      navigateTo(el.getAttribute('data-nav'));
    });
  });

  // Fade in on load
  document.body.style.opacity = '0';
  document.body.style.transition = 'opacity 0.4s ease';
  requestAnimationFrame(() => { document.body.style.opacity = '1'; });

  // Scroll reveal
  initScrollReveal();

  // Init page-specific logic
  const page = document.body.dataset.page;
  if (page === 'home') initHome();
  if (page === 'signin') initSignIn();
  if (page === 'signup') initSignUp();
  if (page === 'dashboard') initDashboard();
});

// ---- Scroll Reveal ----
function initScrollReveal() {
  const els = document.querySelectorAll('.reveal');
  const obs = new IntersectionObserver(entries => {
    entries.forEach((e, i) => {
      if (e.isIntersecting) {
        setTimeout(() => e.target.classList.add('visible'), i * 80);
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.1 });
  els.forEach(el => obs.observe(el));
}

// ============================================
// DOT MATRIX CANVAS BACKGROUND
// ============================================
function initDotCanvas(canvasId, options = {}) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const opts = {
    dotSize: options.dotSize || 3,
    gridSize: options.gridSize || 20,
    color: options.color || [255, 255, 255],
    speed: options.speed || 3,
    reverse: options.reverse || false,
    onComplete: options.onComplete || null,
    ...options
  };

  let W, H, dots = [], startTime = null, animId;

  function resize() {
    W = canvas.width = canvas.offsetWidth;
    H = canvas.height = canvas.offsetHeight;
    buildDots();
  }

  function buildDots() {
    dots = [];
    const cols = Math.ceil(W / opts.gridSize) + 1;
    const rows = Math.ceil(H / opts.gridSize) + 1;
    const cx = W / 2 / opts.gridSize;
    const cy = H / 2 / opts.gridSize;
    const maxDist = Math.sqrt(cx * cx + cy * cy);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const dx = c - cx, dy = r - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const rand = pseudoRand(c * 100 + r);
        const timingIntro = dist * 0.01 + rand * 0.15;
        const timingOutro = (maxDist - dist) * 0.02 + pseudoRand(c * 100 + r + 42) * 0.2;
        const opacityIdx = Math.floor(pseudoRand(c * 17 + r * 31) * 10);
        const opacities = [0.3,0.3,0.3,0.5,0.5,0.5,0.8,0.8,0.8,1.0];
        dots.push({
          x: c * opts.gridSize,
          y: r * opts.gridSize,
          timing: opts.reverse ? timingOutro : timingIntro,
          baseOpacity: opacities[opacityIdx],
          rand
        });
      }
    }
  }

  function pseudoRand(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function draw(ts) {
    if (!startTime) startTime = ts;
    const elapsed = (ts - startTime) / 1000;
    const t = elapsed * opts.speed * 0.05;

    ctx.clearRect(0, 0, W, H);

    let allDone = true;
    for (const dot of dots) {
      let opacity;
      if (opts.reverse) {
        opacity = dot.timing > t ? dot.baseOpacity : 0;
        if (dot.timing > t) allDone = false;
      } else {
        opacity = t > dot.timing ? dot.baseOpacity : 0;
        if (t <= dot.timing) allDone = false;
      }

      if (opacity > 0) {
        const [r, g, b] = opts.color;
        ctx.fillStyle = `rgba(${r},${g},${b},${opacity})`;
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, opts.dotSize / 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    animId = requestAnimationFrame(draw);
  }

  window.addEventListener('resize', resize);
  resize();
  animId = requestAnimationFrame(draw);

  return {
    stop() { cancelAnimationFrame(animId); },
    restart() {
      startTime = null;
      opts.reverse = false;
    },
    setReverse(val) {
      opts.reverse = val;
      startTime = null;
    }
  };
}

// ============================================
// HOME PAGE
// ============================================
function initHome() {
  initDotCanvas('dotCanvas', { dotSize: 3, gridSize: 22, speed: 3 });

  // Animated counter
  document.querySelectorAll('.stat-value[data-count]').forEach(el => {
    const target = parseInt(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    let start = 0;
    const duration = 1500;
    const stepTime = 16;
    const steps = duration / stepTime;
    const increment = target / steps;
    const timer = setInterval(() => {
      start = Math.min(start + increment, target);
      el.textContent = (start >= 1000 ? (start / 1000).toFixed(1) + 'k' : Math.floor(start)) + suffix;
      if (start >= target) {
        el.textContent = (target >= 1000 ? (target / 1000).toFixed(1) + 'k' : target) + suffix;
        clearInterval(timer);
      }
    }, stepTime);
  });
}

// ============================================
// SIGN IN PAGE
// ============================================
function initSignIn() {
  let dotAnim = initDotCanvas('dotCanvas', { dotSize: 5, gridSize: 22, speed: 3 });

  const steps = {
    email: document.getElementById('step-email'),
    code: document.getElementById('step-code'),
    success: document.getElementById('step-success'),
  };
  let currentStep = 'email';

  function showStep(next, direction = 'right') {
    const current = steps[currentStep];
    const target = steps[next];

    current.style.opacity = '0';
    current.style.transform = direction === 'right' ? 'translateX(-40px)' : 'translateX(40px)';
    current.style.transition = 'opacity 0.35s ease, transform 0.35s ease';

    setTimeout(() => {
      current.style.display = 'none';
      current.style.opacity = '';
      current.style.transform = '';
      current.style.transition = '';

      target.style.display = 'block';
      target.style.opacity = '0';
      target.style.transform = direction === 'right' ? 'translateX(40px)' : 'translateX(-40px)';
      target.style.transition = 'none';

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          target.style.transition = 'opacity 0.35s ease, transform 0.35s ease';
          target.style.opacity = '1';
          target.style.transform = 'translateX(0)';
        });
      });

      currentStep = next;
    }, 350);
  }

  // Email form
  const emailForm = document.getElementById('email-form');
  const emailInput = document.getElementById('email-input');
  if (emailForm) {
    emailForm.addEventListener('submit', e => {
      e.preventDefault();
      if (emailInput.value && emailInput.value.includes('@')) {
        showStep('code', 'right');
        setTimeout(() => {
          document.querySelector('.otp-input') && document.querySelector('.otp-input').focus();
        }, 450);
      }
    });
  }

  // OTP inputs
  const otpInputs = document.querySelectorAll('.otp-input');
  otpInputs.forEach((input, i) => {
    input.addEventListener('input', () => {
      if (input.value && i < otpInputs.length - 1) {
        otpInputs[i + 1].focus();
      }
      updateOtpPlaceholders();
      checkOtpComplete();
    });
    input.addEventListener('keydown', e => {
      if (e.key === 'Backspace' && !input.value && i > 0) {
        otpInputs[i - 1].focus();
      }
    });
    input.addEventListener('paste', e => {
      e.preventDefault();
      const text = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '');
      [...text].slice(0, 6).forEach((ch, j) => {
        if (otpInputs[i + j]) otpInputs[i + j].value = ch;
      });
      updateOtpPlaceholders();
      checkOtpComplete();
    });
  });

  function updateOtpPlaceholders() {
    otpInputs.forEach((input, i) => {
      const ph = input.nextElementSibling;
      if (ph && ph.classList.contains('otp-placeholder')) {
        ph.style.opacity = input.value ? '0' : '1';
      }
    });
  }

  function checkOtpComplete() {
    const vals = [...otpInputs].map(i => i.value);
    const complete = vals.every(v => v.length === 1);
    const continueBtn = document.getElementById('otp-continue');
    if (continueBtn) {
      continueBtn.disabled = !complete;
      continueBtn.style.background = complete ? '#fff' : '';
      continueBtn.style.color = complete ? '#000' : '';
    }
    if (complete) {
      triggerSuccess();
    }
  }

  function triggerSuccess() {
    if (dotAnim) dotAnim.setReverse(true);
    setTimeout(() => {
      showStep('success', 'right');
    }, 1800);
  }

  // Back button
  const backBtn = document.getElementById('otp-back');
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      showStep('email', 'left');
      otpInputs.forEach(i => i.value = '');
      updateOtpPlaceholders();
      if (dotAnim) dotAnim.setReverse(false);
    });
  }

  // Continue from success
  const continueBtn = document.getElementById('success-continue');
  if (continueBtn) {
    continueBtn.addEventListener('click', () => navigateTo('dashboard.html'));
  }
}

// ============================================
// SIGN UP PAGE
// ============================================
function initSignUp() {
  initDotCanvas('dotCanvas', { dotSize: 5, gridSize: 22, speed: 3 });

  const steps = ['step-name', 'step-email-pw', 'step-success'];
  let current = 0;

  const stepDots = document.querySelectorAll('.step-dot');

  function showStep(idx, dir = 'right') {
    const from = document.getElementById(steps[current]);
    const to = document.getElementById(steps[idx]);
    if (!from || !to) return;

    from.style.opacity = '0';
    from.style.transform = dir === 'right' ? 'translateX(-40px)' : 'translateX(40px)';
    from.style.transition = 'opacity 0.35s ease, transform 0.35s ease';

    setTimeout(() => {
      from.style.display = 'none';
      from.style.opacity = '';
      from.style.transform = '';
      from.style.transition = '';

      to.style.display = 'block';
      to.style.opacity = '0';
      to.style.transform = dir === 'right' ? 'translateX(40px)' : 'translateX(-40px)';
      to.style.transition = 'none';

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          to.style.transition = 'opacity 0.35s ease, transform 0.35s ease';
          to.style.opacity = '1';
          to.style.transform = 'translateX(0)';
        });
      });

      current = idx;
      updateDots();
    }, 350);
  }

  function updateDots() {
    stepDots.forEach((dot, i) => {
      dot.classList.remove('active', 'done');
      if (i < current) dot.classList.add('done');
      if (i === current) dot.classList.add('active');
    });
  }

  updateDots();

  // Step 1: Name
  const nameNext = document.getElementById('name-next');
  const nameInput = document.getElementById('name-input');
  if (nameNext) {
    nameNext.addEventListener('click', () => {
      if (nameInput && nameInput.value.trim().length > 1) {
        showStep(1, 'right');
      } else {
        shakeInput(nameInput);
      }
    });
  }

  // Step 2: Email + Password
  const signupForm = document.getElementById('signup-form');
  if (signupForm) {
    signupForm.addEventListener('submit', e => {
      e.preventDefault();
      const email = document.getElementById('signup-email').value;
      const pass = document.getElementById('signup-pass').value;
      const confirm = document.getElementById('signup-confirm').value;
      let valid = true;

      if (!email.includes('@')) {
        showValidation('email-msg', 'Invalid email address', 'error');
        valid = false;
      } else {
        showValidation('email-msg', '', '');
      }

      if (pass.length < 8) {
        showValidation('pass-msg', 'Password must be at least 8 characters', 'error');
        valid = false;
      } else {
        showValidation('pass-msg', '', '');
      }

      if (pass !== confirm) {
        showValidation('confirm-msg', 'Passwords do not match', 'error');
        valid = false;
      } else if (pass.length >= 8) {
        showValidation('confirm-msg', 'Passwords match', 'success');
      }

      if (valid) showStep(2, 'right');
    });
  }

  // Back button
  const backBtn = document.getElementById('signup-back');
  if (backBtn) backBtn.addEventListener('click', () => showStep(0, 'left'));

  // Password toggle
  document.querySelectorAll('.input-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = btn.previousElementSibling;
      input.type = input.type === 'password' ? 'text' : 'password';
      btn.innerHTML = input.type === 'password'
        ? `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" style="width:15px;height:15px"><path stroke-linecap="round" stroke-linejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" /><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>`
        : `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" style="width:15px;height:15px"><path stroke-linecap="round" stroke-linejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" /></svg>`;
    });
  });

  // Go to dashboard from success
  const goBtn = document.getElementById('go-dashboard');
  if (goBtn) goBtn.addEventListener('click', () => navigateTo('dashboard.html'));
}

function showValidation(id, msg, type) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = msg;
  el.className = 'validation-msg ' + type;
}

function shakeInput(input) {
  if (!input) return;
  input.style.animation = 'none';
  requestAnimationFrame(() => {
    input.style.animation = 'shake 0.4s ease';
  });
}

// Add shake keyframe dynamically
const shakeStyle = document.createElement('style');
shakeStyle.textContent = `
@keyframes shake {
  0%,100% { transform: translateX(0); }
  25% { transform: translateX(-6px); }
  75% { transform: translateX(6px); }
}`;
document.head.appendChild(shakeStyle);

// ============================================
// DASHBOARD
// ============================================
function initDashboard() {
  // Sidebar toggle
  const toggle = document.getElementById('sidebar-toggle');
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');

  if (toggle) {
    toggle.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      overlay.classList.toggle('visible');
    });
  }
  if (overlay) {
    overlay.addEventListener('click', () => {
      sidebar.classList.remove('open');
      overlay.classList.remove('visible');
    });
  }

  // Sidebar nav items
  document.querySelectorAll('.sidebar-item').forEach(item => {
    item.addEventListener('click', () => {
      document.querySelectorAll('.sidebar-item').forEach(i => i.classList.remove('active'));
      item.classList.add('active');
      const title = item.querySelector('span') ? item.querySelector('span').textContent : '';
      const titleEl = document.getElementById('page-title');
      if (titleEl) titleEl.textContent = title;
    });
  });

  // Animate progress bars
  setTimeout(() => {
    document.querySelectorAll('.progress-bar-fill').forEach(bar => {
      const target = bar.dataset.width || '50';
      bar.style.width = target + '%';
    });
  }, 400);

  // Animate chart bars on scroll
  const chartObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.querySelectorAll('.chart-bar').forEach((bar, i) => {
          bar.style.animationDelay = (i * 0.05) + 's';
        });
      }
    });
  });
  document.querySelectorAll('.chart-bars').forEach(el => chartObs.observe(el));

  // Metric counter animations
  document.querySelectorAll('.metric-value[data-count]').forEach(el => {
    const target = parseFloat(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    const prefix = el.dataset.prefix || '';
    let start = 0;
    const duration = 1200;
    const step = 16;
    const steps = duration / step;
    const inc = target / steps;
    const timer = setInterval(() => {
      start = Math.min(start + inc, target);
      const val = target % 1 !== 0 ? start.toFixed(1) : Math.floor(start);
      el.textContent = prefix + val + suffix;
      if (start >= target) {
        el.textContent = prefix + (target % 1 !== 0 ? target.toFixed(1) : target) + suffix;
        clearInterval(timer);
      }
    }, step);
  });
}