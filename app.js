/* =====================================================================
   app.js — iHits AI Event
   All application logic: navigation, steps, quiz, AI tools,
   resume screening, attrition prediction, mood, caricature,
   PDF viewer, and registration modal.
===================================================================== */

/* =====================================================================
   app.js — iHits AI Event
   Consolidated from inline script blocks in the original HTML.
   Sections:
     1. Navigation & tab switching, step flow, quiz, AI tools,
        resume-screening game, attrition prediction, caricature
     2. PDF.js resume viewer
     3. Registration modal
===================================================================== */

/* ═══════════════════════════════════════════════
   SECTION 1: MAIN APPLICATION LOGIC
═══════════════════════════════════════════════ */
/* ── Tab navigation ── */
  function showTab(tab, btn) {
    document.querySelectorAll('.tab-section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    document.getElementById('tab-' + tab).classList.add('active');
    btn.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    triggerReveal();
  }

  /* ── Logo → Home ── */
  function goHome() {
    // Switch to the Experience AI tab
    document.querySelectorAll('.tab-section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    document.getElementById('tab-experience').classList.add('active');
    document.querySelector('.nav-tab').classList.add('active');
    // Return to step 1 (hero) regardless of current step
    document.querySelectorAll('.step').forEach(s => s.classList.remove('active'));
    document.getElementById('step-1').classList.add('active');
    currentStep = 1;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ── AI Tool Selection ── */
  let selectedTool = null;
  const toolMeta = {
    resume:     { label: 'Resume Screening',        emoji: '📄', color: '#5B3AFF' },
    attrition:  { label: 'Attrition Prediction',    emoji: '📊', color: '#00D4A0' },
    mood:       { label: 'Mood Generation',          emoji: '😊', color: '#FF4D8F' },
    caricature: { label: 'AI Caricature Generator', emoji: '🎨', color: '#FFD93D' },
  };
  function selectTool(tool) {
    selectedTool = tool;
    if (tool === 'resume') {
      goStep('rs');
      rsReset();
    } else if (tool === 'attrition') {
      goStep('ap');
      apInitGame();
    } else if (tool === 'mood') {
      goStep('mg');
      mgReset();
    } else if (tool === 'caricature') {
      goStep('caricature');
      caricatureReset();
    } else {
      const meta = toolMeta[tool];
      const badge = document.querySelector('#step-3 .step-badge');
      if (badge) badge.textContent = meta.emoji + ' ' + meta.label + ' · Register';
      goStep(3);
    }
  }

  /* ── Caricature Generator helpers ── */
  function caricatureReset() {
    const form = document.getElementById('caricatureForm');
    if (form) form.reset();
    const fn = document.getElementById('caricature-fileName');
    if (fn) fn.classList.remove('show');
    const msg = document.getElementById('caricature-message');
    if (msg) { msg.classList.remove('show'); msg.className = 'cg-message'; }
    caricatureStopCamera();
  }
  function caricatureStopCamera() {
    const stream = window._caricatureStream;
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      window._caricatureStream = null;
    }
    const cc = document.getElementById('caricature-cameraContainer');
    const uw = document.getElementById('caricature-uploadWrapper');
    const cb = document.getElementById('caricature-cameraBtn');
    if (cc) cc.style.display = 'none';
    if (uw) uw.style.display = '';
    if (cb) cb.textContent = '📷 Take Photo';
  }

  /* ═══════════════════════════════════════
     CARICATURE GENERATOR LOGIC
  ═══════════════════════════════════════ */
  (function () {
    function getEl(id) { return document.getElementById('caricature-' + id); }

    function showCaricatureMsg(text, type) {
      const msg = getEl('message');
      msg.textContent = text;
      msg.className = 'cg-message show ' + type;
      if (type === 'success') setTimeout(() => { msg.classList.remove('show'); }, 5000);
    }

    // File input change
    document.addEventListener('change', function(e) {
      if (e.target && e.target.id === 'caricature-fileInput') {
        if (e.target.files.length > 0) {
          const fn = getEl('fileName');
          fn.textContent = '✅ Selected: ' + e.target.files[0].name;
          fn.classList.add('show');
          caricatureStopCamera();
        }
      }
    });

    // Camera click handler
    window.caricatureCameraClick = async function(e) {
      e.preventDefault();
      try {
        if (!window._caricatureStream) {
          window._caricatureStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: false
          });
          const vid = getEl('cameraPreview');
          vid.srcObject = window._caricatureStream;
          vid.onloadedmetadata = () => vid.play().catch(() => {});
          getEl('cameraContainer').style.display = 'block';
          getEl('uploadWrapper').style.display = 'none';
          getEl('cameraBtn').textContent = '❌ Close Camera';
        } else {
          caricatureStopCamera();
        }
      } catch (err) {
        showCaricatureMsg('❌ Camera access denied. Try uploading a photo instead.', 'error');
      }
    };

    // Capture photo
    window.caricatureCapturePhoto = function() {
      const vid = getEl('cameraPreview');
      const canvas = getEl('canvas');
      canvas.width = vid.videoWidth;
      canvas.height = vid.videoHeight;
      canvas.getContext('2d').drawImage(vid, 0, 0);
      canvas.toBlob(function(blob) {
        const file = new File([blob], 'camera_photo.png', { type: 'image/png' });
        const dt = new DataTransfer();
        dt.items.add(file);
        getEl('fileInput').files = dt.files;
        const fn = getEl('fileName');
        fn.textContent = '✅ Selected: camera_photo.png';
        fn.classList.add('show');
        caricatureStopCamera();
        showCaricatureMsg('✅ Photo captured! Ready to generate caricature.', 'success');
      });
    };

    // Form submit
    window.caricatureSubmit = async function() {
      const name     = getEl('name')     && getEl('name').value.trim();
      const email    = getEl('email')    && getEl('email').value.trim();
      const interest = getEl('interest') && getEl('interest').value.trim();
      const fileInput = getEl('fileInput');

      if (!name || !email || !fileInput || !fileInput.files.length) {
        showCaricatureMsg('❌ Please fill in your name, email, and select a photo.', 'error');
        return;
      }

      const formData = new FormData();
      formData.append('name', name);
      formData.append('email', email);
      if (interest) formData.append('interest', interest);
      formData.append('file', fileInput.files[0]);

      const spinner = getEl('spinner');
      const btn = getEl('submitBtn');
      spinner.style.display = 'block';
      btn.disabled = true;
      getEl('message').classList.remove('show');

      try {
        const response = await fetch('/api/generate', { method: 'POST', body: formData });
        const data = await response.json();
        if (response.ok) {
          showCaricatureMsg('✅ ' + data.message, 'success');
          getEl('name').value = '';
          getEl('email').value = '';
          const interestEl = getEl('interest');
          if (interestEl) interestEl.value = '';
          const fn = getEl('fileName');
          fn.classList.remove('show');
          caricatureStopCamera();
        } else {
          showCaricatureMsg('❌ ' + (data.error || 'Error generating caricature'), 'error');
        }
      } catch (err) {
        showCaricatureMsg('❌ Network error: ' + err.message, 'error');
      } finally {
        spinner.style.display = 'none';
        btn.disabled = false;
      }
    };
  })();

  /* ═══════════════════════════════════════
     RESUME SCREENING LOGIC
  ═══════════════════════════════════════ */
  let rsTimerInterval = null;
  let rsTimerSeconds  = 0;
  let rsUserStartTime = null;
  let rsAiInterval    = null;
  let rsAiCount       = 0;
  let rsUserChoice    = null;

  function rsShowScreen(id) {
    document.querySelectorAll('.rs-screen').forEach(s => s.classList.remove('rs-active'));
    document.getElementById(id).classList.add('rs-active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function rsStartChallenge() {
    rsUserStartTime = Date.now();
    rsShowScreen('rsChallengeScreen');
    rsRunTimer();
  }

  function rsRunTimer() {
    rsTimerSeconds = 0;
    const circle   = document.getElementById('rsTimerCircle');
    const display  = document.getElementById('rsTimerDisplay');
    const msg      = document.getElementById('rsTimerMsg');
    const circum   = 2 * Math.PI * 52; // r=52

    circle.style.strokeDasharray  = circum;
    circle.style.strokeDashoffset = circum; // start empty
    circle.style.stroke = '';

    display.textContent = '0';

    clearInterval(rsTimerInterval);
    rsTimerInterval = setInterval(() => {
      rsTimerSeconds++;
      display.textContent = rsTimerSeconds;
      // Fill ring forward: offset shrinks from circum → 0 as time goes 0 → 60
      const offset = circum * (1 - rsTimerSeconds / 60);
      circle.style.strokeDashoffset = offset;

      if (rsTimerSeconds >= 10 && document.getElementById('rsBtn1').classList.contains('rs-select-btn--locked')) {
        // Unlock buttons after 10 seconds
        ['rsBtn1','rsBtn2','rsBtn3'].forEach(id => {
          document.getElementById(id).classList.remove('rs-select-btn--locked');
        });
        msg.textContent = '✅ You can now select a resume!';
        msg.style.color = '#00D4A0';
      }
      if (rsTimerSeconds >= 50) {
        circle.style.stroke = '#FF4D8F';
        msg.textContent = '⚠ Almost done — make your pick!';
        msg.style.color = '#FF4D8F';
      }
      if (rsTimerSeconds >= 60) {
        clearInterval(rsTimerInterval);
        msg.textContent = '⏱ Time\'s up!';
        msg.style.color = '#FF4D8F';
      }
    }, 1000);
  }

  function rsSelectResume(num) {
    // Show popup if reading time hasn't elapsed yet
    if (document.getElementById('rsBtn' + num).classList.contains('rs-select-btn--locked')) {
      const overlay = document.getElementById('rsEarlyClickOverlay');
      overlay.style.display = 'flex';
      overlay.style.alignItems = 'center';
      overlay.style.justifyContent = 'center';
      return;
    }
    rsUserChoice = num;
    clearInterval(rsTimerInterval);
    // Mark selected card
    ['rsCard1','rsCard2','rsCard3'].forEach((id,i) => {
      document.getElementById(id).classList.toggle('rs-selected', i+1 === num);
    });
    // Start AI scan
    rsShowScreen('rsAnalysisScreen');
    rsRunAiScan();
  }

  function rsCloseEarlyPopup() {
    document.getElementById('rsEarlyClickOverlay').style.display = 'none';
  }

  function rsRunAiScan() {
    rsAiCount = 0;
    document.getElementById('rsAiTimer').textContent = '0';
    clearInterval(rsAiInterval);
    rsAiInterval = setInterval(() => {
      rsAiCount++;
      document.getElementById('rsAiTimer').textContent = rsAiCount;
      if (rsAiCount >= 3) {
        clearInterval(rsAiInterval);
        setTimeout(rsShowResult, 600);
      }
    }, 1000);
  }

  // Candidate data for comparison cards
  const rsCandidates = {
    1: {
      name: 'Aleena Jacob',
      title: 'Electronic Engineer',
      match: '67%',
      strengths: ['Python', 'Machine Learning', 'Database Knowledge'],
      weaknesses: ['No Data Analyst Experience', 'No Power BI', 'No Business Reporting', 'No Dashboard Development', 'Mostly Electronics & Embedded Systems'],
    },
    2: {
      name: 'Samira Alcaraz',
      title: 'Mechanical Engineer',
      match: '28%',
      strengths: ['Problem Solving', 'Analytical Thinking'],
      weaknesses: ['No Data Analysis Experience', 'No Python / SQL', 'No Power BI', 'No Business Reporting', 'No Dashboard Development', 'Unrelated Engineering Background'],
    },
    3: {
      name: 'Rijo Varghese',
      title: 'Data Analyst',
      match: '92%',
      strengths: ['Direct Data Analyst Experience', 'Python', 'SQL', 'Power BI', 'Sales Forecasting', 'Customer Segmentation', 'Machine Learning Models', 'Business Reporting', 'Dashboard Creation'],
      weaknesses: [],
    },
  };

  function rsShowResult() {
    const elapsed   = Math.round((Date.now() - rsUserStartTime) / 1000);
    const correct   = rsUserChoice === 3;
    const candidate = rsCandidates[rsUserChoice];

    // Verdict header
    document.getElementById('rsResultIcon').textContent  = correct ? '✅' : '❌';
    document.getElementById('rsResultTitle').textContent = correct ? 'Perfect Match!' : 'Different Selections';
    document.getElementById('rsSelectedName').textContent = candidate.name;
    document.getElementById('rsMatchPct').textContent    = candidate.match + ' Match';
    document.getElementById('rsHumanTime').textContent   = elapsed + 's';

    // User candidate name + match
    document.getElementById('rsUserCandidateName').textContent =
      candidate.name + ' (' + candidate.match + ' Match)';

    // Populate user strengths
    const strengthsWrap = document.getElementById('rsUserStrengths');
    strengthsWrap.innerHTML = candidate.strengths
      .map(s => `<span class="rs-ctag rs-ctag-green">${s}</span>`).join('');

    // Populate user weaknesses
    const weaknessesWrap = document.getElementById('rsUserWeaknesses');
    weaknessesWrap.innerHTML = candidate.weaknesses.length
      ? candidate.weaknesses.map(w => `<span class="rs-ctag rs-ctag-red">${w}</span>`).join('')
      : '<span style="color:rgba(255,255,255,0.4);font-size:0.82rem">None — excellent match!</span>';

    // Hide "Your Selection" col if user picked the correct one (show full-width AI card)
    document.querySelector('.rs-compare-col.rs-compare-user').style.display =
      correct ? 'none' : '';
    document.querySelector('.rs-compare-grid').style.gridTemplateColumns =
      correct ? '1fr' : '';

    if (correct) rsFireConfetti();
    rsShowScreen('rsResultScreen');
  }

  function rsShowLeaderboard() { rsShowScreen('rsLeaderboardScreen'); }

  function rsReset() {
    clearInterval(rsTimerInterval);
    clearInterval(rsAiInterval);
    rsUserChoice = null;
    ['rsCard1','rsCard2','rsCard3'].forEach(id => {
      document.getElementById(id).classList.remove('rs-selected','rs-correct');
    });
    ['rsBtn1','rsBtn2','rsBtn3'].forEach(id => {
      document.getElementById(id).classList.add('rs-select-btn--locked');
    });
    const msg = document.getElementById('rsTimerMsg');
    if (msg) { msg.textContent = 'Reading time remaining'; msg.style.color = ''; }
    const circle = document.getElementById('rsTimerCircle');
    if (circle) { circle.style.stroke = ''; }
    document.getElementById('rsTimerDisplay').textContent = '0';
    rsShowScreen('rsIntroScreen');
  }

  function rsFireConfetti() {
    const wrap   = document.getElementById('rsConfettiWrap');
    wrap.innerHTML = '';
    const colors = ['#5B3AFF','#00D4A0','#FF6B35','#FFD93D','#FF4D8F','#7B5FFF','#fff'];
    for (let i = 0; i < 90; i++) {
      const el = document.createElement('div');
      el.className = 'rs-confetti-piece';
      const color = colors[Math.floor(Math.random() * colors.length)];
      const size  = 6 + Math.random() * 10;
      const isCircle = Math.random() > 0.5 ? 'border-radius:50%' : '';
      el.style.cssText = `
        left:${Math.random()*100}%;
        width:${size}px;height:${size}px;
        background:${color};${isCircle};
        --dur:${2+Math.random()*2}s;--del:${Math.random()*1.2}s;
        animation:confettiFall var(--dur) ease var(--del) forwards;
        opacity:0;
      `;
      wrap.appendChild(el);
    }
    setTimeout(() => { wrap.innerHTML = ''; }, 5000);
  }

  /* ── Step navigation ── */
  let currentStep = 1;
  function goStep(n) {
    document.getElementById('step-' + currentStep).classList.remove('active');
    document.getElementById('step-' + n).classList.add('active');
    currentStep = n;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (n === 6) launchConfetti();
  }


  /* ── Quiz logic ── */
  const answers = { q1: null, q2: null };
  function selectOption(btn, group) {
    document.querySelectorAll('#' + group + '-options .option-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    answers[group] = btn.textContent.trim();
    if (answers.q1 && answers.q2) {
      const cb = document.getElementById('continue-btn');
      cb.style.opacity = '1'; cb.style.pointerEvents = 'auto';
      cb.style.animation = 'bounceIn 0.5s ease';
    }
  }

  /* ── Persona map ── */
  const personaMap = {
    '🚀 Innovator':    { title: 'The Visionary',   tagline: 'Creating possibilities. Inspiring change.',    emoji: '🚀' },
    '🧩 Problem Solver':{ title: 'The Strategist', tagline: 'Untangling complexity. Delivering clarity.',    emoji: '🧩' },
    '📋 Organiser':    { title: 'The Architect',   tagline: 'Building order. Enabling success.',             emoji: '📋' },
    '🤝 Collaborator': { title: 'The Connector',   tagline: 'Bridging people. Amplifying impact.',           emoji: '🤝' },
    '🏆 Achiever':     { title: 'The Champion',    tagline: 'Setting the pace. Raising the bar.',            emoji: '🏆' },
  };

  /* ── Registration & generation ── */
  function generateExperience() {
    const name = document.getElementById('reg-name').value.trim();
    const company = document.getElementById('reg-company').value.trim();
    const mobile = document.getElementById('reg-mobile').value.trim();
    const consent = document.getElementById('consent').checked;
    if (!name || !company || !mobile) { alert('Please fill in all required details.'); return; }
    if (!consent) { alert('Please agree to the consent checkbox to continue.'); return; }
    const persona = personaMap[answers.q1] || { title: 'The Innovator', tagline: 'Thinking bold. Moving forward.', emoji: '⭐' };
    document.getElementById('portrait-title').textContent = persona.title;
    document.getElementById('portrait-tagline').textContent = persona.tagline;
    document.getElementById('portrait-emoji').textContent = persona.emoji;
    document.getElementById('reveal-greeting').textContent = 'Meet your AI persona, ' + name.split(' ')[0] + '!';
    const code = 'IHITS-AI-' + Math.floor(1000 + Math.random() * 9000);
    document.getElementById('coupon-display').textContent = code;
    document.getElementById('verify-details').textContent = code + ' · ' + name + ' · ' + company + ' · ' + mobile;
    goStep(4);
  }

  /* ── Portrait actions ── */
  function downloadPortrait() {
    alert('Your AI portrait is being prepared for download. In the live version, your portrait will download directly without leaving this page.');
  }
  function shareLinkedIn() {
    const persona = document.getElementById('portrait-title').textContent;
    const url = encodeURIComponent(window.location.href);
    const text = encodeURIComponent('Just discovered I\'m "' + persona + '" at the NIPM event with iHits AI! 🚀 #AI #HR #iHits');
    window.open('https://www.linkedin.com/sharing/share-offsite/?url=' + url + '&summary=' + text, '_blank');
  }

  /* ── Gift redemption ── */
  function redeemCounter() {
    alert('Please present your coupon code and details at the iHits counter to collect your gift! 🎁');
  }

  /* ── Industry tabs ── */
  function selectIndustry(btn, id) {
    document.querySelectorAll('.industry-tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.industry-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('panel-' + id).classList.add('active');
  }

  /* ── Restart ── */
  function restartFlow() {
    answers.q1 = null; answers.q2 = null;
    document.querySelectorAll('.option-btn').forEach(b => b.classList.remove('selected'));
    document.querySelectorAll('.form-group input').forEach(i => i.value = '');
    document.getElementById('consent').checked = false;
    // Reset from any step including rs
    document.querySelectorAll('.step').forEach(s => s.classList.remove('active'));
    document.getElementById('step-1').classList.add('active');
    currentStep = 1;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ── Confetti ── */
  function launchConfetti() {
    const wrap = document.getElementById('confetti-wrap');
    wrap.innerHTML = '';
    const colors = ['#5B3AFF','#00D4A0','#FF6B35','#FFD93D','#FF4D8F','#7B5FFF','#fff'];
    for (let i = 0; i < 80; i++) {
      const el = document.createElement('div');
      el.className = 'confetti-piece';
      const color = colors[Math.floor(Math.random() * colors.length)];
      const left = Math.random() * 100;
      const duration = 2 + Math.random() * 2;
      const delay = Math.random() * 1.5;
      const size = 6 + Math.random() * 10;
      const rotate = Math.random() > 0.5 ? 'border-radius:50%' : '';
      el.style.cssText = `left:${left}%;width:${size}px;height:${size}px;background:${color};${rotate};animation-duration:${duration}s;animation-delay:${delay}s`;
      wrap.appendChild(el);
    }
    setTimeout(() => wrap.innerHTML = '', 5000);
  }

  /* ── Scroll Reveal ── */
  function triggerReveal() {
    setTimeout(() => {
      document.querySelectorAll('.reveal').forEach((el, i) => {
        el.style.transitionDelay = (i * 0.07) + 's';
        el.classList.add('visible');
      });
    }, 100);
  }
  const ro = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); ro.unobserve(e.target); } });
  }, { threshold: 0.1 });
  document.querySelectorAll('.reveal').forEach(el => ro.observe(el));
  /* ═══════════════════════════════════════
     ATTRITION PREDICTION LOGIC
  ═══════════════════════════════════════ */
  const apAllCases = [
    { id:1, age:29, gender:'Male',   salary:'₹13,00,000', experience:4,  leaves:14, attrition:'yes',
      correctSummary:'The employee is predicted to leave. While compensation is competitive, the combination of early career stage, moderate leave pattern, and limited tenure suggests likely exploration of external opportunities.',
      incorrectSummary:'The employee is predicted to leave. Despite some favourable factors, the overall employment profile—including career stage, engagement patterns, and tenure—indicates a higher probability of transition.' },
    { id:2, age:42, gender:'Female', salary:'₹8,50,000',  experience:16, leaves:3,  attrition:'no',
      correctSummary:'The employee is predicted to remain. Despite a modest salary, exceptional organisational commitment through consistently low leave utilisation and 16 years of tenure reflects strong retention likelihood.',
      incorrectSummary:'The employee is predicted to remain. The overall profile—marked by extensive experience, minimal leave usage, and sustained tenure—indicates strong retention likelihood despite compensation concerns.' },
    { id:3, age:35, gender:'Male',   salary:'₹19,00,000', experience:9,  leaves:10, attrition:'yes',
      correctSummary:'The employee is predicted to leave. Despite strong compensation, mid-career employees at this level often seek leadership advancement. The moderate-to-high leave frequency suggests potential external engagement.',
      incorrectSummary:'The employee is predicted to leave. Mid-career professionals with this level of compensation and expertise often face competing opportunities, particularly when paired with observed leave patterns.' },
    { id:4, age:26, gender:'Female', salary:'₹7,50,000',  experience:2,  leaves:9,  attrition:'no',
      correctSummary:'The employee is predicted to remain. Early-career professionals typically view their current role as a learning opportunity. Limited tenure and developmental mindset suggest investment in organisational growth.',
      incorrectSummary:'The employee is predicted to remain. Early-career employees with growth opportunities and appropriate compensation tend to stay longer as they build expertise and workplace relationships.' },
    { id:5, age:38, gender:'Male',   salary:'₹22,00,000', experience:14, leaves:18, attrition:'yes',
      correctSummary:'The employee is predicted to leave. Despite excellent compensation, elevated leave frequency is a significant attrition indicator. Senior professionals often use leaves for external interviews and business development.',
      incorrectSummary:'The employee is predicted to leave. The leave pattern indicates possible disengagement or external opportunity exploration, despite strong compensation and substantial experience.' },
    { id:6, age:31, gender:'Female', salary:'₹11,50,000', experience:6,  leaves:5,  attrition:'no',
      correctSummary:'The employee is predicted to remain. Low leave utilisation at a mid-career level reflects solid organisational commitment. Salary aligns well with experience, indicating satisfaction with current role.',
      incorrectSummary:'The employee is predicted to remain. Low leave usage, reasonable compensation, and consistent engagement demonstrate organisational loyalty and retention likelihood.' },
    { id:7, age:45, gender:'Male',   salary:'₹24,50,000', experience:18, leaves:8,  attrition:'no',
      correctSummary:'The employee is predicted to remain. Senior professionals at 45 with 18 years of tenure typically focus on stability over transitions, valuing pension benefits and organisational relationships.',
      incorrectSummary:'The employee is predicted to remain. Experienced professionals at this career stage prioritise stability and workplace relationships over external opportunities.' },
    { id:8, age:33, gender:'Female', salary:'₹15,50,000', experience:7,  leaves:12, attrition:'yes',
      correctSummary:'The employee is predicted to leave. Moderate experience with high leave frequency suggests active engagement in external opportunities. The elevated leave count indicates possible disengagement.',
      incorrectSummary:'The employee is predicted to leave. The elevated leave pattern is a critical indicator. Mid-career employees frequently reassess career paths, and this profile suggests external exploration.' },
    { id:9, age:28, gender:'Male',   salary:'₹9,50,000',  experience:3,  leaves:4,  attrition:'no',
      correctSummary:'The employee is predicted to remain. Low leave usage demonstrates strong commitment. Appropriate salary for 3 years experience and minimal leaves suggest focus on building expertise.',
      incorrectSummary:'The employee is predicted to remain. Low leave usage, appropriate compensation, and focused engagement suggest the employee is settled in their role and invested in organisational growth.' },
    { id:10, age:40, gender:'Female', salary:'₹20,00,000', experience:15, leaves:16, attrition:'yes',
      correctSummary:'The employee is predicted to leave. Excellent compensation but elevated leave frequency indicates likely attrition. High leave count suggests possible disengagement or active external opportunity exploration.',
      incorrectSummary:'The employee is predicted to leave. Despite strong compensation, the leave pattern suggests possible attrition intent. Senior professionals often reassess career goals at this stage.' },
  ];

  let apGameState = {
    selectedCases: [], currentCaseIndex: 0, score: 0, userAnswers: [], isAnswered: false
  };

  function apShowScreen(id) {
    ['apIntroScreen','apChallengeScreen','apResultScreen'].forEach(s => {
      document.getElementById(s).classList.remove('rs-active');
    });
    document.getElementById(id).classList.add('rs-active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function apInitGame() {
    apGameState = { selectedCases: [], currentCaseIndex: 0, score: 0, userAnswers: [], isAnswered: false };
    const shuffled = [...apAllCases].sort(() => 0.5 - Math.random());
    apGameState.selectedCases = shuffled.slice(0, 3);
    apShowScreen('apIntroScreen');
  }

  function apStartChallenge() {
    apGameState.currentCaseIndex = 0;
    apGameState.score = 0;
    apGameState.userAnswers = [];
    apGameState.isAnswered = false;
    apLoadCase(0);
    apShowScreen('apChallengeScreen');
  }

  function apLoadCase(idx) {
    const c = apGameState.selectedCases[idx];
    document.getElementById('apCaseNumber').textContent   = `Case ${idx + 1} of 3`;
    document.getElementById('apEmpAge').textContent        = c.age;
    document.getElementById('apEmpGender').textContent     = c.gender;
    document.getElementById('apEmpSalary').textContent     = c.salary;
    document.getElementById('apEmpExperience').textContent = c.experience + ' years';
    document.getElementById('apEmpLeaves').textContent     = c.leaves + ' days';
    apGameState.isAnswered = false;
  }

  function apSelectAnswer(answer) {
    if (apGameState.isAnswered) return;
    apGameState.isAnswered = true;
    const c = apGameState.selectedCases[apGameState.currentCaseIndex];
    const isCorrect = answer === c.attrition;
    if (isCorrect) apGameState.score++;
    apGameState.userAnswers.push({
      empDetails: `${c.age}y, ${c.gender}`,
      userPrediction: answer === 'yes' ? 'Will Leave' : 'Will Stay',
      aiPrediction:   c.attrition === 'yes' ? 'Will Leave' : 'Will Stay',
      isCorrect,
    });
    apShowCaseResult(isCorrect, c);
  }

  function apShowCaseResult(isCorrect, c) {
    document.getElementById('apResultIcon').textContent    = isCorrect ? '🎉' : '❌';
    document.getElementById('apResultTitle').textContent   = isCorrect ? 'Correct!' : 'Incorrect Prediction';
    document.getElementById('apResultSubtitle').textContent =
      isCorrect ? 'Your prediction matches the AI analysis.'
                : `AI Predicted: ${c.attrition === 'yes' ? 'Will Leave' : 'Will Stay'}`;
    document.getElementById('apResultSummary').textContent =
      isCorrect ? c.correctSummary : c.incorrectSummary;
    const isLast = apGameState.currentCaseIndex === apGameState.selectedCases.length - 1;
    const btn = document.getElementById('apNextBtn');
    btn.textContent = isLast ? 'View Final Results →' : 'Next Case →';
    apShowScreen('apResultScreen');
  }

  function apNextCase() {
    apGameState.currentCaseIndex++;
    if (apGameState.currentCaseIndex < apGameState.selectedCases.length) {
      apLoadCase(apGameState.currentCaseIndex);
      apShowScreen('apChallengeScreen');
    } else {
      apShowFinalResults();
    }
  }

  function apShowFinalResults() {
    const pct = Math.round((apGameState.score / 3) * 100);
    document.getElementById('apResultIcon').textContent    = '📊';
    document.getElementById('apResultTitle').textContent   = 'Challenge Complete!';
    document.getElementById('apResultSubtitle').textContent = `Your Score: ${apGameState.score}/3 (${pct}%)`;

    let tableHTML = `
      <div style="overflow-x:auto;margin-bottom:16px">
        <table>
          <thead><tr>
            <th>Employee</th>
            <th style="text-align:center;color:#f472b6">Your Prediction</th>
            <th style="text-align:center;color:#818cf8">AI Prediction</th>
            <th style="text-align:center;color:#00D4A0">Match</th>
          </tr></thead><tbody>`;
    apGameState.userAnswers.forEach((a, i) => {
      const mc = a.isCorrect ? '#00D4A0' : '#ef4444';
      const uc = a.userPrediction === 'Will Leave' ? '#fca5a5' : '#00D4A0';
      const ac = a.aiPrediction  === 'Will Leave' ? '#fca5a5' : '#00D4A0';
      tableHTML += `<tr>
        <td><strong>Case ${i+1}</strong><br><small style="color:rgba(255,255,255,0.4)">${a.empDetails}</small></td>
        <td style="text-align:center;color:${uc}">${a.userPrediction}</td>
        <td style="text-align:center;color:${ac}">${a.aiPrediction}</td>
        <td style="text-align:center;color:${mc}">${a.isCorrect ? '✅' : '❌'}</td>
      </tr>`;
    });
    tableHTML += `</tbody></table></div>`;

    const feedback = pct === 100
      ? '🌟 Perfect score! You demonstrated excellent judgement in analysing employee profiles.'
      : pct >= 67
      ? '✨ Great work! You showed solid understanding of balanced decision-making in HR analytics.'
      : '📚 Good effort! Remember to evaluate all factors equally — salary, experience, age, leave patterns, and career stage.';

    document.getElementById('apResultSummary').innerHTML = tableHTML + `<p>${feedback}</p>`;

    const btn = document.getElementById('apNextBtn');
    btn.textContent = '↻ Play Again (New Cases)';
    btn.onclick = () => { apInitGame(); apStartChallenge(); };
    apShowScreen('apResultScreen');
  }

  function apResetChallenge() {
    apInitGame();
    apShowScreen('apIntroScreen');
  }

  /* ═══════════════════════════════════════
     MOOD GENERATION LOGIC
  ═══════════════════════════════════════ */
 const mgState = {
    cameraActive: false,
    videoStream: null,
    detectionRunning: false,
    emotionHistory: [],
    stableEmotion: null,
    stableCount: 0,
    simulationInterval: null,
    frameCount: 0,
    emotionEmojis: {
      'Angry':'😠','Disgust':'😒','Fear':'😨',
      'Happy':'😊','Sad':'😟','Surprise':'😲','Neutral':'😐'
    },
    hrMessages: {
      'Happy':   { title:'😊 Great Energy Today!',       color:'rgba(0,212,160,0.2)',  message:'Your positive energy is contagious! This is a great time to collaborate, lead discussions, or tackle creative challenges. Keep up the excellent work!' },
      'Sad':     { title:'💙 We Notice You Might Be Down', color:'rgba(91,58,255,0.2)', message:'It\'s okay to have tough days. Consider taking a short break, talking to a colleague, or reaching out to our Employee Assistance Programme for support.' },
      'Angry':   { title:'🌬️ Take a Moment to Breathe',  color:'rgba(239,68,68,0.2)',  message:'Feeling frustrated is normal. Try stepping away briefly, practising deep breathing, or speaking with your manager about any workplace concerns.' },
      'Fear':    { title:'🤝 You\'re Not Alone',          color:'rgba(255,77,143,0.2)', message:'Anxiety can impact productivity. Our HR team is here to support you. Consider scheduling a check-in or exploring our wellness resources.' },
      'Disgust': { title:'🔍 Let\'s Address Concerns',   color:'rgba(245,158,11,0.2)', message:'If something at work is bothering you, our anonymous feedback channels are open. Your comfort and wellbeing matter to us.' },
      'Surprise':{ title:'✨ Something Exciting?',        color:'rgba(59,130,246,0.2)', message:'Positive surprises boost team energy! Share good news with your team and keep that momentum going through the rest of your day.' },
      'Neutral': { title:'⚖️ Steady and Focused',        color:'rgba(148,163,184,0.15)', message:'You\'re in a calm, focused state — ideal for deep work, analysis, and decision-making. A great time to tackle complex tasks.' },
    }
  };

  function mgShowScreen(id) {
    ['mgLandingScreen','mgDashboardScreen'].forEach(s => {
      document.getElementById(s).classList.remove('rs-active');
    });
    document.getElementById(id).classList.add('rs-active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function mgReset() {
    mgStopCamera();
    mgShowScreen('mgLandingScreen');
  }

  function mgStartApp() {
    mgShowScreen('mgDashboardScreen');
  }

  function mgGoBack() {
    mgStopCamera();
    mgShowScreen('mgLandingScreen');
  }

  /* Camera */
  async function mgStartCamera() {
    try {
      if (mgState.cameraActive) return;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        alert('Your browser does not support camera access. Please use Chrome, Firefox, Safari or Edge.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false
      });
      mgState.videoStream = stream;
      mgState.cameraActive = true;
      mgState.frameCount = 0;
      document.getElementById('mgStartBtn').textContent = 'Camera Active';
      document.getElementById('mgCamOverlay').classList.add('mg-hidden');
      mgUpdateStatus('running');
      mgProcessFrames();
    } catch (err) {
      alert('Camera access error: ' + err.message);
      mgUpdateStatus('stopped');
    }
  }

  function mgStopCamera() {
    if (mgState.videoStream) {
      mgState.videoStream.getTracks().forEach(t => t.stop());
      mgState.videoStream = null;
    }
    mgState.cameraActive = false;
    mgState.detectionRunning = false;
    clearInterval(mgState.simulationInterval);
    mgState.simulationInterval = null;
    mgState.emotionHistory = [];
    mgState.stableCount = 0;
    mgState.stableEmotion = null;
    mgState.frameCount = 0;
    const btn = document.getElementById('mgStartBtn');
    if (btn) btn.textContent = 'Start Camera';
    const overlay = document.getElementById('mgCamOverlay');
    if (overlay) overlay.classList.remove('mg-hidden');
    mgUpdateStatus('stopped');
    // Clear canvas
    const canvas = document.getElementById('mgVideoCanvas');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }

  function mgProcessFrames() {
    const canvas = document.getElementById('mgVideoCanvas');
    const video = document.createElement('video');
    video.srcObject = mgState.videoStream;
    video.play();
    canvas.width = 640; canvas.height = 480;
    const ctx = canvas.getContext('2d');
    
    const draw = async () => {
      if (!mgState.cameraActive) return;
      
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      // Process every 3rd frame to reduce API calls
      mgState.frameCount++;
      if (mgState.frameCount % 3 === 0) {
        try {
          const frameData = canvas.toDataURL('image/jpeg', 0.6);
          
          const response = await fetch('/emotion/api/detect-emotion', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              frame: frameData
            })
          });
          
          if (response.ok) {
            const data = await response.json();
            const emotion = data.emotion || 'Neutral';
            const confidence = data.confidence || 0;
            
            mgUpdateEmotionUI(emotion, confidence);
            
            // Handle stable emotion and HR message
            if (data.stable_emotion) {
              mgState.stableEmotion = data.stable_emotion;
              document.getElementById('mgStableEmotion').textContent = data.stable_emotion;
              if (data.hr_message) {
                mgShowHRMessage(data.stable_emotion, data.hr_message);
              }
            }
          }
        } catch (error) {
          console.error('Emotion detection error:', error);
        }
      }
      
      requestAnimationFrame(draw);
    };
    
    draw();
  }

  function mgUpdateEmotionUI(emotion, confidence) {
    document.getElementById('mgEmotionEmoji').textContent  = mgState.emotionEmojis[emotion] || '😐';
    document.getElementById('mgEmotionText').textContent   = emotion;
    document.getElementById('mgCurrentEmotion').textContent = emotion;

    const pct = Math.round(confidence * 100);
    document.getElementById('mgConfidencePct').textContent  = pct + '%';
    document.getElementById('mgConfBar').style.width        = pct + '%';

    mgUpdateStatus('detecting');
  }

  function mgShowHRMessage(emotion, message) {
    if (!message) {
      message = mgState.hrMessages[emotion];
    }
    if (!message) return;
    
    document.getElementById('mgNoMessage').style.display  = 'none';
    document.getElementById('mgHrMsgTitle').textContent   = message.title || message.title;
    document.getElementById('mgHrMsgText').textContent    = message.message || message.message;
    const box = document.getElementById('mgHrMessage');
    box.style.display = 'block';
    box.style.background = message.color || mgState.hrMessages[emotion].color;
    box.style.border = '1px solid rgba(255,255,255,0.1)';
  }

  function mgResetTracker() {
    mgState.emotionHistory = [];
    mgState.stableEmotion  = null;
    mgState.frameCount = 0;
    document.getElementById('mgStableEmotion').textContent = '—';
    document.getElementById('mgEmotionText').textContent   = 'Initializing…';
    document.getElementById('mgNoMessage').style.display   = 'block';
    document.getElementById('mgHrMessage').style.display   = 'none';
    
    // Call reset API endpoint
    fetch('/emotion/api/reset', {
      method: 'POST'
    }).catch(error => console.error('Reset error:', error));
    
    if (mgState.cameraActive) mgUpdateStatus('running');
  }

  function mgUpdateStatus(status) {
    const badge = document.getElementById('mgStatusBadge');
    if (!badge) return;
    badge.className = 'mg-status-badge';
    const map = {
      running:   ['mg-status-running',   '🟢 Running'],
      stopped:   ['mg-status-stopped',   '🔴 Stopped'],
      detecting: ['mg-status-detecting', '🔵 Detecting'],
    };
    const [cls, txt] = map[status] || map.stopped;
    badge.classList.add(cls);
    badge.textContent = txt;
  }

  // Stop cameras when navigating away from mood / caricature steps
  const _origGoStep = goStep;
  goStep = function(n) {
    if (n !== 'mg' && mgState.cameraActive) mgStopCamera();
    if (n !== 'caricature') caricatureStopCamera();
    _origGoStep(n);
  };


