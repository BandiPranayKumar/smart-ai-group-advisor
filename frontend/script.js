/* ============================================
   SMART AI GROUP ADVISOR — FRONTEND LOGIC
   ============================================ */

const appState = {
  groupFormationResult: null,
  groupAnalysisResult: null
};

// ---- Tab Navigation ----
function switchTab(tabId) {
  // Enforce locking logic
  if (tabId === 'analyze-group' && !appState.groupFormationResult) {
    showToast('Please generate groups first to unlock Phase 2.', 'error');
    return;
  }
  if (tabId === 'anonymous-feedback' && !appState.groupAnalysisResult) {
    showToast('Please run Group Analysis first to unlock Phase 3.', 'error');
    return;
  }

  // Remove active from all tabs and sections
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.feature-section').forEach(s => s.classList.remove('active'));

  // Add active to the clicked tab and corresponding section
  const activeTab = document.querySelector(`[data-tab="${tabId}"]`);
  const targetSection = document.getElementById(`section-${tabId}`);

  if (activeTab) activeTab.classList.add('active');
  if (targetSection) targetSection.classList.add('active');

  // Hide the output section when switching tabs
  const output = document.getElementById('outputSection');
  if (output) output.style.display = 'none';

  // Handle banner visibility
  if (tabId === 'analyze-group' && appState.groupFormationResult) {
    document.getElementById('banner-analyze').style.display = 'flex';
  }
  if (tabId === 'anonymous-feedback' && appState.groupAnalysisResult) {
    document.getElementById('banner-feedback').style.display = 'flex';
  }
}

// Unlock next tab function
function unlockTab(tabId) {
  const tab = document.querySelector(`[data-tab="${tabId}"]`);
  if (tab) tab.classList.remove('locked');
}

// ---- Feature runner ----
async function runFeature(featureId) {
  const payload = getPayload(featureId);
  if (!payload) return;

  showLoading(featureId);

  try {
    // Auto-detect environment: use local Express server for Live Server, Netlify Functions for deployment
    const isLocal = window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost';
    const apiUrl = isLocal 
      ? `http://localhost:3000/api/${featureId}`
      : `/.netlify/functions/api?action=${featureId}`;
    
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    hideLoading();

    if (!response.ok || data.error) {
      showToast(data.error || 'Something went wrong. Please try again.', 'error');
      return;
    }

    // Save to state if applicable
    if (featureId === 'generate-groups') {
      appState.groupFormationResult = data.result;
      unlockTab('analyze-group');
    } else if (featureId === 'analyze-group') {
      appState.groupAnalysisResult = data.result;
      unlockTab('anonymous-feedback');
    }

    displayOutput(featureId, data.result);
  } catch (err) {
    hideLoading();
    if (err.message && err.message.includes('fetch')) {
      showToast('Cannot connect to server. Make sure the backend is running on port 3000.', 'error');
    } else {
      showToast((err.message) || 'Unexpected error occurred.', 'error');
    }
  }
}

// ---- Build payload from form inputs ----
function getPayload(featureId) {
  switch (featureId) {
    case 'generate-groups': {
      const name = document.getElementById('gg-name').value.trim();
      const desc = document.getElementById('gg-desc').value.trim();
      const members = document.getElementById('gg-members').value.trim();
      const size = document.getElementById('gg-size').value;
      
      if (!name || !members) { showToast('Please enter Group Name and Members.', 'error'); return null; }
      return { groupName: name, groupDesc: desc, members, groupSize: size };
    }
    case 'analyze-group': {
      if (!appState.groupFormationResult) { showToast('Missing Group Formation Context. Please start from Phase 1.', 'error'); return null; }
      const groupName = document.getElementById('ag-group-name').value.trim();
      const performance = document.getElementById('ag-performance').value.trim();
      
      if (!groupName || !performance) { showToast('Please enter the Group Name and Performance details.', 'error'); return null; }
      return { 
        groupFormationContext: appState.groupFormationResult,
        targetGroup: groupName, 
        performanceInput: performance 
      };
    }
    case 'anonymous-feedback': {
      if (!appState.groupAnalysisResult) { showToast('Missing Analysis Context. Please complete Phase 2.', 'error'); return null; }
      const progress = document.getElementById('af-progress').value.trim();
      
      if (!progress) { showToast('Please enter how the work is going.', 'error'); return null; }
      return {
        groupFormationContext: appState.groupFormationResult,
        analysisContext: appState.groupAnalysisResult,
        workProgress: progress
      };
    }
    case 'career-guidance': {
      const goal = document.getElementById('cg-goal').value.trim();
      const role = document.getElementById('cg-role').value.trim();
      const skills = document.getElementById('cg-skills').value.trim();
      
      if (!goal || !role) { showToast('Please enter your Goal and Current Role.', 'error'); return null; }
      return { careerGoal: goal, currentRole: role, currentSkills: skills };
    }
    default:
      return null;
  }
}

