import { mockDonors, mockRequests, locations, quizQuestions } from './mockData.js';

// ==========================================================================
// STATE MANAGEMENT & INITIALIZATION
// ==========================================================================
let state = {
  donors: [],
  requests: [],
  theme: 'dark', // dark, light, high-contrast
  fontSize: 'medium', // small, medium, large, xlarge
  currentQuizIndex: 0,
  quizAnswers: {},
  ineligibleReasons: []
};

function initApp() {
  // Load settings and data from LocalStorage
  const storedDonors = localStorage.getItem('lifeflow_donors');
  const storedRequests = localStorage.getItem('lifeflow_requests');
  const storedTheme = localStorage.getItem('lifeflow_theme') || 'dark';
  const storedFontSize = localStorage.getItem('lifeflow_font_size') || 'medium';

  state.donors = storedDonors ? JSON.parse(storedDonors) : [...mockDonors];
  state.requests = storedRequests ? JSON.parse(storedRequests) : [...mockRequests];
  state.theme = storedTheme;
  state.fontSize = storedFontSize;

  // Save if first run
  if (!storedDonors) localStorage.setItem('lifeflow_donors', JSON.stringify(state.donors));
  if (!storedRequests) localStorage.setItem('lifeflow_requests', JSON.stringify(state.requests));

  // Apply visual configurations
  applyTheme(state.theme);
  applyFontSize(state.fontSize);

  // Setup routers and dynamic listings
  setupRouter();
  setupAccessibilityControls();
  renderDashboard();
  renderDonors();
  renderRequests();
  setupFormHandlers();
  setupQuiz();
  setupModalHandlers();
  
  // Announce load to assistive tech
  announceToScreenReader("LifeFlow Blood Donor Application loaded successfully.");
}

// ==========================================================================
// ROUTER & NAVIGATION
// ==========================================================================
function setupRouter() {
  const navLinks = document.querySelectorAll('nav a, .cta-btn-link');
  const panels = document.querySelectorAll('.page-panel');

  function navigateTo(targetId) {
    panels.forEach(panel => {
      if (panel.id === targetId) {
        panel.classList.add('active');
        // Set focus to the section heading for accessibility
        const heading = panel.querySelector('h1, h2');
        if (heading) {
          heading.setAttribute('tabindex', '-1');
          heading.focus();
        }
      } else {
        panel.classList.remove('active');
      }
    });

    navLinks.forEach(link => {
      if (link.getAttribute('href') === `#${targetId}`) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
      } else {
        link.classList.remove('active');
        link.removeAttribute('aria-current');
      }
    });
    
    // Smooth scroll to top of page
    window.scrollTo({ top: 0, behavior: 'smooth' });
    announceToScreenReader(`Navigated to ${targetId.replace('-panel', '')} section.`);
  }

  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = link.getAttribute('href').substring(1);
      navigateTo(targetId);
    });
  });

  // Handle URL hash on load
  const hash = window.location.hash.substring(1);
  if (hash && document.getElementById(hash)) {
    navigateTo(hash);
  } else {
    navigateTo('dashboard-panel');
  }
}

// ==========================================================================
// ACCESSIBILITY CONTROL PANEL
// ==========================================================================
function setupAccessibilityControls() {
  const themeButtons = document.querySelectorAll('.theme-btn');
  const sizeButtons = document.querySelectorAll('.size-btn');

  // Handle Theme Switching
  themeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const selectedTheme = btn.getAttribute('data-val');
      applyTheme(selectedTheme);
      themeButtons.forEach(b => b.classList.toggle('active', b === btn));
      announceToScreenReader(`Theme changed to ${selectedTheme}.`);
    });
  });

  // Handle Font Sizing
  sizeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const selectedSize = btn.getAttribute('data-val');
      applyFontSize(selectedSize);
      sizeButtons.forEach(b => b.classList.toggle('active', b === btn));
      announceToScreenReader(`Font size changed to ${selectedSize}.`);
    });
  });

  // Sync button active states on load
  themeButtons.forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-val') === state.theme);
  });
  sizeButtons.forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-val') === state.fontSize);
  });
}