/* ═══════════════════════════════════════════════
   SECTION 2: PDF.JS RESUME VIEWER
═══════════════════════════════════════════════ */

/* ═══════════════════════════════════════════════
   SECTION 2: PDF.JS RESUME VIEWER
═══════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ── 1. PDF source paths ─────────────────────────────────────────
     Change these to match your actual server-relative (or absolute)
     URL paths once the files are hosted.  The D:/ paths only worked
     on the local Windows machine that served this page.
  ─────────────────────────────────────────────────────────────────*/
  var RS_PDF_SRCS = [
    'Resumes/Electronic.pdf',            // Resume 1
    'Resumes/MECHANICAL ENGINEER.pdf',   // Resume 2
    'Resumes/RIJO RESUME.pdf'            // Resume 3
  ];

  /* ── 2. Android / iOS detection ─────────────────────────────────*/
  var ua           = navigator.userAgent || '';
  var isAndroid    = /android/i.test(ua);
  var isIOS        = /iphone|ipad|ipod/i.test(ua);
  var isMobile     = isAndroid || isIOS;
  var hasPdfJs     = (typeof pdfjsLib !== 'undefined');

  // Android Chrome WebView cannot render PDFs inside iframes;
  // iOS Safari can, but PDF.js is still better for in-page reading.
  // Desktop browsers handle iframes fine, but PDF.js works there too.
  // Decision: always use PDF.js when available; fall back to iframe otherwise.
  var usePdfJs = hasPdfJs;

  /* ── 3. Render a PDF into a container div using PDF.js ──────────*/
  function renderPdfJs(container, src) {
    // Show loading spinner
    container.innerHTML =
      '<div class="rs-pdfjs-loading">' +
        '<div class="rs-pdfjs-spinner"></div>' +
        '<span>Loading resume…</span>' +
      '</div>';

    var scrollWrap = document.createElement('div');
    scrollWrap.className = 'rs-pdfjs-wrap';
    scrollWrap.style.display = 'none'; // show after first page renders

    // Determine pixel ratio for sharp rendering on retina / high-dpi screens
    var devicePixelRatio = window.devicePixelRatio || 1;

    pdfjsLib.getDocument(src).promise.then(function (pdf) {
      var totalPages = pdf.numPages;
      var rendered   = 0;

      function renderPage(pageNum) {
        pdf.getPage(pageNum).then(function (page) {
          // Scale to fill container width
          var containerWidth = container.offsetWidth || 320;
          var viewport0      = page.getViewport({ scale: 1 });
          var scale          = (containerWidth / viewport0.width) * devicePixelRatio;
          var viewport       = page.getViewport({ scale: scale });

          var canvas      = document.createElement('canvas');
          var ctx         = canvas.getContext('2d');
          canvas.width    = viewport.width;
          canvas.height   = viewport.height;
          // CSS size — display at logical (non-retina) size
          canvas.style.width  = (viewport.width  / devicePixelRatio) + 'px';
          canvas.style.height = (viewport.height / devicePixelRatio) + 'px';

          scrollWrap.appendChild(canvas);

          page.render({ canvasContext: ctx, viewport: viewport }).promise.then(function () {
            rendered++;
            if (rendered === 1) {
              // First page ready — swap loading spinner for scroll container
              container.innerHTML = '';
              container.appendChild(scrollWrap);
              scrollWrap.style.display = 'flex';
            }
            if (pageNum < totalPages) renderPage(pageNum + 1);
          });
        });
      }

      renderPage(1);

    }).catch(function (err) {
      console.warn('[PDF.js] Failed to load:', src, err);
      showFallback(container, src);
    });
  }

  /* ── 4. Fallback: iframe (desktop) or Open-button (mobile) ──────*/
  function showIframeFallback(container, src) {
    container.innerHTML =
      '<iframe src="' + src + '" class="rs-pdf-viewer" ' +
        'title="Resume PDF" style="width:100%;min-height:520px;height:100%;border:none;display:block;">' +
      '</iframe>';
  }

  function showFallback(container, src) {
    if (isMobile) {
      // Mobile: iframe won't render a PDF → provide a clear Open button
      container.innerHTML =
        '<div class="rs-pdfjs-error">' +
          '<div class="err-icon">📄</div>' +
          '<p>Tap the button below to open and read this resume.</p>' +
          '<a href="' + src + '" target="_blank" rel="noopener">' +
            '<button class="rs-pdfjs-open-btn">Open Resume ↗</button>' +
          '</a>' +
        '</div>';
    } else {
      showIframeFallback(container, src);
    }
  }

  /* ── 5. Initialise all three resume PDF wrappers ────────────────*/
  function rsPdfInit() {
    RS_PDF_SRCS.forEach(function (src, idx) {
      var wrap = document.getElementById('rsPdfWrap' + (idx + 1));
      if (!wrap) return;

      if (usePdfJs) {
        renderPdfJs(wrap, src);
      } else {
        showFallback(wrap, src);
      }
    });
  }

  /* ── 6. Run after DOM is ready ──────────────────────────────────
     rsStartChallenge() shows the challenge screen; we initialise
     the PDF viewers either on DOMContentLoaded (so they start
     loading in the background) or lazily if that already fired.
  ─────────────────────────────────────────────────────────────────*/
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', rsPdfInit);
  } else {
    rsPdfInit();
  }

  // Also re-init when the challenge screen becomes visible,
  // in case the container had zero width on first load.
  var _origRsStartChallenge = window.rsStartChallenge;
  window.rsStartChallenge = function () {
    if (typeof _origRsStartChallenge === 'function') _origRsStartChallenge();
    // Small delay lets the screen animation complete so offsetWidth is correct
    setTimeout(rsPdfInit, 350);
  };

})();


