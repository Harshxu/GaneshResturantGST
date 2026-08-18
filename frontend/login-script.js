const canvas = document.getElementById('anim-canvas');
const ctx = canvas.getContext('2d');

let width, height;
function resize() {
  const rect = canvas.parentElement.getBoundingClientRect();
  width = rect.width;
  height = rect.height;
  canvas.width = width * window.devicePixelRatio;
  canvas.height = height * window.devicePixelRatio;
  ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
}
window.addEventListener('resize', resize);
resize();

// Global State
let mouse = { x: width / 2, y: height / 2 };
let isPasswordFocused = false;
let isPasswordHidden = true;
let isSubmitting = false;
let isSuccess = false;
let isError = false;

// DOM Elements
const usernameInput = document.getElementById('username');
const pwInput = document.getElementById('password');
const toggleBtn = document.getElementById('toggle-password');
const loginForm = document.getElementById('login-form');
const loginBtn = document.getElementById('btn-login');
const errorMsg = document.getElementById('login-error-msg');

if (pwInput) {
  pwInput.addEventListener('focus', () => { 
    isPasswordFocused = true;
    isError = false;
    if (errorMsg) errorMsg.style.display = 'none';
  });
  pwInput.addEventListener('blur', () => { isPasswordFocused = false; });
}

if (toggleBtn && pwInput) {
  toggleBtn.addEventListener('click', () => {
    isPasswordHidden = !isPasswordHidden;
    pwInput.type = isPasswordHidden ? 'password' : 'text';
  });
}

if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const userVal = usernameInput ? usernameInput.value.trim() : '';
    const passVal = pwInput ? pwInput.value.trim() : '';

    if (!userVal || !passVal) {
      if (errorMsg) { errorMsg.textContent = 'Please enter username and password.'; errorMsg.style.display = 'block'; }
      return;
    }

    if (errorMsg) errorMsg.style.display = 'none';
    isSubmitting = true;
    if (loginBtn) { loginBtn.textContent = 'Verifying…'; loginBtn.disabled = true; }

    try {
      const res = await fetch(`/api/auth/getUserInfo?username=${encodeURIComponent(userVal)}`);
      const data = await res.json();

      // User not found in DB
      if (res.status === 404) {
        throw new Error('invalid_credentials');
      }

      // Inactive user — show dedicated popup
      if (data.isactive === false) {
        isError = true;
        isSuccess = false;
        if (loginBtn) { loginBtn.textContent = 'Log In'; loginBtn.disabled = false; }
        // Show inline inactive message
        if (errorMsg) {
          errorMsg.textContent = '🚫 Your account is inactive. Please contact admin.';
          errorMsg.style.display = 'block';
          errorMsg.style.color = '#e07b00';
        }
        if (usernameInput) usernameInput.style.borderBottomColor = '#e07b00';
        if (pwInput) pwInput.style.borderBottomColor = '#e07b00';
        return;
      }

      // Wrong password (client-side check against DB password)
      if (data.password !== passVal) {
        throw new Error('invalid_credentials');
      }

      // ✅ Login success — store session data
      isSuccess = true;
      isError = false;

      sessionStorage.setItem('isLoggedIn',   'true');
      sessionStorage.setItem('username',     data.username);
      sessionStorage.setItem('fullname',     data.fullname     || data.username);
      sessionStorage.setItem('dealerid',     data.dealerid     || '');
      sessionStorage.setItem('dealername',   data.dealername   || '');
      sessionStorage.setItem('address',      data.address      || '');
      sessionStorage.setItem('fssainumber',  data.fssainumber  || '');
      sessionStorage.setItem('dealerphone',  data.dealerphone  || '');

      // Remember me — also persist to localStorage if checked
      const rememberEl = document.getElementById('remember');
      if (rememberEl && rememberEl.checked) {
        localStorage.setItem('rememberedUsername', data.username);
      } else {
        localStorage.removeItem('rememberedUsername');
      }

      if (loginBtn) {
        loginBtn.textContent = '✓ Access Granted';
        loginBtn.style.background = '#2a9d5c';
      }
      setTimeout(() => { window.location.href = 'index.html'; }, 600);

    } catch (err) {
      isError = true;
      isSuccess = false;
      if (loginBtn) { loginBtn.textContent = 'Log In'; loginBtn.disabled = false; }
      if (errorMsg) {
        errorMsg.textContent = 'Invalid username or password';
        errorMsg.style.color = '#e63946';
        errorMsg.style.display = 'block';
      }
      if (pwInput) pwInput.style.borderBottomColor = '#e63946';
      if (usernameInput) usernameInput.style.borderBottomColor = '#e63946';
    }
  });
}