function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('lifeflow_theme', theme);
}

function applyFontSize(size) {
  state.fontSize = size;
  document.documentElement.setAttribute('data-font-size', size);
  localStorage.setItem('lifeflow_font_size', size);
}

function announceToScreenReader(message) {
  const announcer = document.getElementById('sr-announcer');
  if (announcer) {
    announcer.textContent = '';
    // Small timeout ensures the DOM updates and browser re-announces
    setTimeout(() => {
      announcer.textContent = message;
    }, 100);
  }
}

// ==========================================================================
// DASHBOARD RENDERING & ANALYTICS
// ==========================================================================
function renderDashboard() {
  const totalDonors = state.donors.length;
  const pendingReqs = state.requests.filter(r => r.status === 'Pending');
  const urgentReqs = pendingReqs.filter(r => r.urgency === 'Critical' || r.urgency === 'Urgent').length;
  const unitsRequested = pendingReqs.reduce((sum, r) => sum + Number(r.units), 0);
  const livesSaved = state.donors.reduce((sum, d) => sum + (d.donationsCount || 0), 0) * 3; // 1 donation saves up to 3 lives

  // Update DOM cards
  document.getElementById('stat-total-donors').textContent = totalDonors;
  document.getElementById('stat-active-requests').textContent = pendingReqs.length;
  document.getElementById('stat-urgent-requests').textContent = urgentReqs;
  document.getElementById('stat-blood-units').textContent = unitsRequested;
  document.getElementById('stat-lives-saved').textContent = livesSaved;

  // Render Blood Inventory (Aggregate from current registered donor pool)
  const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  const inventoryGrid = document.getElementById('inventory-grid');
  if (!inventoryGrid) return;

  inventoryGrid.innerHTML = '';
  
  // Base stock metrics helper
  const donorCounts = {};
  bloodGroups.forEach(group => {
    donorCounts[group] = state.donors.filter(d => d.bloodGroup === group && d.status === 'Eligible').length;
  });

  const maxCount = Math.max(...Object.values(donorCounts), 1);

  bloodGroups.forEach(group => {
    const count = donorCounts[group];
    // Dynamic stock levels: scale to visual bars
    const percentage = Math.max(10, Math.min(100, (count / maxCount) * 100));
    
    // Stock alert descriptor
    let stockLevel = 'Moderate Stock';
    if (count === 0) stockLevel = 'CRITICAL ALERT: Out of Stock';
    else if (count === 1) stockLevel = 'Low Stock';
    else if (count > 3) stockLevel = 'High Stock';

    const card = document.createElement('div');
    card.className = 'blood-inventory-card';
    card.setAttribute('role', 'status');
    card.setAttribute('aria-label', `Blood type ${group}: ${count} donors available, ${stockLevel}`);
    
    card.innerHTML = `
      <span class="blood-type-lbl">${group}</span>
      <div class="blood-fill-bar" aria-hidden="true">
        <div class="blood-fill" style="width: ${percentage}%"></div>
      </div>
      <span class="blood-qty">${count} Donors</span>
      <span class="sr-only">${stockLevel}</span>
    `;
    inventoryGrid.appendChild(card);
  });
}

