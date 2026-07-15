// ---- DOM refs ----
const passwordInput = document.getElementById('passwordInput');
const meterFill = document.getElementById('meterFill');
const strengthText = document.getElementById('strengthText');
const entropyValue = document.getElementById('entropyValue');
const feedbackText = document.getElementById('feedbackText');
const toggleBtn = document.getElementById('toggleVisibility');
const bruteForceTime = document.getElementById('bruteForceTime');
const timeSubtext = document.getElementById('timeSubtext');

// check item elements (icon + label, we update icon)
const checkItems = document.querySelectorAll('.check-item');

// ---- helper: character set size for entropy ----
function getCharSetSize(password) {
  let size = 0;
  if (/[a-z]/.test(password)) size += 26;
  if (/[A-Z]/.test(password)) size += 26;
  if (/[0-9]/.test(password)) size += 10;
  if (/[^a-zA-Z0-9]/.test(password)) size += 32; // common special chars estimate
  return size;
}

// ---- entropy (bits) ----
function calculateEntropy(password) {
  if (!password || password.length === 0) return 0;
  const setSize = getCharSetSize(password);
  if (setSize === 0) return 0;
  return Math.floor(password.length * Math.log2(setSize));
}

// ---- brute-force time estimation ----
function calculateBruteForceTime(password) {
  if (!password || password.length === 0) {
    return { time: '—', seconds: 0 };
  }

  const setSize = getCharSetSize(password);
  if (setSize === 0) return { time: '—', seconds: 0 };

  // Total possible combinations = setSize ^ length
  const combinations = Math.pow(setSize, password.length);
  
  // Modern GPU can do ~1 billion hashes/second (conservative estimate)
  const guessesPerSecond = 1000000000; // 1e9
  
  // Time in seconds
  const seconds = combinations / guessesPerSecond;
  
  // Format the time in a human-readable way
  let timeString = formatTime(seconds);
  
  return { time: timeString, seconds: seconds };
}

function formatTime(seconds) {
  if (seconds < 1) {
    return '< 1 second';
  }
  
  const minutes = seconds / 60;
  const hours = minutes / 60;
  const days = hours / 24;
  const weeks = days / 7;
  const months = days / 30.44;
  const years = days / 365.25;
  const centuries = years / 100;
  const millennia = years / 1000;
  
  // For extremely long times, use scientific notation
  if (seconds > 1e30) {
    return `~${seconds.toExponential(2)} seconds`;
  }
  
  if (seconds < 60) {
    return `${Math.floor(seconds)} seconds`;
  } else if (minutes < 60) {
    return `${Math.floor(minutes)} minutes`;
  } else if (hours < 24) {
    return `${Math.floor(hours)} hours`;
  } else if (days < 7) {
    return `${Math.floor(days)} days`;
  } else if (weeks < 4.345) {
    return `${Math.floor(weeks)} weeks`;
  } else if (months < 12) {
    return `${Math.floor(months)} months`;
  } else if (years < 100) {
    return `${Math.floor(years)} years`;
  } else if (centuries < 10) {
    return `${Math.floor(centuries)} centuries`;
  } else if (millennia < 1000) {
    return `${Math.floor(millennia)} millennia`;
  } else {
    // For extremely long times, use scientific notation
    return `~${seconds.toExponential(2)} seconds`;
  }
}

// ---- regex checks ----
function evaluateChecks(password) {
  const checks = {
    length: password.length >= 8,
    lower: /[a-z]/.test(password),
    upper: /[A-Z]/.test(password),
    digit: /[0-9]/.test(password),
    special: /[^a-zA-Z0-9]/.test(password),
    common: true, // we'll check common patterns separately
  };

  // extra: check for common/sequential patterns (weak)
  const lowerPwd = password.toLowerCase();
  const commonPatterns = [
    'password', '123456', 'qwerty', 'admin', 'letmein', 'welcome', 
    '12345', '12345678', 'abc123', 'password1', '111111', '123123',
    'admin123', 'qwerty123', 'iloveyou', 'monkey', 'dragon'
  ];
  let isCommon = false;
  for (let pattern of commonPatterns) {
    if (lowerPwd.includes(pattern)) { isCommon = true; break; }
  }
  // sequential: abcdef, 123456, etc. simple check
  if (!isCommon) {
    const seq = 'abcdefghijklmnopqrstuvwxyz0123456789';
    for (let i = 0; i < lowerPwd.length - 2; i++) {
      const sub = lowerPwd.slice(i, i+3);
      if (seq.includes(sub)) { isCommon = true; break; }
    }
  }
  checks.common = !isCommon;

  return checks;
}