// Pre-fill remembered username on load
window.addEventListener('load', () => {
  const remembered = localStorage.getItem('rememberedUsername');
  if (remembered && usernameInput) {
    usernameInput.value = remembered;
    const rememberEl = document.getElementById('remember');
    if (rememberEl) rememberEl.checked = true;
  }

  // Register Modal Handlers
  const btnOpenModal = document.getElementById('btnOpenRegisterModal');
  const btnCloseModal = document.getElementById('btnCloseRegisterModal');
  const regModal = document.getElementById('registerModal');

  if (btnOpenModal && regModal) {
    btnOpenModal.addEventListener('click', () => {
      regModal.style.display = 'flex';
    });
  }
  if (btnCloseModal && regModal) {
    btnCloseModal.addEventListener('click', () => {
      regModal.style.display = 'none';
    });
  }
  if (regModal) {
    regModal.addEventListener('click', (e) => {
      if (e.target === regModal) {
        regModal.style.display = 'none';
      }
    });
  }
});

window.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = e.clientX - rect.left;
  mouse.y = e.clientY - rect.top;
});

// Physics Spring class
class Spring {
  constructor(val = 0, stiffness = 0.05, damping = 0.75) {
    this.val = val;
    this.target = val;
    this.vel = 0;
    this.stiffness = stiffness;
    this.damping = damping;
  }
  update() {
    let force = (this.target - this.val) * this.stiffness;
    this.vel = (this.vel + force) * this.damping;
    this.val += this.vel;
  }
}

// Character drop-in springs
const purpleY = new Spring(-400, 0.04, 0.72);
const purpleRot = new Spring(-0.4, 0.04, 0.72);
const purpleBend = new Spring(0, 0.05, 0.78);

const blackY = new Spring(-500, 0.035, 0.7);
const blackRot = new Spring(0.3, 0.035, 0.7);

const yellowY = new Spring(-350, 0.045, 0.74);
const yellowRot = new Spring(-0.2, 0.045, 0.74);

const orangeScale = new Spring(0, 0.04, 0.7);

// Body turn springs
const turnAwaySpring = new Spring(0, 0.06, 0.75); 
const cheerSpring = new Spring(0, 0.08, 0.72);
const errorSpring = new Spring(0, 0.08, 0.72);

// Intro sequence
setTimeout(() => { purpleY.target = 0; purpleRot.target = 0; }, 300);
setTimeout(() => { blackY.target = 0; blackRot.target = 0; }, 500);
setTimeout(() => { yellowY.target = 0; yellowRot.target = 0; }, 700);
setTimeout(() => { orangeScale.target = 1; }, 200);

// Blinking logic
let blinkTimer = 0;
let isBlinking = false;