// ==========================================================================
// SEARCH & FILTER DONORS PAGE
// ==========================================================================
function renderDonors() {
  const resultsContainer = document.getElementById('donor-results-grid');
  const searchInput = document.getElementById('search-donor-location');
  const filterBlood = document.getElementById('filter-donor-blood');

  if (!resultsContainer) return;

  const locFilter = searchInput.value.toLowerCase().trim();
  const bloodFilter = filterBlood.value;

  const filtered = state.donors.filter(donor => {
    const matchesLoc = donor.location.toLowerCase().includes(locFilter);
    const matchesBlood = !bloodFilter || donor.bloodGroup === bloodFilter;
    return matchesLoc && matchesBlood;
  });

  resultsContainer.innerHTML = '';

  if (filtered.length === 0) {
    resultsContainer.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--text-muted);" role="alert">
        <p style="font-size: var(--font-lg); font-weight: 600; margin-bottom: 8px;">No matching donors found</p>
        <p>Try widening your search location or selecting a different blood type.</p>
      </div>
    `;
    announceToScreenReader("No donors found matching criteria.");
    return;
  }

  filtered.forEach(donor => {
    const card = document.createElement('div');
    card.className = 'donor-card';
    card.innerHTML = `
      <div class="card-header-row">
        <h3 class="donor-name">${donor.name}</h3>
        <span class="card-blood-badge" aria-label="Blood Group ${donor.bloodGroup}">${donor.bloodGroup}</span>
      </div>
      <div class="details-list">
        <div class="detail-item">
          <span class="lbl">Location:</span>
          <span class="val">${donor.location}</span>
        </div>
        <div class="detail-item">
          <span class="lbl">Last Donated:</span>
          <span class="val">${donor.lastDonationDate || 'First time donor'}</span>
        </div>
        <div class="detail-item">
          <span class="lbl">Donations:</span>
          <span class="val">${donor.donationsCount} times</span>
        </div>
      </div>
      <span class="status-badge ${donor.status === 'Eligible' ? 'status-eligible' : 'status-ineligible'}">
        ${donor.status}
      </span>
      <div class="card-actions">
        <button class="card-btn card-btn-call open-contact-btn" data-type="donor" data-id="${donor.id}">
          Request Donation
        </button>
      </div>
    `;
    resultsContainer.appendChild(card);
  });

  // Re-bind modal click listeners
  bindOpenContactButtons();
  
  announceToScreenReader(`Showing ${filtered.length} matching donors.`);
}

// ==========================================================================
// REQUEST BOARD RENDERING
// ==========================================================================
function renderRequests() {
  const container = document.getElementById('requests-board-grid');
  if (!container) return;

  // Show pending first, sorted by Urgency (Critical -> Urgent -> Normal)
  const urgencyWeight = { 'Critical': 3, 'Urgent': 2, 'Normal': 1 };
  
  const sortedReqs = [...state.requests].sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === 'Pending' ? -1 : 1;
    }
    return urgencyWeight[b.urgency] - urgencyWeight[a.urgency];
  });

  container.innerHTML = '';

  sortedReqs.forEach(req => {
    const isPending = req.status === 'Pending';
    const card = document.createElement('div');
    card.className = 'request-card';
    
    card.innerHTML = `
      <div class="card-header-row">
        <h3 class="request-patient">${req.patientName}</h3>
        <span class="card-blood-badge" aria-label="Required Blood Group ${req.bloodGroup}">${req.bloodGroup}</span>
      </div>
      <div class="details-list">
        <div class="detail-item">
          <span class="lbl">Hospital:</span>
          <span class="val">${req.hospitalName}</span>
        </div>
        <div class="detail-item">
          <span class="lbl">Units Needed:</span>
          <span class="val">${req.units} units</span>
        </div>
        <div class="detail-item">
          <span class="lbl">Required By:</span>
          <span class="val">${req.requiredByDate}</span>
        </div>
        <div class="detail-item">
          <span class="lbl">Additional Notes:</span>
          <span class="val">${req.notes || 'No specific notes'}</span>
        </div>
      </div>
      <div style="display: flex; gap: 8px; align-items: center; margin-top: 4px;">
        <span class="urgency-badge urgency-${req.urgency}">${req.urgency}</span>
        <span class="status-badge ${isPending ? 'status-ineligible' : 'status-eligible'}">
          ${req.status}
        </span>
      </div>
      <div class="card-actions">
        ${isPending ? `
          <button class="card-btn card-btn-call open-contact-btn" data-type="request" data-id="${req.id}">
            Contact Hospital
          </button>
          <button class="card-btn fulfill-btn" data-id="${req.id}">
            Mark Fulfilled
          </button>
        ` : `
          <div style="text-align: center; width: 100%; color: var(--success); font-weight: 700; font-size: var(--font-sm);">
             Thank you! Request Fulfilled
          </div>
        `}
      </div>
    `;
    container.appendChild(card);
  });

  // Re-bind fulfillment actions
  const fulfillBtns = container.querySelectorAll('.fulfill-btn');
  fulfillBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      fulfillRequest(id);
    });
  });

  bindOpenContactButtons();
}

function fulfillRequest(id) {
  const req = state.requests.find(r => r.id === id);
  if (req) {
    req.status = 'Fulfilled';
    localStorage.setItem('lifeflow_requests', JSON.stringify(state.requests));
    renderRequests();
    renderDashboard();
    showToast(`Request for ${req.patientName} marked as fulfilled!`, 'success');
    announceToScreenReader(`Blood request for ${req.patientName} marked as fulfilled.`);
  }
}

// Bind search and filter events
document.getElementById('search-donor-location')?.addEventListener('input', renderDonors);
document.getElementById('filter-donor-blood')?.addEventListener('change', renderDonors);

// ==========================================================================
// FORM VALIDATIONS & ACTIONS
// ==========================================================================
function setupFormHandlers() {
  const registerForm = document.getElementById('donor-register-form');
  const requestForm = document.getElementById('blood-request-form');

  // Register Donor Form
  if (registerForm) {
    registerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      if (!validateForm(registerForm)) {
        showToast("Please correct errors in the registration form", "info");
        return;
      }

      const formData = new FormData(registerForm);
      const newDonor = {
        id: `donor-${Date.now()}`,
        name: formData.get('name').trim(),
        bloodGroup: formData.get('bloodGroup'),
        age: parseInt(formData.get('age')),
        gender: formData.get('gender'),
        location: formData.get('location').trim(),
        phone: formData.get('phone').trim(),
        email: formData.get('email').trim(),
        lastDonationDate: formData.get('lastDonated') || null,
        status: "Eligible",
        donationsCount: formData.get('lastDonated') ? 1 : 0
      };

      state.donors.unshift(newDonor);
      localStorage.setItem('lifeflow_donors', JSON.stringify(state.donors));

      // Reset form
      registerForm.reset();
      
      // Update UI panels
      renderDonors();
      renderDashboard();
      
      showToast("Thank you! You are successfully registered as a donor.", "success");
      
      // Auto routing back to dashboard or find-donors
      document.querySelector('nav a[href="#find-donors"]').click();
    });
  }

  // Request Blood Form
  if (requestForm) {
    requestForm.addEventListener('submit', (e) => {
      e.preventDefault();

      if (!validateForm(requestForm)) {
        showToast("Please fill all mandatory fields correctly", "info");
        return;
      }

      const formData = new FormData(requestForm);
      const newRequest = {
        id: `req-${Date.now()}`,
        patientName: formData.get('patientName').trim(),
        bloodGroup: formData.get('bloodGroup'),
        units: parseInt(formData.get('units')),
        hospitalName: formData.get('hospitalName').trim(),
        location: formData.get('location').trim(),
        urgency: formData.get('urgency'),
        phone: formData.get('phone').trim(),
        requiredByDate: formData.get('requiredBy'),
        status: "Pending",
        notes: formData.get('notes').trim()
      };

      state.requests.unshift(newRequest);
      localStorage.setItem('lifeflow_requests', JSON.stringify(state.requests));

      requestForm.reset();

      renderRequests();
      renderDashboard();

      showToast("Emergency request created. We are matching donors.", "success");

      document.querySelector('nav a[href="#requests-board"]').click();
    });
  }
}

function validateForm(form) {
  let isValid = true;
  const inputs = form.querySelectorAll('input[required], select[required], textarea[required]');

  inputs.forEach(input => {
    const errorMsg = form.querySelector(`#error-${input.id}`);
    
    // Clear old errors
    if (errorMsg) errorMsg.style.display = 'none';
    input.removeAttribute('aria-invalid');

    if (!input.value.trim()) {
      isValid = false;
      input.setAttribute('aria-invalid', 'true');
      if (errorMsg) {
        errorMsg.textContent = "This field is required.";
        errorMsg.style.display = 'block';
      }
    } else if (input.type === 'number') {
      const val = parseInt(input.value);
      const min = parseInt(input.min);
      const max = parseInt(input.max);
      
      if ((min && val < min) || (max && val > max)) {
        isValid = false;
        input.setAttribute('aria-invalid', 'true');
        if (errorMsg) {
          errorMsg.textContent = `Value must be between ${min || 0} and ${max || 99}.`;
          errorMsg.style.display = 'block';
        }
      }
    } else if (input.type === 'email') {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailPattern.test(input.value)) {
        isValid = false;
        input.setAttribute('aria-invalid', 'true');
        if (errorMsg) {
          errorMsg.textContent = "Please enter a valid email address.";
          errorMsg.style.display = 'block';
        }
      }
    } else if (input.type === 'tel') {
      // Basic phone format validation
      if (input.value.trim().length < 8) {
        isValid = false;
        input.setAttribute('aria-invalid', 'true');
        if (errorMsg) {
          errorMsg.textContent = "Please enter a valid contact phone number.";
          errorMsg.style.display = 'block';
        }
      }
    }
  });

  return isValid;
}