// ---- Feature titles ----
const featureTitles = {
  'generate-groups':    '👥 AI Group Formation Result',
  'analyze-group':      '📊 Group Analysis & Overview',
  'anonymous-feedback': '✨ AI Professional Feedback',
  'career-guidance':    '🎯 Career Guidance Roadmap'
};

const featureNextSteps = {
  'generate-groups': { label: 'Group Analysis', tabId: 'analyze-group' },
  'analyze-group': { label: 'Anonymous Feedback', tabId: 'anonymous-feedback' },
  'anonymous-feedback': null,
  'career-guidance': null
};

// ---- Display output ----
function displayOutput(featureId, result) {
  const section = document.getElementById('outputSection');
  const titleEl = document.getElementById('outputTitle');
  const metaEl = document.getElementById('outputMeta');
  const bodyEl = document.getElementById('outputBody');
  const nextContainer = document.getElementById('nextStepContainer');
  const nextLabel = document.getElementById('nextStepLabel');
  const nextBtn = document.getElementById('btnNextStep');

  titleEl.textContent = featureTitles[featureId] || '🧠 AI Response';
  metaEl.textContent = 'Generated at ' + new Date().toLocaleTimeString() + ' • Powered by Smart AI';

  let cleanedResult = result;
  let chartDataObj = null;

  // Extract JSON block if it exists for Chart.js
  const jsonRegex = /```json\s*([\s\S]*?)\s*```/;
  const jsonMatch = result.match(jsonRegex);
  if (jsonMatch && jsonMatch[1]) {
    try {
      const parsed = JSON.parse(jsonMatch[1]);
      if (parsed.chartData) {
        chartDataObj = parsed.chartData;
        cleanedResult = result.replace(jsonRegex, '').trim();
      }
    } catch (e) {
      console.error('Error parsing JSON from AI:', e);
    }
  }

  bodyEl.innerHTML = formatOutput(cleanedResult);

  // If we have chart data, render it
  if (chartDataObj && chartDataObj.labels && chartDataObj.data) {
    renderChart(bodyEl, chartDataObj);
  }

  // Next step logic
  const nextStep = featureNextSteps[featureId];
  if (nextStep) {
    nextContainer.style.display = 'flex';
    nextLabel.textContent = nextStep.label;
    nextBtn.dataset.nextTab = nextStep.tabId;
  } else {
    nextContainer.style.display = 'none';
  }

  section.style.display = 'block';
  section.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function goToNextStep() {
  const btn = document.getElementById('btnNextStep');
  if (btn && btn.dataset.nextTab) {
    switchTab(btn.dataset.nextTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

// ---- Format AI output as nice HTML ----
function formatOutput(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.*?)\*\*/g, '<b style="color:#a78bfa">$1</b>')
    .replace(/__(.*?)__/g, '<b style="color:#a78bfa">$1</b>')
    .replace(/^### (.*?)$/gm, '<h3 style="color:#67e8f9;font-family:Space Grotesk,sans-serif;margin:20px 0 8px;font-size:1.05rem;">$1</h3>')
    .replace(/^## (.*?)$/gm, '<h2 style="color:#c4b5fd;font-family:Space Grotesk,sans-serif;margin:24px 0 10px;font-size:1.2rem;">$1</h2>')
    .replace(/^# (.*?)$/gm, '<h1 style="color:#a78bfa;font-family:Space Grotesk,sans-serif;margin:28px 0 12px;font-size:1.4rem;">$1</h1>')
    .replace(/^\d+\.\s+(.*)$/gm, '<li style="margin:4px 0;padding-left:4px;">$1</li>')
    .replace(/^[-•]\s+(.*)$/gm, '<li style="margin:4px 0;padding-left:4px;list-style-type:disc;">$1</li>')
    .replace(/(\d+)\/10/g, '<span style="background:rgba(124,58,237,0.2);padding:2px 8px;border-radius:20px;color:#a78bfa;font-weight:700;">$1/10</span>')
    .replace(/\n\n/g, '<br/><br/>')
    .replace(/\n/g, '<br/>');
}

// ---- Copy output ----
function copyOutput() {
  const body = document.getElementById('outputBody');
  const text = body.innerText || body.textContent;
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text).then(() => showToast('✅ Copied to clipboard!', 'success'));
  } else {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast('✅ Copied to clipboard!', 'success');
  }
}

// ---- Close output ----
function closeOutput() {
  const section = document.getElementById('outputSection');
  if (section) section.style.display = 'none';
}

// ---- Loading functions ----
const featureLoadingMessages = {
  'generate-groups': 'Creating perfectly balanced groups...',
  'analyze-group': 'Analyzing dynamics and drawing flowchart...',
  'anonymous-feedback': 'Compiling professional constructive feedback...',
  'career-guidance': 'Crafting your personalized career roadmap...'
};

function showLoading(featureId) {
  document.getElementById('loadingOverlay').style.display = 'flex';
  document.getElementById('loadingFeature').textContent = featureLoadingMessages[featureId] || 'Generating AI response...';
}

function hideLoading() {
  document.getElementById('loadingOverlay').style.display = 'none';
}

// ---- Toast notifications ----
function showToast(message, type) {
  document.querySelectorAll('.error-toast, .success-toast').forEach(t => t.remove());
  const toast = document.createElement('div');
  toast.className = type === 'error' ? 'error-toast' : 'success-toast';
  toast.textContent = message;
  document.body.appendChild(toast);
  requestAnimationFrame(() => requestAnimationFrame(() => toast.classList.add('show')));
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, 4000);
}

// ---- Keyboard shortcut ----
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    hideLoading();
    closeOutput();
  }
});

