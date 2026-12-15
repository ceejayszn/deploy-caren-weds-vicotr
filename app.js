(function () {
  'use strict';

  (function initBgMusic() {
    const AUDIO_KEY = 'weddingBgMusicPlaying';
    const TIME_KEY  = 'weddingBgMusicTime';
    const audio = document.getElementById('bgAudio');
    if (!audio) return;

    const isExplicitlyPaused = sessionStorage.getItem(AUDIO_KEY) === 'false';
    const savedTime = parseFloat(sessionStorage.getItem(TIME_KEY) || '0');

    function syncBtn(playing) {
      const btn = document.getElementById('audioToggleBtn');
      if (!btn) return;
      const mutedIcon   = btn.querySelector('.audio-icon-muted');
      const playingIcon = btn.querySelector('.audio-icon-playing');
      const label       = btn.querySelector('.audio-label');
      if (mutedIcon)   mutedIcon.style.display   = playing ? 'none' : '';
      if (playingIcon) playingIcon.style.display  = playing ? ''     : 'none';
      if (label)       label.textContent          = playing ? 'Pause \u266b' : 'Play Music';
      btn.style.background = playing ? 'rgba(199, 91, 102, 0.45)' : '';
      btn.setAttribute('title', playing ? 'Pause ambient music' : 'Play ambient music');
      btn.setAttribute('aria-label', playing ? 'Pause ambient music' : 'Play ambient music');
    }

    let unlockBound = false;

    function cleanupListeners() {
      if (!unlockBound) return;
      unlockBound = false;
      window.removeEventListener('click', unlock, true);
      window.removeEventListener('touchstart', unlock, true);
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('scroll', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    }

    function unlock(e) {
      if (sessionStorage.getItem(AUDIO_KEY) === 'false') return;
      const btn = document.getElementById('audioToggleBtn');
      if (e && btn && btn.contains(e.target)) return;
      audio.volume = 0.55;
      audio.play().then(() => {
        syncBtn(true);
        sessionStorage.setItem(AUDIO_KEY, 'true');
        cleanupListeners();
      }).catch(() => {});
    }

    function bindUnlockListeners() {
      if (unlockBound) return;
      unlockBound = true;
      window.addEventListener('click', unlock, true);
      window.addEventListener('touchstart', unlock, true);
      window.addEventListener('pointerdown', unlock, true);
      window.addEventListener('scroll', unlock, true);
      window.addEventListener('keydown', unlock, true);
    }

    function tryPlay() {
      if (sessionStorage.getItem(AUDIO_KEY) === 'false') return;
      audio.volume = 0.55;
      const p = audio.play();
      if (p !== undefined) {
        p.then(() => {
          syncBtn(true);
          sessionStorage.setItem(AUDIO_KEY, 'true');
          cleanupListeners();
        }).catch(() => {
          syncBtn(false);
          bindUnlockListeners();
        });
      }
    }

    function setupWelcomePopup() {
      const popup = document.getElementById('welcomeMusicPopup');
      const thankYouBtn = document.getElementById('welcomePopupBtn');
      if (!popup || !thankYouBtn) return;

      if (sessionStorage.getItem('vc_welcome_entered') === '1') {
        popup.style.display = 'none';
        return;
      }

      popup.style.display = 'flex';
      document.body.style.overflow = 'hidden';
      requestAnimationFrame(() => {
        popup.classList.add('open');
      });

      function dismissAndPlay() {
        sessionStorage.setItem('vc_welcome_entered', '1');
        sessionStorage.setItem(AUDIO_KEY, 'true');
        cleanupListeners();
        audio.volume = 0.55;
        const p = audio.play();
        if (p !== undefined) {
          p.then(() => syncBtn(true)).catch(() => syncBtn(false));
        }
        popup.classList.remove('open');
        document.body.style.overflow = '';
        setTimeout(() => {
          popup.style.display = 'none';
        }, 340);
      }

      thankYouBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        dismissAndPlay();
      });

      popup.addEventListener('click', (e) => {
        if (e.target === popup) dismissAndPlay();
      });
    }

    function restoreAndPlay() {
      if (savedTime > 0 && Math.abs(audio.currentTime - savedTime) > 0.5) {
        try { audio.currentTime = savedTime; } catch (e) {}
      }
      tryPlay();
    }

    audio.addEventListener('timeupdate', () => {
      if (!audio.paused) {
        sessionStorage.setItem(TIME_KEY, audio.currentTime);
      }
    });

    window.addEventListener('pagehide', () => {
      sessionStorage.setItem(TIME_KEY, audio.currentTime);
      sessionStorage.setItem(AUDIO_KEY, audio.paused ? 'false' : 'true');
    });

    if (audio.readyState >= 1) {
      restoreAndPlay();
    } else {
      audio.addEventListener('loadedmetadata', restoreAndPlay, { once: true });
    }

    if (!isExplicitlyPaused) {
      tryPlay();
    }

    audio.addEventListener('play', () => syncBtn(true));
    audio.addEventListener('pause', () => syncBtn(false));

    function setupToggleBtn() {
      const btn = document.getElementById('audioToggleBtn');
      if (!btn) return;
      syncBtn(!audio.paused);
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (audio.paused) {
          sessionStorage.setItem(AUDIO_KEY, 'true');
          audio.volume = 0.55;
          const p = audio.play();
          if (p && p.catch) p.catch(() => {});
          syncBtn(true);
        } else {
          audio.pause();
          sessionStorage.setItem(AUDIO_KEY, 'false');
          sessionStorage.setItem(TIME_KEY, audio.currentTime);
          syncBtn(false);
        }
      });
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        setupToggleBtn();
        setupWelcomePopup();
      });
    } else {
      setupToggleBtn();
      setupWelcomePopup();
    }
  })();

  (function initVenueCarousels() {
    document.querySelectorAll('.venue-carousel').forEach(carousel => {
      const slides = carousel.querySelectorAll('.venue-carousel-slide');
      const dots = carousel.querySelectorAll('.dot');
      const container = carousel.closest('.venue-card') || carousel.parentElement;
      const thumbs = container ? container.querySelectorAll('.venue-thumb') : [];
      let cur = 0;

      function goTo(n) {
        if (slides[cur]) slides[cur].classList.remove('active');
        if (dots[cur]) dots[cur].classList.remove('active');
        if (thumbs[cur]) thumbs[cur].classList.remove('active');
        cur = (n + slides.length) % slides.length;
        if (slides[cur]) slides[cur].classList.add('active');
        if (dots[cur]) dots[cur].classList.add('active');
        if (thumbs[cur]) thumbs[cur].classList.add('active');
      }

      carousel.querySelector('.prev') && carousel.querySelector('.prev').addEventListener('click', () => goTo(cur - 1));
      carousel.querySelector('.next') && carousel.querySelector('.next').addEventListener('click', () => goTo(cur + 1));
      dots.forEach(d => d.addEventListener('click', () => goTo(+d.dataset.idx)));
      thumbs.forEach(t => t.addEventListener('click', () => goTo(+t.dataset.idx)));
    });
  })();

  const WEDDING_DATE = new Date('2026-12-16T10:00:00+03:00').getTime();

  const STORAGE_RSVPS_KEY = 'vic_carren_wedding_rsvps';
  const STORAGE_MY_RSVP_KEY = 'vic_carren_my_rsvp';

  function initCountdown() {
    const daysEl = document.getElementById('days');
    const hoursEl = document.getElementById('hours');
    const minsEl = document.getElementById('minutes');
    const secsEl = document.getElementById('seconds');

    if (!daysEl || !hoursEl || !minsEl || !secsEl) return;

    function update() {
      const now = Date.now();
      const distance = WEDDING_DATE - now;

      if (distance < 0) {
        daysEl.textContent = '00';
        hoursEl.textContent = '00';
        minsEl.textContent = '00';
        secsEl.textContent = '00';
        return;
      }

      const days = Math.floor(distance / (1000 * 60 * 60 * 24));
      const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);

      daysEl.textContent = String(days).padStart(2, '0');
      hoursEl.textContent = String(hours).padStart(2, '0');
      minsEl.textContent = String(minutes).padStart(2, '0');
      secsEl.textContent = String(seconds).padStart(2, '0');
    }

    update();
    setInterval(update, 1000);
  }

  class PetalSystem {
    constructor(canvasId) {
      this.canvas = document.getElementById(canvasId);
      if (!this.canvas) return;
      this.ctx = this.canvas.getContext('2d');
      this.leaves = [];
      this.maxLeaves = 22;
      this.active = true;
      this.animId = null;

      this.resize();
      window.addEventListener('resize', () => this.resize());
      this.initLeaves();
      this.loop();
    }

    resize() {
      if (!this.canvas) return;
      this.width = this.canvas.width = window.innerWidth || document.documentElement.clientWidth || 1200;
      this.height = this.canvas.height = window.innerHeight || document.documentElement.clientHeight || 800;
    }

    initLeaves() {
      this.leaves = [];
      for (let i = 0; i < this.maxLeaves; i++) {

        this.leaves.push(this.createLeaf(true));
      }
    }

    createLeaf(scatterY) {
      if (scatterY === undefined) scatterY = false;

      const purpleTones = [
        { r: 158, g: 87,  b: 210, name: 'lilac' },
        { r: 126, g: 52,  b: 181, name: 'amethyst' },
        { r: 102, g: 34,  b: 153, name: 'violet' },
        { r: 180, g: 126, b: 229, name: 'lavender' },
        { r: 86,  g: 22,  b: 133, name: 'deepPurple' },
        { r: 201, g: 160, b: 240, name: 'mistPurple' }
      ];
      const tone = purpleTones[Math.floor(Math.random() * purpleTones.length)];

      const screenW = this.width || window.innerWidth || 1200;
      const screenH = this.height || window.innerHeight || 800;

      return {
        x: Math.random() * screenW,
        y: scatterY ? Math.random() * screenH : -35,
        size: 14 + Math.random() * 15,
        speedY: 0.8 + Math.random() * 1.4,
        speedX: -0.5 + Math.random() * 1.0,
        rotation: Math.random() * 360,
        rotationSpeed: -1.8 + Math.random() * 3.6,
        flipAngle: Math.random() * Math.PI * 2,
        flipSpeed: 0.02 + Math.random() * 0.035,
        tiltAngle: Math.random() * Math.PI * 2,
        tiltSpeed: 0.015 + Math.random() * 0.025,
        swaySpeed: 0.012 + Math.random() * 0.02,
        swayAngle: Math.random() * Math.PI * 2,
        opacity: 0.65 + Math.random() * 0.32,
        color: tone
      };
    }

    loop() {
      if (!this.active) return;
      this.ctx.clearRect(0, 0, this.width, this.height);

      for (let i = 0; i < this.leaves.length; i++) {
        const leaf = this.leaves[i];
        leaf.swayAngle += leaf.swaySpeed;
        leaf.flipAngle += leaf.flipSpeed;
        leaf.tiltAngle += leaf.tiltSpeed;
        leaf.x += Math.sin(leaf.swayAngle) * 1.35 + leaf.speedX;
        leaf.y += leaf.speedY;
        leaf.rotation += leaf.rotationSpeed;

        if (leaf.y > this.height + 40 || leaf.x < -50 || leaf.x > this.width + 50) {
          this.leaves[i] = this.createLeaf(false);
          continue;
        }

        const scaleY = Math.cos(leaf.flipAngle);
        const scaleX = Math.cos(leaf.tiltAngle) * 0.35 + 0.65;
        const s = leaf.size;
        const { r, g, b } = leaf.color;
        const op = leaf.opacity;

        this.ctx.save();
        this.ctx.translate(leaf.x, leaf.y);
        this.ctx.rotate((leaf.rotation * Math.PI) / 180);
        this.ctx.scale(Math.max(0.18, Math.abs(scaleX)), Math.max(0.15, Math.abs(scaleY)));

        this.ctx.beginPath();
        this.ctx.moveTo(0, s * 0.85);
        this.ctx.quadraticCurveTo(s * 0.08, s * 1.15, s * 0.14, s * 1.38);
        this.ctx.strokeStyle = 'rgba(' + Math.max(0, r - 35) + ', ' + Math.max(0, g - 35) + ', ' + Math.max(0, b - 35) + ', ' + op + ')';
        this.ctx.lineWidth = 1.6;
        this.ctx.stroke();

        this.ctx.beginPath();
        this.ctx.moveTo(0, -s * 1.25);
        this.ctx.bezierCurveTo(-s * 0.82, -s * 0.65, -s * 0.88, s * 0.45, 0, s * 0.85);
        this.ctx.fillStyle = 'rgba(' + r + ', ' + g + ', ' + b + ', ' + op + ')';
        this.ctx.fill();

        const darkR = Math.max(0, r - 28);
        const darkG = Math.max(0, g - 28);
        const darkB = Math.max(0, b - 28);
        this.ctx.beginPath();
        this.ctx.moveTo(0, -s * 1.25);
        this.ctx.bezierCurveTo(s * 0.82, -s * 0.65, s * 0.88, s * 0.45, 0, s * 0.85);
        this.ctx.fillStyle = 'rgba(' + darkR + ', ' + darkG + ', ' + darkB + ', ' + (op * 0.96) + ')';
        this.ctx.fill();

        this.ctx.beginPath();
        this.ctx.moveTo(0, -s * 1.2);
        this.ctx.lineTo(0, s * 0.85);
        this.ctx.strokeStyle = 'rgba(255, 255, 255, ' + (op * 0.65) + ')';
        this.ctx.lineWidth = 1.2;
        this.ctx.stroke();

        const veinSteps = 4;
        for (let v = 1; v <= veinSteps; v++) {
          const yPos = -s * 0.85 + (v * (s * 1.55) / (veinSteps + 1));
          const span = s * 0.48 * Math.sin((v / (veinSteps + 1)) * Math.PI);

          this.ctx.beginPath();
          this.ctx.moveTo(0, yPos);
          this.ctx.lineTo(-span, yPos - s * 0.22);
          this.ctx.strokeStyle = 'rgba(255, 255, 255, ' + (op * 0.42) + ')';
          this.ctx.lineWidth = 0.9;
          this.ctx.stroke();

          this.ctx.beginPath();
          this.ctx.moveTo(0, yPos);
          this.ctx.lineTo(span, yPos - s * 0.22);
          this.ctx.strokeStyle = 'rgba(255, 255, 255, ' + (op * 0.42) + ')';
          this.ctx.lineWidth = 0.9;
          this.ctx.stroke();
        }

        this.ctx.restore();
      }

      this.animId = requestAnimationFrame(() => this.loop());
    }

    toggle() {
      this.active = !this.active;
      if (this.active) {
        this.loop();
      } else {
        cancelAnimationFrame(this.animId);
        this.ctx.clearRect(0, 0, this.width, this.height);
      }
      return this.active;
    }
  }

  function launchConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#E0828A', '#C75B66', '#C5A059', '#DFC488', '#FFD1DC', '#FFFFFF'];
    const particles = [];
    const count = 90;

    for (let i = 0; i < count; i++) {
      particles.push({
        x: canvas.width / 2,
        y: canvas.height * 0.6,
        vx: (Math.random() - 0.5) * 16,
        vy: -8 - Math.random() * 12,
        size: 6 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        vr: (Math.random() - 0.5) * 10,
        alpha: 1,
        gravity: 0.35
      });
    }

    let frames = 0;
    function render() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;

      for (let p of particles) {
        p.vy += p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vr;
        p.alpha -= 0.009;

        if (p.alpha > 0) {
          alive = true;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rotation * Math.PI) / 180);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
          ctx.restore();
        }
      }

      frames++;
      if (alive && frames < 180) {
        requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }

    requestAnimationFrame(render);
  }

  function initRsvpModule() {
    const form = document.getElementById('weddingRsvpForm');
    const successBox = document.getElementById('rsvpSuccessBox');
    const guestCountInput = document.getElementById('guestCount');
    const decBtn = document.getElementById('decreaseGuestsBtn');
    const incBtn = document.getElementById('increaseGuestsBtn');
    const attendingGroup = document.getElementById('attendingCountGroup');
    const dietaryGroup = document.getElementById('dietaryGroup');
    const attendeeCountEl = document.getElementById('attendeeCount');
    const attendeeDrawer = document.getElementById('attendeeDrawer');
    const toggleDrawerBtn = document.getElementById('toggleAttendeeListBtn');
    const closeDrawerBtn = document.getElementById('closeAttendeeDrawerBtn');
    const attendeeListContainer = document.getElementById('attendeeListContainer');
    const exportCsvBtn = document.getElementById('exportCsvBtn');
    const editRsvpBtn = document.getElementById('editRsvpBtn');
    const downloadPassBtn = document.getElementById('downloadPassBtn');

    if (!form) return;

    if (decBtn && incBtn && guestCountInput) {
      decBtn.addEventListener('click', () => {
        let val = parseInt(guestCountInput.value, 10) || 1;
        if (val > 1) guestCountInput.value = val - 1;
      });
      incBtn.addEventListener('click', () => {
        let val = parseInt(guestCountInput.value, 10) || 1;
        if (val < 10) guestCountInput.value = val + 1;
      });
    }

    const attendanceRadios = form.querySelectorAll('input[name="willAttend"]');
    attendanceRadios.forEach(radio => {
      radio.addEventListener('change', (e) => {
        const isAttending = e.target.value === "Yes, I'll be there";
        if (attendingGroup) attendingGroup.style.display = isAttending ? 'flex' : 'none';
        if (dietaryGroup) dietaryGroup.style.display = isAttending ? 'flex' : 'none';
      });
    });

    function getStoredRsvps() {
      try {
        const raw = localStorage.getItem(STORAGE_RSVPS_KEY);
        return raw ? JSON.parse(raw) : [];
      } catch (e) {
        return [];
      }
    }

    function saveRsvps(list) {
      try {
        localStorage.setItem(STORAGE_RSVPS_KEY, JSON.stringify(list));
      } catch (e) {
        console.error('LocalStorage write failed:', e);
      }
    }

    function updateAttendeeCounter() {
      const list = getStoredRsvps();
      if (attendeeCountEl) {
        attendeeCountEl.textContent = list.length;
      }
    }

    function renderAttendeeDrawer() {
      const list = getStoredRsvps();
      if (!attendeeListContainer) return;

      if (list.length === 0) {
        attendeeListContainer.innerHTML = '<p class="empty-guest-text">No responses submitted yet. Be the first to RSVP!</p>';
        return;
      }

      attendeeListContainer.innerHTML = list.map(item => `
        <div class="attendee-row">
          <div>
            <div class="attendee-name">${escapeHtml(item.name)}</div>
            <div style="font-size: 0.78rem; color: #888;">
              ${item.isAttending ? `Party of ${item.guests}` : 'Unable to attend'}
            </div>
          </div>
          <span class="attendee-badge ${item.isAttending ? 'attending' : 'declined'}">
            ${item.isAttending ? 'Attending' : 'Declined'}
          </span>
        </div>
      `).join('');
    }

    updateAttendeeCounter();

    const savedMyRsvp = localStorage.getItem(STORAGE_MY_RSVP_KEY);
    if (savedMyRsvp) {
      try {
        const myData = JSON.parse(savedMyRsvp);
        showConfirmation(myData);
      } catch (e) {

      }
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      let hasError = false;

      const nameInput = document.getElementById('guestName');
      const nameGroup = nameInput.closest('.form-group');
      if (!nameInput.value.trim()) {
        nameGroup.classList.add('has-error');
        hasError = true;
      } else {
        nameGroup.classList.remove('has-error');
      }

      const phoneInput = document.getElementById('guestPhone');
      const phoneGroup = phoneInput.closest('.form-group');
      const phoneClean = phoneInput.value.trim().replace(/[\s\-\(\)]/g, '');
      if (!phoneClean || phoneClean.length < 6) {
        phoneGroup.classList.add('has-error');
        hasError = true;
      } else {
        phoneGroup.classList.remove('has-error');
      }

      const selectedAttendance = form.querySelector('input[name="willAttend"]:checked');
      const attendGroup = form.querySelector('input[name="willAttend"]').closest('.form-group');
      if (!selectedAttendance) {
        attendGroup.classList.add('has-error');
        hasError = true;
      } else {
        attendGroup.classList.remove('has-error');
      }

      const isAttending = selectedAttendance && selectedAttendance.value === "Yes, I'll be there";

      if (hasError) {

        const firstError = form.querySelector('.has-error');
        if (firstError) {
          firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return;
      }

      const emailInput = document.getElementById('guestEmail');
      const dietaryInput = document.getElementById('dietaryNotes');

      const rsvpData = {
        id: 'rsvp_' + Date.now(),
        name: nameInput.value.trim(),
        phone: phoneInput.value.trim(),
        email: emailInput ? emailInput.value.trim() : '',
        attendance: selectedAttendance.value,
        isAttending: isAttending,
        guests: isAttending ? (parseInt(guestCountInput.value, 10) || 1) : 0,
        dietary: dietaryInput ? dietaryInput.value.trim() : '',
        timestamp: new Date().toISOString()
      };

      const rsvpList = getStoredRsvps();

      const existingIdx = rsvpList.findIndex(item => item.phone === rsvpData.phone || (item.name.toLowerCase() === rsvpData.name.toLowerCase()));
      if (existingIdx >= 0) {
        rsvpList[existingIdx] = rsvpData;
      } else {
        rsvpList.unshift(rsvpData);
      }
      saveRsvps(rsvpList);
      localStorage.setItem(STORAGE_MY_RSVP_KEY, JSON.stringify(rsvpData));

      try {
        const netlifyParams = new URLSearchParams();
        netlifyParams.append('form-name', 'wedding-rsvp');
        netlifyParams.append('guestName', rsvpData.name);
        netlifyParams.append('guestPhone', rsvpData.phone);
        netlifyParams.append('willAttend', rsvpData.attendance);
        netlifyParams.append('guestCount', String(rsvpData.guests));
        netlifyParams.append('guestEmail', rsvpData.email || '');
        if (rsvpData.dietary) {
          netlifyParams.append('dietaryNotes', rsvpData.dietary);
        }

        fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: netlifyParams.toString()
        }).catch(() => {});
      } catch (e) {}

      updateAttendeeCounter();

      if (isAttending) {
        launchConfetti();
      }

      showConfirmation(rsvpData);
    });

    function showConfirmation(data) {
      form.style.display = 'none';
      successBox.style.display = 'block';

      document.getElementById('ticketName').textContent = data.name;
      document.getElementById('ticketAttendance').textContent = data.attendance;
      document.getElementById('ticketGuests').textContent = data.isAttending ? `${data.guests} Guest(s)` : '0';
      const tTr = document.getElementById('ticketTransport'); if (tTr) tTr.textContent = '';

      const badge = document.getElementById('ticketStatusBadge');
      if (badge) {
        badge.textContent = data.isAttending ? 'Attending' : 'Not Attending';
        badge.style.background = data.isAttending ? '#E8F5E9' : '#FFEBEE';
        badge.style.color = data.isAttending ? '#2E7D32' : '#C62828';
      }

      const messageEl = document.getElementById('successDetailMessage');
      if (messageEl) {
        messageEl.textContent = data.isAttending
          ? `We are so excited to celebrate with you on Wednesday, 16 December 2026, ${data.name}! A reminder and ceremony details will be sent to your contact info.`
          : `Thank you for letting us know, ${data.name}. You will be warmly remembered in our hearts as we begin this new chapter.`;
      }

      successBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    if (editRsvpBtn) {
      editRsvpBtn.addEventListener('click', () => {
        form.style.display = 'flex';
        successBox.style.display = 'none';
        form.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    if (downloadPassBtn) {
      downloadPassBtn.addEventListener('click', () => {
        const myDataRaw = localStorage.getItem(STORAGE_MY_RSVP_KEY);
        if (!myDataRaw) return;
        const myData = JSON.parse(myDataRaw);

        const passContent = `
========================================
     VIC & CARREN'S WEDDING PASS
       Kay weds' Victor 💕
========================================
Guest: ${myData.name}
Phone: ${myData.phone}
Status: ${myData.attendance}
Party Size: ${myData.isAttending ? myData.guests : '0'}
Date: Wednesday, 16 December 2026 • 10:00 AM EAT
Venue: Infinite Green Events Garden, Kiamunyi, Nakuru, Kenya
Directions: https://maps.app.goo.gl/vGDfag2cUTghA8px8
Notes: ${myData.dietary ? 'Dietary: ' + myData.dietary : 'None'}
========================================
Thank you for celebrating with us!
        `.trim();

        const blob = new Blob([passContent], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Vic_Carren_Wedding_Pass_${myData.name.replace(/\s+/g, '_')}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      });
    }

    if (toggleDrawerBtn && attendeeDrawer) {
      toggleDrawerBtn.addEventListener('click', () => {
        renderAttendeeDrawer();
        attendeeDrawer.style.display = attendeeDrawer.style.display === 'none' ? 'block' : 'none';
      });
    }

    if (closeDrawerBtn && attendeeDrawer) {
      closeDrawerBtn.addEventListener('click', () => {
        attendeeDrawer.style.display = 'none';
      });
    }

    if (exportCsvBtn) {
      exportCsvBtn.addEventListener('click', () => {
        const list = getStoredRsvps();
        if (list.length === 0) {
          alert('No RSVP data to export yet.');
          return;
        }

        const headers = ['Name', 'Phone', 'Email', 'Attendance', 'Is Attending', 'Guest Count', 'Dietary Restrictions', 'Date Submitted'];
        const rows = list.map(item => [
          `"${(item.name || '').replace(/"/g, '""')}"`,
          `"${(item.phone || '').replace(/"/g, '""')}"`,
          `"${(item.email || '').replace(/"/g, '""')}"`,
          `"${(item.attendance || '').replace(/"/g, '""')}"`,
          item.isAttending ? 'YES' : 'NO',
          item.guests || 0,
          `"${(item.dietary || '').replace(/"/g, '""')}"`,
          `"${item.timestamp || ''}"`
        ]);

        const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Vic_Carren_Wedding_RSVPs_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      });
    }
  }

  function initGallery() {
    const filterBtns = document.querySelectorAll('.filter-btn');
    const items = document.querySelectorAll('.gallery-item');
    const modal = document.getElementById('lightboxModal');
    const lightboxImg = document.getElementById('lightboxImg');
    const lightboxCaption = document.getElementById('lightboxCaption');
    const lightboxVideo = document.getElementById('lightboxVideo');
    const closeBtn = document.getElementById('lightboxCloseBtn');
    const prevBtn = document.getElementById('lightboxPrevBtn');
    const nextBtn = document.getElementById('lightboxNextBtn');

    if (!modal) return;

    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const category = btn.getAttribute('data-filter');
        items.forEach(item => {
          if (category === 'all' || item.getAttribute('data-category') === category) {
            item.style.display = 'block';
          } else {
            item.style.display = 'none';
          }
        });
      });
    });

    let currentIndex = 0;
    const galleryData = Array.from(items).map(item => {
      const img = item.querySelector('img');
      const captionEl = item.querySelector('.gallery-caption');
      const videoSrc = item.getAttribute('data-video-src');
      return {
        src: img ? img.src : '',
        caption: captionEl ? captionEl.textContent : '',
        isVideo: Boolean(videoSrc),
        videoSrc: videoSrc || ''
      };
    });

    function getVisibleIndices() {
      const visible = [];
      items.forEach((item, i) => {
        if (item.style.display !== 'none') visible.push(i);
      });
      return visible.length ? visible : Array.from({length: items.length}, (_, i) => i);
    }

    function showPhoto(idx) {
      if (idx < 0) idx = galleryData.length - 1;
      if (idx >= galleryData.length) idx = 0;
      currentIndex = idx;
      const data = galleryData[idx];

      if (data.isVideo && lightboxVideo) {
        if (lightboxImg) lightboxImg.style.display = 'none';
        lightboxVideo.style.display = 'block';
        lightboxVideo.src = data.videoSrc;
        lightboxVideo.play().catch(() => {});
      } else {
        if (lightboxVideo) {
          lightboxVideo.pause();
          lightboxVideo.style.display = 'none';
          lightboxVideo.src = '';
        }
        if (lightboxImg) {
          lightboxImg.style.display = 'block';
          lightboxImg.src = data.src;
        }
      }

      if (lightboxCaption) {
        lightboxCaption.textContent = data.caption;
      }
    }

    function stepPhoto(direction) {
      const visible = getVisibleIndices();
      const pos = visible.indexOf(currentIndex);
      let nextPos = (pos === -1 ? 0 : pos) + direction;
      if (nextPos < 0) nextPos = visible.length - 1;
      if (nextPos >= visible.length) nextPos = 0;
      showPhoto(visible[nextPos]);
    }

    items.forEach((item, index) => {
      item.addEventListener('click', () => {
        showPhoto(index);
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
      });
    });

    function closeModal() {
      modal.classList.remove('active');
      document.body.style.overflow = '';
      if (lightboxVideo) {
        lightboxVideo.pause();
        lightboxVideo.src = '';
      }
    }

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (prevBtn) prevBtn.addEventListener('click', () => stepPhoto(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => stepPhoto(1));

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    window.addEventListener('keydown', (e) => {
      if (!modal.classList.contains('active')) return;
      if (e.key === 'Escape') closeModal();
      if (e.key === 'ArrowLeft') stepPhoto(-1);
      if (e.key === 'ArrowRight') stepPhoto(1);
    });
  }

  function initNavigation() {
    const menuBtn = document.getElementById('mobileMenuBtn');
    const navMenu = document.getElementById('navMenu');
    const navLinks = document.querySelectorAll('.nav-link');
    const header = document.querySelector('.site-header');

    if (header) {
      const handleScroll = () => {
        if (window.scrollY > 15) {
          header.classList.add('scrolled');
        } else {
          header.classList.remove('scrolled');
        }
      };
      window.addEventListener('scroll', handleScroll, { passive: true });
      handleScroll();
    }

    if (menuBtn && navMenu) {
      menuBtn.addEventListener('click', () => {
        const isOpen = navMenu.classList.toggle('open');
        menuBtn.setAttribute('aria-expanded', String(isOpen));
      });

      navLinks.forEach(link => {
        link.addEventListener('click', () => {
          navMenu.classList.remove('open');
          menuBtn.setAttribute('aria-expanded', 'false');
        });
      });
    }

    const hasAnchorNavLinks = Array.from(navLinks).some(link => {
      const href = link.getAttribute('href') || '';
      return href.startsWith('#') && href.length > 1;
    });
    if (!hasAnchorNavLinks) return;

    const sections = document.querySelectorAll('section[id]');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const currentId = entry.target.getAttribute('id');
          navLinks.forEach(link => {
            const href = link.getAttribute('href') || '';
            if (!href.startsWith('#')) return;
            if (href === `#${currentId}`) {
              link.classList.add('active');
            } else {
              link.classList.remove('active');
            }
          });
        }
      });
    }, {
      rootMargin: '-30% 0px -60% 0px'
    });

    sections.forEach(sec => observer.observe(sec));
  }

  function initWeddingDayConfig() {
    if (!document.body.classList.contains('page-welcome')) return;

    const CONFIG_STORAGE_KEY = 'vic_carren_wedding_day_config';

    function setText(id, val) {
      if (val === undefined || val === null) return;
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    }

    function setHref(id, url) {
      if (!url) return;
      const el = document.getElementById(id);
      if (el) el.setAttribute('href', url);
    }

    function setVisible(elOrId, visible) {
      const el = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
      if (el) el.style.display = visible ? '' : 'none';
    }

    function isSafeUrl(url) {
      if (!url || typeof url !== 'string') return false;
      const trimmed = url.trim();
      if (!trimmed) return false;
      if (/^(https?:|mailto:|tel:)/i.test(trimmed)) return true;
      return !/^[a-z][a-z0-9+.-]*:/i.test(trimmed);
    }

    function applyConfig(cfg, isLocalPreview) {
      if (!cfg || typeof cfg !== 'object') return;

      const sec = cfg.sections || {};
      const isOn = (key) => sec[key] !== false;

      if (!isOn('welcomePopup')) {
        const popup = document.getElementById('welcomeMusicPopup');
        if (popup) {
          popup.classList.remove('open');
          popup.style.display = 'none';
          document.body.style.overflow = '';
        }
      }

      setVisible('countdown', isOn('countdown'));
      setVisible('essentials', isOn('essentials'));

      if (cfg.announcementText) {
        const ann = document.getElementById('wdAnnouncementText');
        if (ann) ann.textContent = '✨ ' + cfg.announcementText.replace(/^✨\s*/, '');
      }

      if (cfg.hero) {
        setText('wdHeroBadge', cfg.hero.badge);
        setText('wdHeroGreeting', cfg.hero.greeting);
        setText('wdHeroLead', cfg.hero.lead);
        setText('wdHeroSublead', cfg.hero.sublead);
        setText('wdDateEyebrow', cfg.hero.dateEyebrow);
        setText('wdDateMain', cfg.hero.dateMain);
        setText('wdVenuePreview', cfg.hero.venuePreview);
        setHref('wdHeroMapsBtn', cfg.hero.mapsUrl);
        setHref('wdDirectionsMapsBtn', cfg.hero.mapsUrl);
      }

      const essGrid = document.getElementById('wdEssentialsGrid');
      if (essGrid && Array.isArray(cfg.essentials)) {
        const activeEss = cfg.essentials.filter(item => item && item.enabled !== false);
        essGrid.innerHTML = activeEss.map(item => `
          <div class="essential-pill-card">
            <span class="essential-icon">${escapeHtml(item.icon || '✨')}</span>
            <div>
              <span class="essential-label">${escapeHtml(item.label || '')}</span>
              <strong class="essential-val">${escapeHtml(item.value || '')}</strong>
            </div>
          </div>
        `).join('');
        if (activeEss.length === 0) setVisible('essentials', false);
      }

      const instGrid = document.getElementById('wdInstructionsGrid');
      let hasActiveInstructions = isOn('instructions');
      if (instGrid && Array.isArray(cfg.instructions)) {
        const activeInst = cfg.instructions.filter(item => item && item.enabled !== false);
        instGrid.innerHTML = activeInst.map(item => `
          <article class="rule-card rule-card-compact">
            <div class="rule-icon">${escapeHtml(item.icon || '📌')}</div>
            <div class="rule-copy">
              <h3 class="rule-title">${escapeHtml(item.title || '')}</h3>
              <p>${escapeHtml(item.body || '')}</p>
            </div>
          </article>
        `).join('');
        if (activeInst.length === 0) hasActiveInstructions = false;
      }
      setVisible('instructions', hasActiveInstructions);
      setVisible(document.querySelector('.welcome-jump-pill[href="#instructions"]'), hasActiveInstructions);

      const showWifiCard = isOn('wifiCard');
      const showPhotoCard = isOn('photoCard');
      const showFacilitiesCard = isOn('facilitiesCard');
      setVisible('wdWifiCard', showWifiCard);
      setVisible('wdPhotoCard', showPhotoCard);
      setVisible('wdFacilitiesCard', showFacilitiesCard);
      const showWifiSection = showWifiCard || showPhotoCard || showFacilitiesCard;
      setVisible('wifi', showWifiSection);
      setVisible(document.querySelector('.welcome-jump-pill[href="#wifi"]'), showWifiSection);

      if (cfg.wifi) {
        setText('wdWifiBadge', cfg.wifi.badge);
        setText('wdWifiTitle', cfg.wifi.title);
        setText('wdWifiDesc', cfg.wifi.desc);
        setText('wifiSsidText', cfg.wifi.ssid);
        setText('wifiPassText', cfg.wifi.password);
        setText('wdWifiNote', cfg.wifi.note);
      }

      if (cfg.photoSharing) {
        setText('wdPhotoDesc', cfg.photoSharing.desc);
        setText('wdPhotoIg', cfg.photoSharing.instagram);
        setText('wdPhotoHashtag', cfg.photoSharing.hashtag);
        setHref('wdPhotoDriveBtn', cfg.photoSharing.driveUrl);
      }

      const facList = document.getElementById('wdFacilitiesList');
      if (facList && Array.isArray(cfg.facilities)) {
        const activeFac = cfg.facilities.filter(item => item && item.enabled !== false);
        facList.innerHTML = activeFac.map(item => `
          <div class="facility-mini-box">
            <strong>${escapeHtml(item.label || '')}</strong>
            <span>${escapeHtml(item.detail || '')}</span>
          </div>
        `).join('');
      }

      if (cfg.procession) {
        setText('wdProcessionBadge', cfg.procession.badge);
        setText('wdProcessionTitle', cfg.procession.title);
        setText('wdProcessionIntro', cfg.procession.intro);
        const procList = document.getElementById('wdProcessionList');
        if (procList && Array.isArray(cfg.procession.steps)) {
          const activeSteps = cfg.procession.steps.filter(s => s && s.enabled !== false);
          procList.innerHTML = activeSteps.map((step, i) => `
            <li class="procession-step${step.highlight ? ' highlight-step' : ''}">
              <span class="procession-num">${String(i + 1).padStart(2, '0')}</span>
              <div>
                <strong>${escapeHtml(step.title || '')}</strong>
                <p>${escapeHtml(step.desc || '')}</p>
              </div>
            </li>
          `).join('');
        }
      }

      if (cfg.schedule) {
        setText('wdScheduleTitle', cfg.schedule.title);
        const schedList = document.getElementById('wdScheduleList');
        const badgeMap = {
          ceremony: 'ceremony-badge',
          cocktails: 'cocktails-badge',
          reception: 'reception-badge',
          celebration: 'celebration-badge',
          party: 'party-badge'
        };
        if (schedList && Array.isArray(cfg.schedule.items)) {
          const activeEvents = cfg.schedule.items.filter(ev => ev && ev.enabled !== false);
          schedList.innerHTML = activeEvents.map(ev => {
            const cls = badgeMap[ev.badgeStyle] || 'cocktails-badge';
            return `
              <div class="event-item">
                <div class="event-time">${escapeHtml(ev.time || '')}</div>
                <div class="event-details">
                  <div class="event-badge ${cls}">${escapeHtml(ev.badge || '')}</div>
                  <h4 class="event-name">${escapeHtml(ev.name || '')}</h4>
                  <p>${escapeHtml(ev.desc || '')}</p>
                </div>
              </div>
            `;
          }).join('');
        }
      }

      const showProcession = isOn('procession');
      const showSchedule = isOn('schedule');
      setVisible('wdProcessionCard', showProcession);
      setVisible('wdScheduleCard', showSchedule);
      const showProgramSection = showProcession || showSchedule;
      setVisible('program', showProgramSection);
      setVisible(document.querySelector('.welcome-jump-pill[href="#program"]'), showProgramSection);
      const progGrid = document.querySelector('#program .welcome-program-grid');
      if (progGrid) {
        progGrid.classList.toggle('single-program-col', showProgramSection && !(showProcession && showSchedule));
      }

      const foodGrid = document.getElementById('wdFoodGrid');
      let hasActiveFood = isOn('food');
      if (foodGrid && Array.isArray(cfg.food)) {
        const activeFood = cfg.food.filter(card => card && card.enabled !== false);
        foodGrid.innerHTML = activeFood.map(card => `
          <article class="food-card${card.featured ? ' featured-food-card' : ''}">
            <div class="food-card-time">${escapeHtml(card.time || '')}</div>
            <h3 class="food-card-title">${escapeHtml(card.title || '')}</h3>
            <div class="food-items-boxes">
              ${(Array.isArray(card.items) ? card.items : []).map(it => {
                const chips = String(it.detail || '').split(',').map(s => s.trim()).filter(Boolean);
                const chipHtml = chips.length > 0
                  ? chips.map(ch => `<span class="dish-chip">${escapeHtml(ch)}</span>`).join('')
                  : `<span class="dish-chip">${escapeHtml(it.detail || '')}</span>`;
                return `
                  <div class="food-item-box">
                    <strong>${escapeHtml(it.label || '')}</strong>
                    <div class="dish-chips">${chipHtml}</div>
                  </div>
                `;
              }).join('')}
            </div>
          </article>
        `).join('');
        if (activeFood.length === 0) hasActiveFood = false;
      }
      setVisible('food', hasActiveFood);
      setVisible(document.querySelector('.welcome-jump-pill[href="#food"]'), hasActiveFood);

      if (cfg.directions) {
        setText('wdVenueName', cfg.directions.venueName);
        setText('wdVenueLocation', cfg.directions.venueLocation);
        setText('wdRoadDirections', cfg.directions.roadDirections);
        setText('wdParkingInfo', cfg.directions.parkingInfo);
        const wayGrid = document.getElementById('wdWayfindingSteps');
        if (wayGrid && Array.isArray(cfg.directions.wayfindingSteps)) {
          const activeStops = cfg.directions.wayfindingSteps.filter(s => s && s.enabled !== false);
          wayGrid.innerHTML = activeStops.map(step => `
            <div class="wayfinding-step">
              <div class="wayfinding-badge">${escapeHtml(step.badge || '')}</div>
              <h4>${escapeHtml(step.title || '')}</h4>
              <p>${escapeHtml(step.desc || '')}</p>
            </div>
          `).join('');
        }
      }
      setVisible('directions', isOn('directions'));
      setVisible(document.querySelector('.welcome-jump-pill[href="#directions"]'), isOn('directions'));

      // Custom Cards (Top & Bottom placements)
      const renderCustomGroup = (cards, gridId, sectionId) => {
        const grid = document.getElementById(gridId);
        if (!grid) return;
        if (!cards.length) {
          grid.innerHTML = '';
          setVisible(sectionId, false);
          return;
        }
        grid.innerHTML = cards.map(card => {
          const accent = ['lilac', 'gold', 'green', 'rose'].includes(card.accent) ? card.accent : 'lilac';
          const btnHtml = card.buttonText && isSafeUrl(card.buttonUrl)
            ? `<a href="${escapeHtml(card.buttonUrl.trim())}" ${/^https?:/i.test(card.buttonUrl.trim()) ? 'target="_blank" rel="noopener noreferrer"' : ''} class="btn btn-primary custom-card-btn">${escapeHtml(card.buttonText)}</a>`
            : '';
          return `
            <article class="custom-welcome-card custom-accent-${accent}">
              <div class="custom-card-top">
                <span class="custom-card-icon">${escapeHtml(card.icon || '✨')}</span>
                ${card.badge ? `<span class="custom-card-badge">${escapeHtml(card.badge)}</span>` : ''}
              </div>
              <h3 class="custom-card-title">${escapeHtml(card.title || '')}</h3>
              ${card.body ? `<p class="custom-card-body">${escapeHtml(card.body)}</p>` : ''}
              ${btnHtml}
            </article>
          `;
        }).join('');
        setVisible(sectionId, true);
      };

      const activeCustom = isOn('customCards') && Array.isArray(cfg.customCards)
        ? cfg.customCards.filter(c => c && c.enabled !== false)
        : [];
      renderCustomGroup(activeCustom.filter(c => c.placement !== 'bottom'), 'wdCustomCardsTopGrid', 'custom-cards-top');
      renderCustomGroup(activeCustom.filter(c => c.placement === 'bottom'), 'wdCustomCardsBottomGrid', 'custom-cards-bottom');

      const existingBanner = document.getElementById('wdAdminPreviewBanner');
      if (isLocalPreview && !existingBanner) {
        const banner = document.createElement('div');
        banner.id = 'wdAdminPreviewBanner';
        banner.className = 'wd-preview-banner';
        banner.innerHTML = `
          <span>🛠️ <strong>Admin Local Preview Active</strong> — showing local draft edits on this device. Click <strong>Publish Live to All Guests</strong> in Admin to push to everyone.</span>
          <button type="button" id="wdClearPreviewBtn" class="wd-preview-reset-btn">Show Live Site</button>
        `;
        document.body.appendChild(banner);
        const resetBtn = document.getElementById('wdClearPreviewBtn');
        if (resetBtn) {
          resetBtn.addEventListener('click', () => {
            localStorage.removeItem(CONFIG_STORAGE_KEY);
            window.location.reload();
          });
        }
      }
    }

    let localDraft = null;
    try {
      const rawLocal = localStorage.getItem(CONFIG_STORAGE_KEY);
      if (rawLocal) localDraft = JSON.parse(rawLocal);
    } catch (e) {}

    if (localDraft) {
      applyConfig(localDraft, true);
      return;
    }

    function loadStaticFallback() {
      return fetch('wedding-day-config.json?v=' + Date.now(), { cache: 'no-store' })
        .then(res => (res.ok ? res.json() : null))
        .then(cfg => {
          if (cfg) applyConfig(cfg, false);
        })
        .catch(() => {});
    }

    fetch('/.netlify/functions/get-config?v=' + Date.now(), { cache: 'no-store' })
      .then(res => (res.ok ? res.json() : null))
      .then(payload => {
        if (payload && payload.ok && payload.config) {
          applyConfig(payload.config, false);
          return;
        }
        return loadStaticFallback();
      })
      .catch(() => loadStaticFallback());
  }

  function initWelcomeCopyButtons() {
    const buttons = document.querySelectorAll('.wifi-copy-btn[data-copy-target]');
    if (!buttons.length) return;

    function showCopied(btn, originalText) {
      btn.textContent = '✓ Copied!';
      btn.classList.add('copied');
      setTimeout(() => {
        btn.textContent = originalText;
        btn.classList.remove('copied');
      }, 2000);
    }

    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-copy-target');
        const targetEl = targetId ? document.getElementById(targetId) : null;
        if (!targetEl) return;

        const text = targetEl.textContent.trim();
        const originalText = btn.textContent;

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => {
            showCopied(btn, originalText);
          }).catch(() => {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            try {
              document.execCommand('copy');
              showCopied(btn, originalText);
            } catch (e) {}
            document.body.removeChild(ta);
          });
        } else {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          try {
            document.execCommand('copy');
            showCopied(btn, originalText);
          } catch (e) {}
          document.body.removeChild(ta);
        }
      });
    });
  }

  function initCalendarDownload() {
    const btn = document.getElementById('calendarDownloadBtn');
    if (!btn) return;

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const icsData = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Vic and Carren Wedding//EN',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        'BEGIN:VEVENT',
        'UID:vic-carren-wedding-20261216@carenwedsvictor.gt.tc',
        'SUMMARY:Victor & Carren\'s Wedding (Kay weds\' Victor)',
        'DESCRIPTION:Join Vic & Carren to celebrate their holy matrimony at Infinite Green Events Garden, Kiamunyi, Nakuru. Dress code: Pastel Elegance.',
        'LOCATION:Infinite Green Events Garden, Kiamunyi, Nakuru, Kenya',
        'DTSTART:20261216T070000Z',
        'DTEND:20261216T200000Z',
        'STATUS:CONFIRMED',
        'END:VEVENT',
        'END:VCALENDAR'
      ].join('\r\n');

      const blob = new Blob([icsData], { type: 'text/calendar;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Vic_and_Carren_Wedding_Dec_16_2026.ics';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });
  }

  function escapeHtml(text) {
    if (!text) return '';
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function initAll() {
    try { initCountdown(); } catch (e) { console.error('Countdown error:', e); }
    try { initNavigation(); } catch (e) { console.error('Navigation error:', e); }
    try { initRsvpModule(); } catch (e) { console.error('RSVP error:', e); }
    try { initGallery(); } catch (e) { console.error('Gallery error:', e); }
    try { initCalendarDownload(); } catch (e) { console.error('Calendar error:', e); }
    try { initWeddingDayConfig(); } catch (e) { console.error('Wedding Day config error:', e); }
    try { initWelcomeCopyButtons(); } catch (e) { console.error('Welcome copy error:', e); }

    try {
      const leaves = new PetalSystem('petals-canvas');
      const leafToggleBtn = document.getElementById('petalsToggleBtn');
      if (leafToggleBtn) {
        leafToggleBtn.addEventListener('click', () => {
          const isActive = leaves.toggle();
          leafToggleBtn.style.opacity = isActive ? '1' : '0.4';
          leafToggleBtn.style.background = isActive ? 'rgba(162, 107, 199, 0.35)' : '';
        });
      }
    } catch (e) {
      console.error('Leaves engine error:', e);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }

})();