// ==========================================================================
// ELIGIBILITY CHECKER QUIZ
// ==========================================================================
function setupQuiz() {
  const container = document.getElementById('quiz-questions-container');
  const nextBtn = document.getElementById('quiz-next-btn');
  const prevBtn = document.getElementById('quiz-prev-btn');
  const resetBtn = document.getElementById('quiz-reset-btn');
  const resultsScreen = document.getElementById('quiz-results-screen');
  const stepperProgress = document.getElementById('quiz-progress-fill');

  if (!container) return;

  function renderQuestion(index) {
    container.innerHTML = '';
    
    // Update progress bar
    const progressPct = ((index) / quizQuestions.length) * 100;
    stepperProgress.style.width = `${progressPct}%`;

    if (index >= quizQuestions.length) {
      showQuizResults();
      return;
    }

    resultsScreen.style.display = 'none';
    container.style.display = 'block';
    
    const q = quizQuestions[index];
    const card = document.createElement('div');
    card.className = 'quiz-card active';
    card.innerHTML = `
      <span class="quiz-category">${q.category}</span>
      <h3 class="quiz-question-txt" id="quiz-q-txt">${q.text}</h3>
      <div class="quiz-answers">
        <button class="quiz-btn quiz-btn-yes" id="quiz-btn-yes">YES</button>
        <button class="quiz-btn quiz-btn-no" id="quiz-btn-no">NO</button>
      </div>
      <div class="quiz-feedback" id="quiz-feedback"></div>
    `;

    container.appendChild(card);

    // Event handlers for answers
    const btnYes = card.querySelector('#quiz-btn-yes');
    const btnNo = card.querySelector('#quiz-btn-no');
    const feedback = card.querySelector('#quiz-feedback');

    // Restore saved answer state
    if (state.quizAnswers[q.id] !== undefined) {
      const answeredYes = state.quizAnswers[q.id];
      btnYes.classList.toggle('active', answeredYes);
      btnNo.classList.toggle('active', !answeredYes);
      showFeedback(feedback, answeredYes, q);
    }

    btnYes.addEventListener('click', () => {
      handleAnswer(q.id, true, btnYes, btnNo, feedback, q);
    });

    btnNo.addEventListener('click', () => {
      handleAnswer(q.id, false, btnYes, btnNo, feedback, q);
    });

    // Button states
    prevBtn.disabled = index === 0;
    nextBtn.disabled = state.quizAnswers[q.id] === undefined;
  }

  function handleAnswer(questionId, answer, btnYes, btnNo, feedbackDiv, questionObj) {
    state.quizAnswers[questionId] = answer;
    
    btnYes.classList.toggle('active', answer);
    btnNo.classList.toggle('active', !answer);
    
    showFeedback(feedbackDiv, answer, questionObj);
    nextBtn.disabled = false;

    // Track reasons for potential ineligibility
    updateIneligibilityReasons();
    
    announceToScreenReader(`Answered ${answer ? 'Yes' : 'No'}. Feedback displayed.`);
  }

  function showFeedback(div, answer, q) {
    div.style.display = 'block';
    if (answer === q.expected) {
      div.className = "quiz-feedback quiz-feedback-info";
      div.textContent = "Correct response. This aligns with donor safety criteria.";
    } else {
      div.className = "quiz-feedback quiz-feedback-warn";
      div.textContent = `Warning: ${q.impact}`;
    }
  }

  function updateIneligibilityReasons() {
    state.ineligibleReasons = [];
    quizQuestions.forEach(q => {
      const ans = state.quizAnswers[q.id];
      if (ans !== undefined && ans !== q.expected) {
        state.ineligibleReasons.push({
          category: q.category,
          reason: q.impact
        });
      }
    });
  }

  function showQuizResults() {
    container.style.display = 'none';
    resultsScreen.style.display = 'block';
    stepperProgress.style.width = '100%';

    const resIcon = resultsScreen.querySelector('.quiz-results-icon');
    const resTitle = resultsScreen.querySelector('.quiz-results-title');
    const resText = resultsScreen.querySelector('.quiz-results-text');
    const reasonsContainer = document.getElementById('quiz-reasons-list');
    
    reasonsContainer.innerHTML = '';

    const isEligible = state.ineligibleReasons.length === 0;

    if (isEligible) {
      resIcon.textContent = '🎉';
      resIcon.style.color = 'var(--success)';
      resTitle.textContent = "You appear to be eligible!";
      resText.textContent = "Based on your responses, you meet the primary medical requirements to donate blood today. Please register as a donor to join our database!";
      
      const ctaBtn = document.createElement('button');
      ctaBtn.className = 'btn btn-primary';
      ctaBtn.textContent = 'Register as Donor Now';
      ctaBtn.addEventListener('click', () => {
        document.querySelector('nav a[href="#register-donor"]').click();
      });
      reasonsContainer.appendChild(ctaBtn);
      
      announceToScreenReader("Quiz complete. You are eligible to donate. Click the button to register.");
    } else {
      resIcon.textContent = '⚠️';
      resIcon.style.color = 'var(--warning)';
      resTitle.textContent = "Donation Deferral Suggested";
      resText.textContent = "It looks like you might not be eligible to donate today. See below for details:";

      const list = document.createElement('ul');
      list.style.textAlign = 'left';
      list.style.paddingLeft = '20px';
      list.style.marginBottom = '24px';
      
      state.ineligibleReasons.forEach(item => {
        const li = document.createElement('li');
        li.style.marginBottom = '8px';
        li.innerHTML = `<strong>${item.category}</strong>: ${item.reason}`;
        list.appendChild(li);
      });
      
      reasonsContainer.appendChild(list);

      const disclaimer = document.createElement('p');
      disclaimer.style.fontSize = 'var(--font-xs)';
      disclaimer.style.color = 'var(--text-muted)';
      disclaimer.textContent = "Disclaimer: This checker is not a formal medical diagnosis. Local blood banks carry out detailed health screenings before every donation.";
      reasonsContainer.appendChild(disclaimer);

      announceToScreenReader("Quiz complete. You have some health criteria flags. See reasons listed.");
    }
  }

  nextBtn.addEventListener('click', () => {
    state.currentQuizIndex++;
    renderQuestion(state.currentQuizIndex);
  });

  prevBtn.addEventListener('click', () => {
    if (state.currentQuizIndex > 0) {
      state.currentQuizIndex--;
      renderQuestion(state.currentQuizIndex);
    }
  });

  resetBtn.addEventListener('click', () => {
    state.currentQuizIndex = 0;
    state.quizAnswers = {};
    state.ineligibleReasons = [];
    renderQuestion(0);
    announceToScreenReader("Eligibility Quiz reset.");
  });

  // Start the quiz
  renderQuestion(0);
}

