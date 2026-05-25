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
// DASHBOARD & CLIENT MANAGEMENT
// ============================================
function initDashboard() {
  // --- Sidebar & Mobile Nav ---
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

  // --- Date & Welcome ---
  const welcomeDate = document.getElementById('welcome-date');
  if (welcomeDate) {
    const d = new Date();
    welcomeDate.textContent = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }

  // --- Helper: Read File as Base64 ---
  function readAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = error => reject(error);
      reader.readAsDataURL(file);
    });
  }

  // --- State Management ---
  let clients = JSON.parse(localStorage.getItem('collab_clients')) || [];
  let notifications = JSON.parse(localStorage.getItem('collab_notifs')) || [];
  let members = JSON.parse(localStorage.getItem('collab_members')) || [];

  function saveState() {
    localStorage.setItem('collab_clients', JSON.stringify(clients));
    localStorage.setItem('collab_notifs', JSON.stringify(notifications));
    updateDashboard();
  }

  function saveMembers() {
    localStorage.setItem('collab_members', JSON.stringify(members));
    updateDashboard();
  }

  // Update Status based on dates
  function getStatus(start, end, forceDelivered) {
    if (forceDelivered) return 'delivered';
    const now = new Date();
    now.setHours(0,0,0,0);
    const endDate = new Date(end);
    if (endDate < now) return 'delayed';
    return 'ongoing';
  }

  function generateId() { return Math.random().toString(36).substr(2, 9); }

  function addNotification(title, desc, type = 'info') {
    notifications.unshift({ id: generateId(), title, desc, type, time: new Date().toISOString() });
    if (notifications.length > 20) notifications.pop();
  }

  // --- Views Navigation ---
  window.switchView = function(viewId) {
    document.querySelectorAll('.dash-view').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.sidebar-item').forEach(i => i.classList.remove('active'));
    
    const targetView = document.getElementById('view-' + viewId);
    const targetNav = document.querySelector(`.sidebar-item[data-view="${viewId}"]`);
    
    if (targetView) targetView.classList.add('active');
    if (targetNav) {
      targetNav.classList.add('active');
      const titleEl = document.getElementById('page-title');
      if (titleEl) titleEl.textContent = targetNav.querySelector('span').textContent;
    }
    
    if (window.innerWidth <= 768 && sidebar) {
      sidebar.classList.remove('open');
      overlay.classList.remove('visible');
    }
  };

  document.querySelectorAll('.sidebar-item[data-view]').forEach(item => {
    item.addEventListener('click', () => switchView(item.dataset.view));
  });

  document.getElementById('signout-btn')?.addEventListener('click', () => navigateTo('index.html'));

  // --- Add/Edit Client Modal ---
  const modal = document.getElementById('client-modal');
  const addBtn = document.getElementById('add-client-btn');
  const closeBtn = document.getElementById('modal-close');
  const cancelBtn = document.getElementById('modal-cancel');
  const form = document.getElementById('client-form');
  
  function openModal(editId = null) {
    form.reset();
    document.getElementById('files-preview').innerHTML = '';
    
    if (editId) {
      const c = clients.find(x => x.id === editId);
      if (c) {
        document.getElementById('modal-title').textContent = 'Edit Client';
        document.getElementById('edit-id').value = c.id;
        document.getElementById('f-name').value = c.name;
        document.getElementById('f-phone').value = c.phone || '';
        document.getElementById('f-email').value = c.email || '';
        document.getElementById('f-address').value = c.address || '';
        document.getElementById('f-category').value = c.category;
        document.getElementById('f-start').value = c.start;
        document.getElementById('f-end').value = c.end;
        document.getElementById('f-price').value = c.price;
        document.getElementById('f-currency').value = c.currency;
        document.getElementById('f-domain').value = c.domain || '';
        document.getElementById('f-domain-expiry').value = c.domainExpiry || '';
        document.getElementById('f-notes').value = c.notes || '';
        
        if (c.files && c.files.length) {
          document.getElementById('files-preview').innerHTML = c.files.map(f => `<span class="file-tag">📎 ${f}</span>`).join('');
        }
      }
    } else {
      document.getElementById('modal-title').textContent = 'Add New Client';
      document.getElementById('edit-id').value = '';
      
      const today = new Date().toISOString().split('T')[0];
      document.getElementById('f-start').value = today;
      const nextMonth = new Date();
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      document.getElementById('f-end').value = nextMonth.toISOString().split('T')[0];
    }
    modal.classList.add('active');
  }

  window.openModal = openModal; // Fix global binding

  function closeModal() { modal.classList.remove('active'); }
  addBtn?.addEventListener('click', () => openModal());
  closeBtn?.addEventListener('click', closeModal);
  cancelBtn?.addEventListener('click', closeModal);
  
  form?.addEventListener('submit', async e => {
    e.preventDefault();
    const id = document.getElementById('edit-id').value || generateId();
    const isNew = !document.getElementById('edit-id').value;
    
    // Handle Logo Upload (Base64)
    const logoInput = document.getElementById('f-logo');
    let logoData = null;
    if (logoInput && logoInput.files.length > 0) {
      try {
        logoData = await readAsBase64(logoInput.files[0]);
      } catch (err) {
        console.error("Error reading logo:", err);
      }
    } else if (!isNew) {
      const existing = clients.find(c => c.id === id);
      if (existing && existing.logo) logoData = existing.logo;
    }

    // Handle Fake File Uploads for Demo
    const fileInput = document.getElementById('f-files');
    let files = [];
    if (fileInput.files.length > 0) {
      files = Array.from(fileInput.files).map(f => f.name);
    } else if (!isNew) {
      const existing = clients.find(c => c.id === id);
      if (existing && existing.files) files = existing.files;
    }

    const clientData = {
      id,
      name: document.getElementById('f-name').value,
      phone: document.getElementById('f-phone').value,
      email: document.getElementById('f-email').value,
      address: document.getElementById('f-address').value,
      category: document.getElementById('f-category').value,
      start: document.getElementById('f-start').value,
      end: document.getElementById('f-end').value,
      price: document.getElementById('f-price').value,
      currency: document.getElementById('f-currency').value,
      domain: document.getElementById('f-domain').value,
      domainExpiry: document.getElementById('f-domain-expiry').value,
      notes: document.getElementById('f-notes').value,
      logo: logoData,
      files,
      delivered: isNew ? false : (clients.find(c => c.id === id)?.delivered || false)
    };

    if (isNew) {
      clients.push(clientData);
      addNotification('New Client Added', `${clientData.name} onboarded for ${clientData.category}.`, 'success');
    } else {
      const idx = clients.findIndex(c => c.id === id);
      if (idx !== -1) clients[idx] = clientData;
      addNotification('Client Updated', `${clientData.name} profile updated.`, 'info');
    }

    saveState();
    closeModal();
  });

  // --- Delete Client ---
  window.deleteClient = function(id, e) {
    if (e) e.stopPropagation();
    if (confirm("Are you sure you want to delete this client profile? All project progress and history will be permanently deleted.")) {
      const idx = clients.findIndex(c => c.id === id);
      if (idx !== -1) {
        const name = clients[idx].name;
        clients.splice(idx, 1);
        addNotification('Client Deleted', `${name} has been removed.`, 'warn');
        saveState();
      }
    }
  };

  // --- Deliver Modal ---
  let deliverId = null;
  const deliverModal = document.getElementById('deliver-modal');
  
  window.openDeliver = function(id, e) {
    if (e) e.stopPropagation();
    deliverId = id;
    const c = clients.find(x => x.id === id);
    if (c) {
      document.getElementById('deliver-client-name').textContent = c.name + ' - ' + c.category;
      deliverModal.classList.add('active');
    }
  };
  
  function closeDeliver() { deliverModal.classList.remove('active'); deliverId = null; }
  document.getElementById('deliver-close')?.addEventListener('click', closeDeliver);
  document.getElementById('deliver-cancel')?.addEventListener('click', closeDeliver);
  document.getElementById('deliver-confirm')?.addEventListener('click', () => {
    if (deliverId) {
      const c = clients.find(x => x.id === deliverId);
      if (c) {
        c.delivered = true;
        addNotification('Project Delivered', `Successfully delivered ${c.category} to ${c.name}.`, 'success');
        saveState();
      }
    }
    closeDeliver();
  });

  // --- Detail Modal ---
  const detailModal = document.getElementById('detail-modal');
  document.getElementById('detail-close')?.addEventListener('click', () => detailModal.classList.remove('active'));

  window.openDetail = function(id) {
    const c = clients.find(x => x.id === id);
    if (!c) return;
    
    document.getElementById('detail-title').textContent = c.name;
    const status = getStatus(c.start, c.end, c.delivered);
    const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: c.currency });
    const initial = c.name.charAt(0).toUpperCase();
    const logoHtml = c.logo ? `<img src="${c.logo}" alt="${c.name}" style="width:100%;height:100%;object-fit:cover;" />` : initial;
    
    const html = `
      <div class="client-card-top" style="margin-bottom:32px;">
        <div class="client-logo" style="width:64px;height:64px;font-size:24px;">${logoHtml}</div>
        <div class="client-info">
          <div class="client-name" style="font-size:24px;">${c.name}</div>
          <div class="client-category" style="margin-bottom:8px;">${c.category}</div>
          <div><span class="status-pill ${status}"><span class="status-dot"></span>${status.charAt(0).toUpperCase() + status.slice(1)}</span></div>
        </div>
      </div>
      
      <div class="detail-section">
        <div class="detail-section-title">Contact & Info</div>
        <div class="detail-grid">
          <div class="detail-item"><div class="detail-label">Email</div><div class="detail-value">${c.email}</div></div>
          <div class="detail-item"><div class="detail-label">Phone</div><div class="detail-value">${c.phone || '-'}</div></div>
          <div class="detail-item"><div class="detail-label">Address</div><div class="detail-value">${c.address || '-'}</div></div>
        </div>
      </div>
      
      <div class="detail-section">
        <div class="detail-section-title">Project Details</div>
        <div class="detail-grid">
          <div class="detail-item"><div class="detail-label">Timeline</div><div class="detail-value">${c.start} to ${c.end}</div></div>
          <div class="detail-item"><div class="detail-label">Price</div><div class="detail-value" style="font-family:var(--font-display);font-weight:700;">${formatter.format(c.price)}</div></div>
          ${c.domain ? `<div class="detail-item"><div class="detail-label">Domain</div><div class="detail-value">${c.domain}</div></div>` : ''}
          ${c.domainExpiry ? `<div class="detail-item"><div class="detail-label">Domain Expiry</div><div class="detail-value">${c.domainExpiry}</div></div>` : ''}
        </div>
      </div>
      
      ${c.notes ? `
      <div class="detail-section">
        <div class="detail-section-title">Notes</div>
        <div class="detail-notes">${c.notes}</div>
      </div>` : ''}
      
      ${c.files && c.files.length ? `
      <div class="detail-section">
        <div class="detail-section-title">Files & Assets</div>
        <div class="detail-files">
          ${c.files.map(f => `<div class="detail-file">📎 ${f}</div>`).join('')}
        </div>
      </div>` : ''}
    `;
    
    document.getElementById('detail-body').innerHTML = html;
    detailModal.classList.add('active');
  };

  // --- CSV Export (Excel download) ---
  document.getElementById('download-clients-btn')?.addEventListener('click', () => {
    if (clients.length === 0) {
      alert("No client details to download.");
      return;
    }
    
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Client Name,Email,Phone,Address,Category,Price,Currency,Start Date,Deadline,Domain,Domain Expiry,Status,Notes\n";
    
    clients.forEach(c => {
      const status = getStatus(c.start, c.end, c.delivered);
      const row = [
        `"${c.name.replace(/"/g, '""')}"`,
        `"${c.email.replace(/"/g, '""')}"`,
        `"${(c.phone || '').replace(/"/g, '""')}"`,
        `"${(c.address || '').replace(/"/g, '""')}"`,
        `"${c.category.replace(/"/g, '""')}"`,
        c.price,
        c.currency,
        c.start,
        c.end,
        `"${(c.domain || '').replace(/"/g, '""')}"`,
        `"${(c.domainExpiry || '').replace(/"/g, '""')}"`,
        status,
        `"${(c.notes || '').replace(/"/g, '""')}"`
      ].join(",");
      csvContent += row + "\n";
    });
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "CollabLab_Clients_Report.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  });

  // --- Members Directory Management ---
  const toggleMemberBtn = document.getElementById('toggle-add-member');
  const memberForm = document.getElementById('member-form');
  const cancelMemberBtn = document.getElementById('cancel-member');
  
  toggleMemberBtn?.addEventListener('click', () => {
    const isHidden = memberForm.style.display === 'none';
    memberForm.style.display = isHidden ? 'block' : 'none';
    toggleMemberBtn.textContent = isHidden ? 'Cancel' : '+ Add Member';
  });
  
  cancelMemberBtn?.addEventListener('click', () => {
    memberForm.reset();
    memberForm.style.display = 'none';
    if (toggleMemberBtn) toggleMemberBtn.textContent = '+ Add Member';
  });
  
  memberForm?.addEventListener('submit', async e => {
    e.preventDefault();
    const name = document.getElementById('m-name').value;
    const role = document.getElementById('m-role').value;
    const email = document.getElementById('m-email').value;
    const phone = document.getElementById('m-phone').value;
    
    // Avatar Upload (Base64)
    const avatarInput = document.getElementById('m-avatar');
    let avatarData = null;
    if (avatarInput && avatarInput.files.length > 0) {
      try {
        avatarData = await readAsBase64(avatarInput.files[0]);
      } catch (err) {
        console.error("Error reading avatar:", err);
      }
    }
    
    const member = { id: generateId(), name, role, email, phone, avatar: avatarData };
    members.push(member);
    addNotification('Team Member Onboarded', `${name} joined your company roster as ${role}.`, 'success');
    
    saveMembers();
    memberForm.reset();
    memberForm.style.display = 'none';
    if (toggleMemberBtn) toggleMemberBtn.textContent = '+ Add Member';
  });
  
  window.deleteMember = function(id) {
    if (confirm("Are you sure you want to remove this team member?")) {
      const idx = members.findIndex(m => m.id === id);
      if (idx !== -1) {
        const name = members[idx].name;
        members.splice(idx, 1);
        addNotification('Member Removed', `${name} has been removed.`, 'warn');
        saveMembers();
      }
    }
  };

  // --- Render Functions ---
  function updateDashboard() {
    renderOverview();
    renderClients();
    renderDomains();
    renderNotifications();
    renderMembers();
    renderAnalytics();
  }

  function renderOverview() {
    let ongoing = 0, delayed = 0, delivered = 0;
    
    clients.forEach(c => {
      const s = getStatus(c.start, c.end, c.delivered);
      if (s === 'ongoing') ongoing++;
      else if (s === 'delayed') delayed++;
      else if (s === 'delivered') delivered++;
    });
    
    document.getElementById('m-total').textContent = clients.length;
    document.getElementById('m-ongoing').textContent = ongoing;
    document.getElementById('m-delayed').textContent = delayed;
    document.getElementById('m-delivered').textContent = delivered;
    
    const summaryEl = document.getElementById('welcome-summary');
    if (summaryEl) summaryEl.textContent = `${clients.length} total clients · ${ongoing} active projects`;
    
    const badge = document.getElementById('client-count-badge');
    if (badge) badge.textContent = clients.length;

    const recentList = document.getElementById('recent-clients-list');
    if (recentList) {
      if (clients.length === 0) {
        recentList.innerHTML = '<div class="empty-state-small">No clients yet. Click "+ Add Client" to get started.</div>';
      } else {
        const recent = [...clients].reverse().slice(0, 5);
        recentList.innerHTML = recent.map(c => {
          const s = getStatus(c.start, c.end, c.delivered);
          let dot = 'white';
          if (s === 'ongoing') dot = 'green';
          else if (s === 'delayed') dot = 'danger';
          else dot = 'dim';
          
          return `
            <div class="activity-item" onclick="openDetail('${c.id}')" style="cursor:pointer;">
              <div class="activity-dot ${dot}"></div>
              <div class="activity-text">
                <div class="activity-title">${c.name}</div>
                <div class="activity-desc">${c.category}</div>
              </div>
              <div class="activity-time">${s}</div>
            </div>
          `;
        }).join('');
      }
    }
  }

  function renderClients() {
    const grid = document.getElementById('clients-grid');
    if (!grid) return;
    
    const search = document.getElementById('client-search')?.value.toLowerCase() || '';
    const statusFilter = document.getElementById('filter-status')?.value || 'all';
    const catFilter = document.getElementById('filter-category')?.value || 'all';
    
    let filtered = clients.filter(c => {
      const s = getStatus(c.start, c.end, c.delivered);
      const matchSearch = c.name.toLowerCase().includes(search) || (c.domain && c.domain.toLowerCase().includes(search));
      const matchStatus = statusFilter === 'all' || statusFilter === s;
      const matchCat = catFilter === 'all' || catFilter === c.category;
      return matchSearch && matchStatus && matchCat;
    });
    
    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">👥</div>
          <div class="empty-title">No clients found</div>
          <div class="empty-desc">Try adjusting your search or filter.</div>
        </div>
      `;
      return;
    }
    
    grid.innerHTML = filtered.map(c => {
      const s = getStatus(c.start, c.end, c.delivered);
      const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: c.currency });
      const initial = c.name.charAt(0).toUpperCase();
      const logoHtml = c.logo ? `<img src="${c.logo}" alt="${c.name}" style="width:100%;height:100%;object-fit:cover;" />` : initial;
      
      return `
        <div class="client-card" onclick="openDetail('${c.id}')">
          <div class="client-card-top">
            <div class="client-logo">${logoHtml}</div>
            <div class="client-info">
              <div class="client-name">${c.name}</div>
              <div class="client-brand">${c.email}</div>
            </div>
            <div style="display:flex;gap:6px;">
              <div class="client-edit-btn" onclick="event.stopPropagation(); openModal('${c.id}')" title="Edit">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125" /></svg>
              </div>
              <div class="client-edit-btn" onclick="deleteClient('${c.id}', event)" title="Delete" style="color:var(--red);border-color:rgba(248,113,113,0.2);background:rgba(248,113,113,0.05);">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" /></svg>
              </div>
            </div>
          </div>
          
          <div class="client-category">${c.category}</div>
          
          <div class="client-meta">
            <div class="client-price">${formatter.format(c.price)}</div>
            <span class="status-pill ${s}"><span class="status-dot"></span>${s.charAt(0).toUpperCase() + s.slice(1)}</span>
          </div>
          <div class="client-dates" style="margin-bottom:14px;">Deadline: ${c.end}</div>
          
          <div class="client-card-footer">
            <div class="client-dates">${c.domain ? '🌐 ' + c.domain : ''}</div>
            <button class="btn-deliver" onclick="openDeliver('${c.id}', event)" ${c.delivered ? 'disabled' : ''}>
              ${c.delivered ? 'Delivered' : 'Mark Delivered'}
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderDomains() {
    const list = document.getElementById('domains-list');
    if (!list) return;
    
    const domains = clients.filter(c => c.domain).sort((a, b) => new Date(a.domainExpiry) - new Date(b.domainExpiry));
    
    if (domains.length === 0) {
      list.innerHTML = '<div class="empty-state-small">No domains tracked yet. Add a domain when creating a client.</div>';
      return;
    }
    
    const now = new Date();
    now.setHours(0,0,0,0);
    
    list.innerHTML = `
      <div class="domain-head">
        <div>Domain</div><div>Client</div><div>Expiry Date</div><div>Status</div>
      </div>
    ` + domains.map(c => {
      let statClass = 'ok';
      let statText = 'Active';
      
      if (c.domainExpiry) {
        const exp = new Date(c.domainExpiry);
        exp.setHours(0,0,0,0);
        const diff = Math.ceil((exp - now) / (1000 * 60 * 60 * 24));
        
        if (diff < 0) { statClass = 'expired'; statText = 'Expired'; }
        else if (diff <= 30) { statClass = 'expiring'; statText = `Expiring in ${diff}d`; }
      }
      
      return `
        <div class="domain-row" onclick="openDetail('${c.id}')" style="cursor:pointer;">
          <div class="domain-name">${c.domain}</div>
          <div class="domain-client">${c.name}</div>
          <div class="domain-expiry">${c.domainExpiry || 'Not set'}</div>
          <div class="domain-expiry ${statClass}">${statText}</div>
        </div>
      `;
    }).join('');
  }

  function renderNotifications() {
    const list = document.getElementById('notif-list');
    const dot = document.getElementById('notif-dot');
    if (!list) return;
    
    if (notifications.length > 0 && dot) dot.style.display = 'block';
    
    if (notifications.length === 0) {
      list.innerHTML = '<div class="empty-state-small">No notifications</div>';
      return;
    }
    
    list.innerHTML = notifications.map(n => {
      let icon = 'ℹ️';
      let c = 'white';
      if (n.type === 'success') { icon = '✅'; c = 'green'; }
      if (n.type === 'warn') { icon = '⚠️'; c = 'warn'; }
      
      const time = new Date(n.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      
      return `
        <div class="notif-item">
          <div class="notif-item-icon ${c}">${icon}</div>
          <div class="notif-item-text">
            <div class="notif-item-title">${n.title}</div>
            <div class="notif-item-desc">${n.desc}</div>
          </div>
          <div class="activity-time">${time}</div>
        </div>
      `;
    }).join('');
  }

  function renderMembers() {
    const grid = document.getElementById('members-grid');
    if (!grid) return;
    
    const badge = document.getElementById('member-count-badge');
    if (badge) badge.textContent = members.length;
    
    if (members.length === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">👥</div>
          <div class="empty-title">No company members yet</div>
          <div class="empty-desc">Click "+ Add Member" above to onboard your staff.</div>
        </div>
      `;
      return;
    }
    
    grid.innerHTML = members.map(m => {
      const initial = m.name.charAt(0).toUpperCase();
      const avatarHtml = m.avatar ? `<img src="${m.avatar}" alt="${m.name}" style="width:100%;height:100%;object-fit:cover;" />` : initial;
      
      return `
        <div class="client-card">
          <div class="client-card-top" style="margin-bottom:12px;">
            <div class="client-logo">${avatarHtml}</div>
            <div class="client-info">
              <div class="client-name">${m.name}</div>
              <div class="client-brand">${m.email}</div>
            </div>
            <div class="client-edit-btn" onclick="deleteMember('${m.id}')" title="Delete" style="color:var(--red);border-color:rgba(248,113,113,0.2);background:rgba(248,113,113,0.05);">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" /></svg>
            </div>
          </div>
          <div class="client-category" style="margin-bottom:0;">${m.role}</div>
          <div class="client-dates" style="margin-top:8px;">${m.phone || 'No phone number'}</div>
        </div>
      `;
    }).join('');
  }

  function renderAnalytics() {
    const revEl = document.getElementById('a-revenue');
    const avgEl = document.getElementById('a-avg-deal');
    const delivEl = document.getElementById('a-delivery-rate');
    const delayEl = document.getElementById('a-delay-rate');
    
    if (!revEl) return;
    
    let totalINR = 0;
    let ongoingCount = 0;
    let delayedCount = 0;
    let deliveredCount = 0;
    const catCounts = {};
    
    clients.forEach(c => {
      const status = getStatus(c.start, c.end, c.delivered);
      const price = parseFloat(c.price) || 0;
      
      // Standardize to INR aggregate values
      let converted = price;
      if (c.currency === 'USD') converted = price * 83;
      else if (c.currency === 'EUR') converted = price * 90;
      else if (c.currency === 'GBP') converted = price * 105;
      
      totalINR += converted;
      
      if (status === 'ongoing') ongoingCount++;
      else if (status === 'delayed') delayedCount++;
      else if (status === 'delivered') deliveredCount++;
      
      catCounts[c.category] = (catCounts[c.category] || 0) + 1;
    });
    
    const totalClients = clients.length;
    const avgDeal = totalClients > 0 ? (totalINR / totalClients) : 0;
    const deliveryRate = totalClients > 0 ? Math.round((deliveredCount / totalClients) * 100) : 0;
    const delayRate = totalClients > 0 ? Math.round((delayedCount / totalClients) * 100) : 0;
    
    const formatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
    revEl.textContent = formatter.format(totalINR);
    avgEl.textContent = formatter.format(avgDeal);
    delivEl.textContent = deliveryRate + '%';
    delayEl.textContent = delayRate + '%';
    
    // Category Breakdown Bars
    const catChart = document.getElementById('analytics-categories-chart');
    if (catChart) {
      if (totalClients === 0) {
        catChart.innerHTML = '<div style="color:var(--text-muted);font-size:13px;text-align:center;padding:20px;">No project data yet.</div>';
      } else {
        catChart.innerHTML = Object.entries(catCounts).map(([cat, count]) => {
          const pct = Math.round((count / totalClients) * 100);
          return `
            <div style="margin-bottom: 16px;">
               <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text-dim);margin-bottom:6px;">
                 <span>${cat}</span>
                 <span style="font-family:var(--font-mono);">${count} (${pct}%)</span>
               </div>
               <div style="width:100%;height:6px;background:rgba(255,255,255,0.05);border-radius:3px;overflow:hidden;">
                 <div style="width:${pct}%;height:100%;background:var(--green);border-radius:3px;"></div>
               </div>
            </div>
          `;
        }).join('');
      }
    }
    
    // Growth Bar Chart
    const growthChart = document.getElementById('analytics-growth-chart');
    if (growthChart) {
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const counts = Array(12).fill(0);
      
      clients.forEach(c => {
        if (c.start) {
          const m = new Date(c.start).getMonth();
          counts[m]++;
        }
      });
      
      const max = Math.max(...counts, 1);
      
      growthChart.innerHTML = months.map((m, idx) => {
        const heightPct = Math.round((counts[idx] / max) * 100);
        return `
          <div style="display:flex;flex-direction:column;align-items:center;flex:1;">
            <div style="font-size:10px;font-family:var(--font-mono);color:var(--text-muted);margin-bottom:4px;">${counts[idx] > 0 ? counts[idx] : ''}</div>
            <div style="width:100%;height:${heightPct}px;min-height:${counts[idx] > 0 ? '4px' : '0'};background:${idx === new Date().getMonth() ? 'var(--green)' : 'rgba(255,255,255,0.1)'};border-radius:2px 2px 0 0;"></div>
            <div style="font-size:10px;color:var(--text-muted);margin-top:6px;font-family:var(--font-mono);">${m}</div>
          </div>
        `;
      }).join('');
    }
  }

  // --- Notifications Toggle ---
  const notifBtn = document.getElementById('notif-btn');
  const notifPanel = document.getElementById('notif-panel');
  notifBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    notifPanel.classList.toggle('active');
    const dot = document.getElementById('notif-dot');
    if (dot) dot.style.display = 'none'; // mark read
  });
  document.addEventListener('click', (e) => {
    if (notifPanel && !notifPanel.contains(e.target) && !notifBtn.contains(e.target)) {
      notifPanel.classList.remove('active');
    }
  });

  // --- Search & Filter Events ---
  document.getElementById('client-search')?.addEventListener('input', renderClients);
  document.getElementById('filter-status')?.addEventListener('change', renderClients);
  document.getElementById('filter-category')?.addEventListener('change', renderClients);

  // Initialize
  updateDashboard();
}