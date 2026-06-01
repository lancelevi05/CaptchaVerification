


// Demo credentials
const VALID_USER = 'adminkyle';
const VALID_PASS = 'admin123';

const RECAPTCHA_SITE_KEY = '6Ld91gYtAAAAAK74jM5zVrAvs1SKcPuGmCG8FvWO';

let attempts = 0;
const MAX_BEFORE_CAPTCHA = 2;
const MAX_ATTEMPTS = 3;
const LOCKOUT_DURATION = 3; // 3 minutes in seconds
let captchaSolved = false;
let captchaPending = false;
let recaptchaToken = '';
let recaptchaWidgetId = null;
let recaptchaReady = false;
let lockoutTimer = null;
let isLockedOut = false;

  function setLockout() {
    const lockedUntil = Date.now() + (LOCKOUT_DURATION * 1000);
    localStorage.setItem('loginLockout', JSON.stringify({ lockedUntil }));
    isLockedOut = true;
    startCountdown();
  }

  function isCurrentlyLockedOut() {
    const stored = localStorage.getItem('loginLockout');
    if (!stored) return false;
    const { lockedUntil } = JSON.parse(stored);
    const now = Date.now();
    if (now >= lockedUntil) {
      localStorage.removeItem('loginLockout');
      return false;
    }
    return true;
  }

  function getRemainingTime() {
    const stored = localStorage.getItem('loginLockout');
    if (!stored) return 0;
    const { lockedUntil } = JSON.parse(stored);
    const remaining = Math.max(0, lockedUntil - Date.now());
    return Math.ceil(remaining / 1000);
  }

  function startCountdown() {
    // Replace button with timer only
    const buttonContainer = document.getElementById('buttonContainer');
    buttonContainer.innerHTML = '<div class="btn btn-timer" id="timerBtn">0:00</div>';

    // Clear any existing timer
    if (lockoutTimer) clearInterval(lockoutTimer);

    // Update timer every second
    lockoutTimer = setInterval(() => {
      const remaining = getRemainingTime();
      if (remaining <= 0) {
        clearInterval(lockoutTimer);
        resetLogin();
      } else {
        const mins = Math.floor(remaining / 60);
        const secs = remaining % 60;
        const timerDisplay = document.getElementById('timerBtn');
        if (timerDisplay) {
          timerDisplay.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
        }
        document.title = `Account locked (${mins}:${secs.toString().padStart(2, '0')}) \u2014 SecureLogin`;
      }
    }, 1000);

    // Initial update
    const remaining = getRemainingTime();
    const mins = Math.floor(remaining / 60);
    const secs = remaining % 60;
    const timerBtn = document.getElementById('timerBtn');
    if (timerBtn) {
      timerBtn.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
    }
  }

  function resetLogin() {
    // Clear lockout state
    localStorage.removeItem('loginLockout');
    isLockedOut = false;
    if (lockoutTimer) clearInterval(lockoutTimer);

    // Reset form
    attempts = 0;
    captchaSolved = false;
    captchaPending = false;
    recaptchaToken = '';
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';

    // Restore button
    const buttonContainer = document.getElementById('buttonContainer');
    buttonContainer.innerHTML = '<button class="btn btn-primary" id="loginBtn" onclick="attemptLogin()">Sign In</button>';
    document.getElementById('loginBtn').disabled = false;

    // Hide attempt meter
    document.getElementById('attemptMeter').classList.remove('show');
    document.getElementById('meterFill').style.width = '0%';
    document.getElementById('attemptCount').textContent = '0 / 3';

    hideCaptchaOverlay();
    resetRecaptchaWidget();
    hideMsg();

    // Show success message
    showMsg('warn', '✓', 'You may sign in again.');
    document.title = 'SecureLogin \u2014 Verification Portal';
  }

  function resetRecaptchaWidget() {
    const errorEl = document.getElementById('captchaError');
    if (errorEl) errorEl.textContent = '';

    if (recaptchaWidgetId !== null && typeof grecaptcha !== 'undefined') {
      grecaptcha.reset(recaptchaWidgetId);
      return;
    }

    captchaPending = false;
  }

  function renderRecaptchaWidget() {
    const widgetMount = document.getElementById('recaptchaWidget');
    if (!widgetMount || typeof grecaptcha === 'undefined') {
      captchaPending = true;
      return false;
    }

    if (recaptchaWidgetId === null) {
      recaptchaWidgetId = grecaptcha.render(widgetMount, {
        sitekey: RECAPTCHA_SITE_KEY,
        theme: 'dark',
        callback: onRecaptchaSuccess,
        'expired-callback': onRecaptchaExpired,
        'error-callback': onRecaptchaError,
      });
    } else {
      grecaptcha.reset(recaptchaWidgetId);
    }

    captchaPending = false;
    return true;
  }

  function showCaptchaOverlay() {
    const overlay = document.getElementById('captchaOverlay');
    const errorEl = document.getElementById('captchaError');
    const loginBtn = document.getElementById('loginBtn');

    captchaSolved = false;
    captchaPending = true;
    recaptchaToken = '';

    if (errorEl) errorEl.textContent = '';
    if (loginBtn) loginBtn.disabled = true;

    overlay.classList.add('show');

    window.requestAnimationFrame(() => {
      if (!renderRecaptchaWidget()) {
        captchaPending = true;
      }
    });
  }

  function hideCaptchaOverlay() {
    const overlay = document.getElementById('captchaOverlay');
    overlay.classList.remove('show');
  }

  function onRecaptchaLoad() {
    recaptchaReady = true;

    if (captchaPending || document.getElementById('captchaOverlay').classList.contains('show')) {
      renderRecaptchaWidget();
    }
  }

  function onRecaptchaSuccess(token) {
    recaptchaToken = token || '';
    captchaSolved = true;
    captchaPending = false;

    hideCaptchaOverlay();
    document.getElementById('loginBtn').disabled = false;

    showMsg('warn', '✓', 'reCAPTCHA passed — you may now login.');

    const btn = document.getElementById('loginBtn');
    btn.style.boxShadow = '0 0 0 3px rgba(79,255,176,0.3)';
    setTimeout(() => { btn.style.boxShadow = ''; }, 1000);
  }

  function onRecaptchaExpired() {
    captchaSolved = false;
    recaptchaToken = '';

    const errorEl = document.getElementById('captchaError');
    if (errorEl) errorEl.textContent = 'reCAPTCHA expired. Please complete it again.';

    if (recaptchaWidgetId !== null && typeof grecaptcha !== 'undefined') {
      grecaptcha.reset(recaptchaWidgetId);
    }
  }

  function onRecaptchaError() {
    const errorEl = document.getElementById('captchaError');
    if (errorEl) errorEl.textContent = 'reCAPTCHA is unavailable. Please try again.';

    captchaSolved = false;
    recaptchaToken = '';

    if (recaptchaWidgetId !== null && typeof grecaptcha !== 'undefined') {
      grecaptcha.reset(recaptchaWidgetId);
    }
  }

  // ── LOGIN LOGIC ──
  function attemptLogin() {
    // Check if currently locked out
    if (isCurrentlyLockedOut()) {
      showMsg('error', '🔒', 'Please wait before trying again.');
      return;
    }

    const user = document.getElementById('username').value.trim();
    const pass = document.getElementById('password').value;

    if (!user || !pass) {
      showMsg('error', '⚠', 'Please enter both username and password.');
      shakeCard();
      return;
    }

    if (attempts >= MAX_BEFORE_CAPTCHA && !captchaSolved) {
      showMsg('error', '✗', 'Complete the reCAPTCHA before signing in.');
      shakeCard();
      showCaptchaOverlay();
      return;
    }

    if (user === VALID_USER && pass === VALID_PASS) {
      // SUCCESS
      hideMsg();
      document.getElementById('loginForm').style.display = 'none';
      document.getElementById('successScreen').classList.add('show');
    } else {
      attempts++;
      captchaSolved = false;
      updateMeter();

      if (attempts >= MAX_ATTEMPTS) {
        // LOCKOUT - max attempts reached
        showMsg('error', '✗', 'Too many failed attempts. Please try again later.');
        document.getElementById('loginBtn').disabled = true;
        setLockout();
      } else if (attempts >= MAX_BEFORE_CAPTCHA) {
        // CAPTCHA - 2 or more failed attempts
        showMsg('error', '✗', 'Invalid credentials. Complete the reCAPTCHA to continue.');
        document.getElementById('loginBtn').disabled = true;
        showCaptchaOverlay();
      } else {
        // Generic error - less than 2 attempts
        showMsg('error', '✗', 'Invalid credentials. 1 attempt remaining before verification.');
        shakeCard();
      }
    }
  }

  function updateMeter() {
    const meter = document.getElementById('attemptMeter');
    const fill  = document.getElementById('meterFill');
    const label = document.getElementById('attemptCount');
    meter.classList.add('show');
    const pct = Math.min((attempts / 3) * 100, 100);
    fill.style.width = pct + '%';
    label.textContent = `${attempts} / 3`;
  }

  function showMsg(type, icon, text) {
    const box  = document.getElementById('msgBox');
    const ico  = document.getElementById('msgIcon');
    const txt  = document.getElementById('msgText');
    box.className = `msg ${type}`;
    ico.textContent = icon;
    txt.textContent = text;
  }

  function hideMsg() {
    document.getElementById('msgBox').className = 'msg hidden';
  }

  function shakeCard() {
    const card = document.getElementById('loginCard');
    card.classList.remove('shake');
    void card.offsetWidth;
    card.classList.add('shake');
    setTimeout(() => card.classList.remove('shake'), 400);
  }

  // Enter key triggers login
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      if (!document.getElementById('captchaOverlay').classList.contains('show') && !document.getElementById('loginBtn').disabled) {
        attemptLogin();
      }
    }
  });

  // ── PAGE LOAD CHECK ──
  window.addEventListener('DOMContentLoaded', () => {
    if (isCurrentlyLockedOut()) {
      isLockedOut = true;
      attempts = 3; // Set attempt count for visual feedback
      updateMeter();
      showMsg('error', '✗', 'Too many failed attempts. Your account is still locked.');
      startCountdown();
    }
  });

  window.onRecaptchaLoad = onRecaptchaLoad;