/* ═══════════════════════════════════════════════
   SECTION 3: REGISTRATION MODAL
═══════════════════════════════════════════════ */

/* ═══════════════════════════════════════════════
   SECTION 3: REGISTRATION MODAL
═══════════════════════════════════════════════ */

function regOpenModal() {
  const overlay = document.getElementById('regOverlay');
  overlay.classList.add('reg-open');
  document.body.style.overflow = 'hidden';
  // Reset form & message each time
  document.getElementById('regForm').reset();
  const msg = document.getElementById('reg-msg');
  msg.className = 'reg-msg';
  msg.textContent = '';
  // Focus first field after animation
  setTimeout(() => {
    const first = document.getElementById('reg-name');
    if (first) first.focus();
  }, 380);
}

function regCloseModal() {
  document.getElementById('regOverlay').classList.remove('reg-open');
  document.body.style.overflow = '';
}

// Close on Escape key
document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') regCloseModal();
});

function regShowMsg(text, type) {
  const msg = document.getElementById('reg-msg');
  msg.textContent = text;
  msg.className = 'reg-msg show ' + type;
}

function regSubmit() {
  const name    = document.getElementById('reg-name').value.trim();
  const company = document.getElementById('reg-company').value.trim();
  const email   = document.getElementById('reg-email').value.trim();
  const phone   = document.getElementById('reg-phone').value.trim();

  // Basic validation
  if (!name || !company || !email) {
    regShowMsg('❌ Please fill in all required fields.', 'error');
    return;
  }
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!emailOk) {
    regShowMsg('❌ Please enter a valid email address.', 'error');
    return;
  }
  const phoneOk = !phone || /^[+\d][\d\s\-().]{6,19}$/.test(phone);
  if (!phoneOk) {
    regShowMsg('❌ Please enter a valid phone number.', 'error');
    return;
  }

  // Disable button + show success
  const btn = document.getElementById('reg-submit-btn');
  btn.disabled = true;
  btn.innerHTML = '<span>✅</span> Registered!';
  regShowMsg('🎉 Welcome, ' + name + '! Taking you to the AI Experience Studio…', 'success');

  // After short pause: close modal and navigate to step-2
  setTimeout(function() {
    regCloseModal();
    btn.disabled = false;
    btn.innerHTML = '<span>🚀</span> Start My AI Experience';
    goStep(2);
  }, 1600);
}