// ---- update UI ----
function updateStrength(password) {
  const checks = evaluateChecks(password);
  const passed = Object.values(checks).filter(v => v === true).length;
  const total = Object.keys(checks).length;
  const ratio = total > 0 ? passed / total : 0;

  // entropy
  const entropy = calculateEntropy(password);
  entropyValue.textContent = entropy;

  // brute-force time
  const bruteForce = calculateBruteForceTime(password);
  bruteForceTime.textContent = bruteForce.time;
  
  // Update subtext based on password length
  if (password.length === 0) {
    timeSubtext.textContent = '(type a password to estimate)';
  } else {
    const setSize = getCharSetSize(password);
    const combinations = Math.pow(setSize, password.length);
    timeSubtext.textContent = `(${combinations.toExponential(2)} possible combinations)`;
  }

  // meter fill + label
  let percent = 0;
  let strengthLabel = 'Empty';
  let color = '#d0d8e6';
  if (password.length === 0) {
    percent = 0;
    strengthLabel = 'Empty';
    color = '#d0d8e6';
  } else if (ratio <= 0.2) {
    percent = 20;
    strengthLabel = 'Very weak';
    color = '#e5505f';
  } else if (ratio <= 0.4) {
    percent = 40;
    strengthLabel = 'Weak';
    color = '#e57a3b';
  } else if (ratio <= 0.6) {
    percent = 60;
    strengthLabel = 'Fair';
    color = '#e0b33a';
  } else if (ratio <= 0.8) {
    percent = 80;
    strengthLabel = 'Good';
    color = '#6fbf73';
  } else {
    percent = 100;
    strengthLabel = 'Strong';
    color = '#2e8b57';
  }
  // if password empty, force 0
  if (password.length === 0) { percent = 0; strengthLabel = 'Empty'; color = '#d0d8e6'; }

  meterFill.style.width = percent + '%';
  meterFill.style.background = color;
  strengthText.textContent = strengthLabel;

  // update check icons (✅ / ❌)
  checkItems.forEach(item => {
    const checkKey = item.dataset.check;
    const iconSpan = item.querySelector('.icon');
    if (checkKey && checks.hasOwnProperty(checkKey)) {
      const isPass = checks[checkKey];
      iconSpan.textContent = isPass ? '✅' : '❌';
    }
  });

  // feedback message (smart)
  let feedback = '';
  if (password.length === 0) {
    feedback = 'Type a password to see real‑time feedback.';
  } else if (ratio === 1) {
    feedback = '🌟 Excellent! Your password meets all criteria and has good entropy.';
  } else if (ratio >= 0.8) {
    feedback = '👍 Almost there! Improve the remaining checks for a stronger password.';
  } else if (ratio >= 0.5) {
    feedback = '🔧 Moderate strength. Add missing character types or increase length.';
  } else if (ratio >= 0.2) {
    feedback = '⚠️ Weak password. Use a mix of uppercase, lowercase, digits, and specials.';
  } else {
    feedback = '🚨 Very weak — try using at least 8 characters with varied types.';
  }

  // extra entropy hint
  if (password.length > 0 && entropy < 30 && ratio >= 0.6) {
    feedback += ' (Consider increasing length for higher entropy.)';
  } else if (password.length > 0 && entropy >= 60) {
    feedback = '🔒 Excellent entropy! Your password is highly resistant to brute‑force.';
  } else if (password.length > 0 && entropy >= 40 && ratio < 0.8) {
    feedback += ' (Good entropy, but add missing character classes.)';
  }

  // Add brute-force time context to feedback
  if (password.length > 0 && bruteForce.seconds < 60 && bruteForce.seconds > 0) {
    feedback += ' ⚠️ This password could be cracked in seconds!';
  } else if (password.length > 0 && bruteForce.seconds < 3600 && bruteForce.seconds >= 60) {
    feedback += ' ⏰ This password could be cracked in minutes.';
  } else if (password.length > 0 && bruteForce.seconds < 86400 && bruteForce.seconds >= 3600) {
    feedback += ' ⏰ This password could be cracked in hours.';
  }

  feedbackText.textContent = feedback;
}

// ---- event listener ----
function handleInput() {
  const password = passwordInput.value;
  updateStrength(password);
}

passwordInput.addEventListener('input', handleInput);

// ---- toggle visibility ----
toggleBtn.addEventListener('click', function() {
  const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
  passwordInput.setAttribute('type', type);
  toggleBtn.textContent = type === 'password' ? '👁️' : '🙈';
});

// ---- initial call ----
handleInput();

// extra: if any autofill, trigger
passwordInput.addEventListener('change', handleInput);