// ==========================================================================
// MODAL & INTERACTION HANDLERS
// ==========================================================================
let previouslyFocusedElement = null;

function setupModalHandlers() {
  const overlay = document.getElementById('contact-modal-overlay');
  const closeBtn = document.getElementById('modal-close-btn');

  function closeModal() {
    overlay.classList.remove('active');
    overlay.setAttribute('aria-hidden', 'true');
    
    // Restore focus to button that opened it for accessibility
    if (previouslyFocusedElement) {
      previouslyFocusedElement.focus();
    }
  }

  closeBtn.addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });

  // ESC Key listener to close modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlay.classList.contains('active')) {
      closeModal();
    }
  });
}

function bindOpenContactButtons() {
  const openButtons = document.querySelectorAll('.open-contact-btn');
  const overlay = document.getElementById('contact-modal-overlay');
  const title = document.getElementById('modal-title');
  const details = document.getElementById('modal-details');

  openButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      // Remember focused button for restoration
      previouslyFocusedElement = btn;

      const type = btn.getAttribute('data-type');
      const id = btn.getAttribute('data-id');

      overlay.classList.add('active');
      overlay.setAttribute('aria-hidden', 'false');
      
      // Accessibility: trap focus inside modal
      const modalContent = overlay.querySelector('.modal-content');
      modalContent.focus();

      if (type === 'donor') {
        const donor = state.donors.find(d => d.id === id);
        title.textContent = `Contact Donor: ${donor.name}`;
        details.innerHTML = `
          <p style="margin-bottom:16px;">This donor has registered to volunteer. You can contact them directly to request support.</p>
          <div style="background:rgba(255,255,255,0.03); border:1px solid var(--card-border); padding:16px; border-radius:8px; margin-bottom:20px;">
            <div style="margin-bottom:8px;"><strong>Phone:</strong> ${donor.phone}</div>
            <div><strong>Email:</strong> ${donor.email}</div>
          </div>
          <div style="display:flex; gap:12px;">
            <a href="tel:${donor.phone}" class="btn btn-primary" style="flex:1;">Call Direct</a>
            <button class="btn btn-secondary copy-phone-btn" data-phone="${donor.phone}">Copy Phone</button>
          </div>
        `;
      } else {
        const req = state.requests.find(r => r.id === id);
        title.textContent = `Emergency Request Support`;
        details.innerHTML = `
          <p style="margin-bottom:16px;">Please contact the patient's representative or hospital liaison immediately if you are a match.</p>
          <div style="background:rgba(255,255,255,0.03); border:1px solid var(--card-border); padding:16px; border-radius:8px; margin-bottom:20px;">
            <div style="margin-bottom:8px;"><strong>Hospital:</strong> ${req.hospitalName}</div>
            <div style="margin-bottom:8px;"><strong>Patient Name:</strong> ${req.patientName}</div>
            <div style="margin-bottom:8px;"><strong>Blood Group Requested:</strong> <span style="color:var(--primary); font-weight:800;">${req.bloodGroup}</span></div>
            <div><strong>Contact Hotline:</strong> ${req.phone}</div>
          </div>
          <div style="display:flex; gap:12px;">
            <a href="tel:${req.phone}" class="btn btn-primary" style="flex:1;">Call Hotline</a>
            <button class="btn btn-secondary copy-phone-btn" data-phone="${req.phone}">Copy Number</button>
          </div>
        `;
      }

      // Bind copy phone button inside the dynamically created modal HTML
      const copyBtn = details.querySelector('.copy-phone-btn');
      copyBtn.addEventListener('click', () => {
        const phone = copyBtn.getAttribute('data-phone');
        navigator.clipboard.writeText(phone).then(() => {
          showToast("Phone number copied to clipboard!", "success");
        });
      });

      announceToScreenReader(`Modal dialog opened for contact. Focus shifted to dialog.`);
    });
  });
}

// ==========================================================================
// TOAST NOTIFICATIONS
// ==========================================================================
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', 'alert');
  
  const icon = type === 'success' ? '✓' : 'ℹ';
  toast.innerHTML = `
    <span style="font-weight:bold; font-size:var(--font-lg);">${icon}</span>
    <span>${message}</span>
  `;

  container.appendChild(toast);

  // Auto remove toast
  setTimeout(() => {
    toast.style.animation = 'fade-in 0.3s ease-out reverse';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// Trigger load initializations
document.addEventListener('DOMContentLoaded', initApp);
// If page has already loaded before main script, trigger immediately
if (document.readyState === 'interactive' || document.readyState === 'complete') {
  initApp();
}