// ---- Init ----
console.log('%c🧠 Smart AI Group Advisor', 'color:#a78bfa;font-size:1.2rem;font-weight:bold;');
console.log('%cStateless Workflow Architecture Initialized', 'color:#94a3b8;');

// ---- Chart.js Rendering Logic ----
let currentChart = null;

function renderChart(container, chartDataObj) {
  const chartWrapper = document.createElement('div');
  chartWrapper.style.width = '100%';
  chartWrapper.style.maxWidth = '600px';
  chartWrapper.style.margin = '20px auto 30px';
  chartWrapper.style.background = '#ffffff';
  chartWrapper.style.padding = '20px';
  chartWrapper.style.borderRadius = '10px';
  chartWrapper.style.boxShadow = '0 10px 25px rgba(0,0,0,0.2)';
  
  const title = document.createElement('div');
  title.style.color = '#5b21b6';
  title.style.fontWeight = 'bold';
  title.style.textAlign = 'right';
  title.style.marginBottom = '10px';
  title.style.fontSize = '0.9rem';
  title.textContent = 'Performance Index (0 - 20)';
  chartWrapper.appendChild(title);

  const canvas = document.createElement('canvas');
  chartWrapper.appendChild(canvas);
  
  // Prepend to top of the content
  container.insertBefore(chartWrapper, container.firstChild);

  if (currentChart) {
    currentChart.destroy();
  }

  const ctx = canvas.getContext('2d');
  currentChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: chartDataObj.labels,
      datasets: [{
        label: 'Performance Score',
        data: chartDataObj.data,
        backgroundColor: [
          '#ef4444', '#9ca3af', '#f472b6', '#f97316', '#60a5fa', '#a78bfa', '#34d399'
        ],
        borderWidth: 0,
        barThickness: 45
      }]
    },
    options: {
      responsive: true,
      scales: {
        y: {
          beginAtZero: true,
          max: 20,
          grid: { color: '#e5e7eb' },
          ticks: { stepSize: 5, color: '#f97316', font: { weight: 'bold' } }
        },
        x: {
          grid: { display: false },
          ticks: { color: '#4b5563', font: { weight: 'bold' } }
        }
      },
      plugins: {
        legend: { display: false }
      }
    }
  });
}