// Eye pupil renderer
function drawEye(cx, cy, radius, pupilOffsetX, pupilOffsetY, isCheering = false, isError = false) {
  if (isCheering) {
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy + 2, radius * 0.9, Math.PI + 0.3, -0.3);
    ctx.stroke();
    return;
  }

  if (isBlinking) {
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - radius * 0.9, cy);
    ctx.lineTo(cx + radius * 0.9, cy);
    ctx.stroke();
    return;
  }

  // Socket shifts dramatically with eye direction
  ctx.fillStyle = '#111';
  ctx.beginPath();
  let eyeCenterX = cx + pupilOffsetX * 0.55;
  let eyeCenterY = cy + pupilOffsetY * 0.55;
  ctx.arc(eyeCenterX, eyeCenterY, radius, 0, Math.PI * 2);
  ctx.fill();

  // White Pupil Highlight
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  let maxOffset = radius * 0.55;
  let ox = Math.max(-maxOffset, Math.min(maxOffset, pupilOffsetX));
  let oy = Math.max(-maxOffset, Math.min(maxOffset, pupilOffsetY));

  if (isError) {
    ox = radius * 0.35;
    oy = -radius * 0.35;
  }

  ctx.arc(eyeCenterX + ox * 0.65, eyeCenterY + oy * 0.65, radius * 0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawScene(time) {
  ctx.clearRect(0, 0, width, height);

  // Periodic blinking
  if (time > blinkTimer) {
    isBlinking = true;
    setTimeout(() => { isBlinking = false; }, 140);
    blinkTimer = time + 3200 + Math.random() * 2500;
  }

  // Top-left decorative dots
  ctx.fillStyle = '#bbb';
  ctx.beginPath(); ctx.arc(22, 22, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(38, 22, 4, 0, Math.PI * 2); ctx.fill();

  const centerX = width * 0.5;
  const baseY = height * 0.82;

  // Soft Ground Contact Shadow
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
  ctx.beginPath();
  ctx.ellipse(centerX - 10, baseY + 3, 160, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Turn Away Body Target
  if (isPasswordFocused && !isError) {
    turnAwaySpring.target = 1;
  } else {
    turnAwaySpring.target = 0;
  }

  // Mouse delta
  let mouseDeltaX = (mouse.x - centerX) / width;
  
  // Dramatic body lean & bend away to left
  let turnLean = -48 * turnAwaySpring.val; 
  purpleBend.target = isError ? -40 : Math.max(-25, Math.min(25, mouseDeltaX * 35)) + turnLean;

  if (isSuccess) cheerSpring.target = 1; else cheerSpring.target = 0;
  if (isError) errorSpring.target = 1; else errorSpring.target = 0;

  purpleY.update();
  purpleRot.update();
  purpleBend.update();

  blackY.update();
  blackRot.update();

  yellowY.update();
  yellowRot.update();

  orangeScale.update();

  turnAwaySpring.update();
  cheerSpring.update();
  errorSpring.update();

  let cheerBounce = Math.sin(time * 0.015) * 12 * cheerSpring.val;
  let idleOffset = Math.sin(time * 0.0025) * 3 - cheerBounce;

  // EYE DIRECTIONS LOGIC:
  let basePupilX = (mouse.x - centerX) * 0.03;
  let basePupilY = (mouse.y - (baseY - 140)) * 0.03;

  let pupilOffsetX = basePupilX;
  let pupilOffsetY = basePupilY;

  let blackPupilX = basePupilX;
  let blackPupilY = basePupilY;

  if (isPasswordFocused && !isError) {
    // Look far LEFT away from form (-9.0px offset)
    pupilOffsetX = -9.0;
    pupilOffsetY = 1.2;

    // Black character cheating peek loop: glance right (peek at password) for 0.7s every 2.2s
    let cheatPhase = (time % 2200) < 700;
    if (cheatPhase) {
      blackPupilX = 9.0; // Peek right at password!
      blackPupilY = 1.0;
    } else {
      blackPupilX = -9.0; // Look far left away
      blackPupilY = 1.2;
    }
  }

  const isCheering = cheerSpring.val > 0.4;
  const hasError = errorSpring.val > 0.4;
  const turnVal = turnAwaySpring.val;

  // Traumatized rapid trembling vibration on error
  let errJitterX = isError ? (Math.sin(time * 0.08) * 6 + (Math.random() - 0.5) * 4) * errorSpring.val : 0;
  let errJitterY = isError ? (Math.cos(time * 0.09) * 3 + (Math.random() - 0.5) * 3) * errorSpring.val : 0;

  // Draw order (back to front): PURPLE → ORANGE → BLACK → YELLOW

  // ----------------------------------------------------
  // 1. PURPLE CHARACTER — Traumatized & Mad on Error
  // ----------------------------------------------------
  ctx.save();
  let purpleX = centerX - 60 + errJitterX;
  ctx.translate(purpleX, baseY + purpleY.val - cheerBounce + errJitterY);
  ctx.rotate(purpleRot.val);

  let pWidth = 84;
  let pHeight = 215 + idleOffset;
  let bendX = isError ? Math.sin(time * 0.05) * 35 : purpleBend.val;
  let bendAngle = Math.atan2(bendX, pHeight);

  ctx.fillStyle = isError ? '#5938DF' : '#6B4EFF';
  ctx.beginPath();
  ctx.moveTo(-pWidth / 2, 0);
  ctx.bezierCurveTo(
    -pWidth / 2 + bendX * 0.25, -pHeight * 0.4,
    -pWidth / 2 + bendX * 0.85, -pHeight * 0.85,
    bendX - pWidth / 2, -pHeight
  );
  ctx.lineTo(bendX + pWidth / 2, -pHeight);
  ctx.bezierCurveTo(
    pWidth / 2 + bendX * 0.85, -pHeight * 0.85,
    pWidth / 2 + bendX * 0.25, -pHeight * 0.4,
    pWidth / 2, 0
  );
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.translate(bendX, -pHeight + 28);
  ctx.rotate(bendAngle * 0.7);
  drawEye(-16, 0, hasError ? 7.5 : 6.5, pupilOffsetX, pupilOffsetY, isCheering, hasError);
  drawEye(16, 0, hasError ? 7.5 : 6.5, pupilOffsetX, pupilOffsetY, isCheering, hasError);

  // Angry eyebrows for Purple on error
  if (hasError) {
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-24, -14); ctx.lineTo(-8, -8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(24, -14); ctx.lineTo(8, -8); ctx.stroke();
  }

  // Mouth Expression
  ctx.strokeStyle = '#1a0066';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (isCheering) {
    ctx.arc(0, 10, 8, 0.1, Math.PI - 0.1);
  } else if (hasError) {
    // Mad screaming mouth
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(0, 16, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (turnVal > 0.4) {
    ctx.arc(-6, 16, 4, 0, Math.PI * 2);
  } else {
    ctx.moveTo(-8, 16);
    ctx.lineTo(8, 16);
  }
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // ----------------------------------------------------
  // 2. ORANGE SEMICIRCLE — Traumatized & Mad on Error
  // ----------------------------------------------------
  ctx.save();
  let orangeRadius = 74;
  let orangeCX = centerX - 112 + errJitterX * 1.2;
  // Face front on error, flip away when password focused
  let orangeFlip = (isPasswordFocused && !isError) ? -1 : 1;
  ctx.translate(orangeCX, baseY - cheerBounce * 0.5 + errJitterY);
  ctx.scale(orangeScale.val * orangeFlip, orangeScale.val);

  ctx.fillStyle = isError ? '#E63946' : '#FF6B35';
  ctx.beginPath();
  ctx.arc(0, 0, orangeRadius + idleOffset * 0.3, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  drawEye(-22, -36, hasError ? 7 : 5.5, pupilOffsetX * orangeFlip, pupilOffsetY, isCheering, hasError);
  drawEye(18, -36, hasError ? 7 : 5.5, pupilOffsetX * orangeFlip, pupilOffsetY, isCheering, hasError);

  // Eyebrows for Orange (Sad when password focused, MAD angry on error)
  if (hasError) {
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    // Sharp angry eyebrows slanting inwards / \
    ctx.beginPath(); ctx.moveTo(-32, -44); ctx.lineTo(-16, -50); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(28, -44); ctx.lineTo(12, -50); ctx.stroke();
  } else if (isPasswordFocused && !isBlinking) {
    ctx.strokeStyle = '#1a0a00';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-28, -48); ctx.lineTo(-16, -44); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(24, -48); ctx.lineTo(12, -44); ctx.stroke();
  }

  ctx.strokeStyle = '#1a0a00';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (isCheering) {
    ctx.arc(-2, -22, 10, 0.1, Math.PI - 0.1);
  } else if (hasError) {
    // Mad angry growl mouth
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(-2, -20, 11, Math.PI + 0.2, -0.2);
    ctx.fill();
  } else if (isPasswordFocused) {
    ctx.arc(-2, -18, 9, Math.PI + 0.25, -0.25);
  } else {
    ctx.arc(-2, -24, 8, 0.1, Math.PI - 0.1);
  }
  ctx.stroke();
  ctx.restore();

  // ----------------------------------------------------
  // 3. BLACK RECTANGLE — Traumatized & Mad on Error
  // ----------------------------------------------------
  ctx.save();
  let blackW = 68;
  let blackH = 138 + Math.sin(time * 0.002 + 1) * 3;
  let blackX = centerX - 22 + errJitterX * 0.9;

  ctx.translate(blackX + blackW / 2, baseY + blackY.val - cheerBounce * 0.8 + errJitterY);
  ctx.rotate(blackRot.val);
  ctx.translate(-(blackX + blackW / 2), -baseY);

  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.roundRect(blackX, baseY - blackH, blackW, blackH, 12);
  ctx.fill();

  let bPupilX = hasError ? (Math.random() - 0.5) * 4 : blackPupilX;
  let bPupilY = hasError ? (Math.random() - 0.5) * 4 : blackPupilY;

  let bEyeL = blackX + 22;
  let bEyeR = blackX + 48;
  let bEyeY = baseY - blackH + 30;
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(bEyeL, bEyeY, hasError ? 11 : 9.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(bEyeR, bEyeY, hasError ? 11 : 9.5, 0, Math.PI * 2); ctx.fill();

  drawEye(bEyeL, bEyeY, hasError ? 7 : 6, bPupilX, bPupilY, isCheering, hasError);
  drawEye(bEyeR, bEyeY, hasError ? 7 : 6, bPupilX, bPupilY, isCheering, hasError);

  if (hasError) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bEyeL - 8, bEyeY - 14); ctx.lineTo(bEyeL + 6, bEyeY - 9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bEyeR + 8, bEyeY - 14); ctx.lineTo(bEyeR - 6, bEyeY - 9); ctx.stroke();
  }

  ctx.strokeStyle = '#777';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (isCheering) {
    ctx.arc(blackX + 35, baseY - blackH + 48, 8, 0.1, Math.PI - 0.1);
  } else if (hasError) {
    // Mad open mouth
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(blackX + 35, baseY - blackH + 48, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (turnVal > 0.4) {
    ctx.arc(blackX + 22, baseY - blackH + 48, 3.5, 0, Math.PI * 2);
  } else {
    ctx.moveTo(blackX + 26, baseY - blackH + 48);
    ctx.lineTo(blackX + 44, baseY - blackH + 48);
  }
  ctx.stroke();
  ctx.restore();

  // ----------------------------------------------------
  // 4. YELLOW ARCH — Traumatized & Mad on Error
  // ----------------------------------------------------
  ctx.save();
  let yellowW = 68;
  let yellowH = 96 + Math.sin(time * 0.003 + 2) * 3;
  let yellowX = centerX + 46 + errJitterX * 1.1;

  ctx.translate(yellowX + yellowW / 2, baseY + yellowY.val - cheerBounce * 0.9 + errJitterY);
  ctx.rotate(yellowRot.val);
  ctx.translate(-(yellowX + yellowW / 2), -baseY);

  ctx.fillStyle = isError ? '#DDAA00' : '#E8C900';
  ctx.beginPath();
  ctx.roundRect(yellowX, baseY - yellowH, yellowW, yellowH, [34, 34, 0, 0]);
  ctx.fill();

  drawEye(yellowX + 34, baseY - yellowH + 28, hasError ? 7 : 5.5, pupilOffsetX, pupilOffsetY, isCheering, hasError);

  if (hasError) {
    ctx.strokeStyle = '#554400';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(yellowX + 20, baseY - yellowH + 15); ctx.lineTo(yellowX + 48, baseY - yellowH + 20); ctx.stroke();
  }

  ctx.strokeStyle = '#7a6600';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (hasError) {
    ctx.moveTo(yellowX + 18, baseY - yellowH + 48);
    ctx.bezierCurveTo(
      yellowX + 30, baseY - yellowH + 40,
      yellowX + 45, baseY - yellowH + 54,
      yellowX + 62, baseY - yellowH + 44
    );
  } else if (turnVal > 0.4) {
    ctx.moveTo(yellowX + 8, baseY - yellowH + 46);
    ctx.lineTo(yellowX + 44, baseY - yellowH + 46);
  } else {
    ctx.moveTo(yellowX + 18, baseY - yellowH + 46);
    ctx.lineTo(yellowX + 62, baseY - yellowH + 46);
  }
  ctx.stroke();
  ctx.restore();

  requestAnimationFrame(drawScene);
}

requestAnimationFrame(drawScene);
