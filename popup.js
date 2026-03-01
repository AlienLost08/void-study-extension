// VOID Study - Popup Script

// State
let flashcards = [];
let notes = [];
let timerInterval = null;
let timeLeft = 25 * 60;
let isRunning = false;
let focusDuration = 25;
let breakDuration = 5;
let sessionsCompleted = 0;
let totalFocusMinutes = 0;

// DOM Elements
const elements = {
  // Tabs
  tabs: document.querySelectorAll('.tab'),
  tabContents: document.querySelectorAll('.tab-content'),
  
  // Summarize
  summarizeBtn: document.getElementById('summarizeBtn'),
  summaryResult: document.getElementById('summaryResult'),
  summaryContent: document.getElementById('summaryContent'),
  copySummary: document.getElementById('copySummary'),
  extractPointsBtn: document.getElementById('extractPointsBtn'),
  pointsResult: document.getElementById('pointsResult'),
  pointsList: document.getElementById('pointsList'),
  
  // Flashcards
  generateCardsBtn: document.getElementById('generateCardsBtn'),
  flashcardsContainer: document.getElementById('flashcardsContainer'),
  cardCount: document.getElementById('cardCount'),
  shuffleDeck: document.getElementById('shuffleDeck'),
  clearDeck: document.getElementById('clearDeck'),
  
  // Focus
  timerDisplay: document.getElementById('timerDisplay'),
  startTimer: document.getElementById('startTimer'),
  pauseTimer: document.getElementById('pauseTimer'),
  resetTimer: document.getElementById('resetTimer'),
  focusDuration: document.getElementById('focusDuration'),
  breakDuration: document.getElementById('breakDuration'),
  sessionsCompleted: document.getElementById('sessionsCompleted'),
  totalFocusTime: document.getElementById('totalFocusTime'),
  newBlockedSite: document.getElementById('newBlockedSite'),
  addBlockedSite: document.getElementById('addBlockedSite'),
  blockedSites: document.getElementById('blockedSites'),
  
  // Notes
  quickNote: document.getElementById('quickNote'),
  saveNote: document.getElementById('saveNote'),
  notesList: document.getElementById('notesList'),
  exportNotes: document.getElementById('exportNotes')
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  setupEventListeners();
  updateTimerDisplay();
});

// Load data from storage
function loadData() {
  chrome.storage.local.get(['flashcards', 'notes', 'sessionsCompleted', 'totalFocusMinutes', 'focusDuration', 'breakDuration', 'blockedSites'], (result) => {
    flashcards = result.flashcards || [];
    notes = result.notes || [];
    sessionsCompleted = result.sessionsCompleted || 0;
    totalFocusMinutes = result.totalFocusMinutes || 0;
    focusDuration = result.focusDuration || 25;
    breakDuration = result.breakDuration || 5;
    
    updateFlashcardsDisplay();
    updateNotesDisplay();
    updateStats();
    
    elements.focusDuration.value = focusDuration;
    elements.breakDuration.value = breakDuration;
  });
}

// Save data to storage
function saveData() {
  chrome.storage.local.set({
    flashcards,
    notes,
    sessionsCompleted,
    totalFocusMinutes,
    focusDuration,
    breakDuration
  });
}

// Setup event listeners
function setupEventListeners() {
  // Tab switching
  elements.tabs.forEach(tab => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
  });
  
  // Summarize
  elements.summarizeBtn.addEventListener('click', summarizePage);
  elements.copySummary.addEventListener('click', () => copyToClipboard(elements.summaryContent.textContent));
  elements.extractPointsBtn.addEventListener('click', extractPoints);
  
  // Flashcards
  elements.generateCardsBtn.addEventListener('click', generateFlashcards);
  elements.shuffleDeck.addEventListener('click', shuffleFlashcards);
  elements.clearDeck.addEventListener('click', clearFlashcards);
  
  // Timer
  elements.startTimer.addEventListener('click', startTimer);
  elements.pauseTimer.addEventListener('click', pauseTimer);
  elements.resetTimer.addEventListener('click', resetTimer);
  elements.focusDuration.addEventListener('change', (e) => {
    focusDuration = parseInt(e.target.value);
    timeLeft = focusDuration * 60;
    updateTimerDisplay();
    saveData();
  });
  elements.breakDuration.addEventListener('change', (e) => {
    breakDuration = parseInt(e.target.value);
    saveData();
  });
  
  // Blocked sites
  elements.addBlockedSite.addEventListener('click', addBlockedSite);
  elements.newBlockedSite.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addBlockedSite();
  });
  
  // Notes
  elements.saveNote.addEventListener('click', saveNote);
  elements.exportNotes.addEventListener('click', exportNotes);
}

// Tab switching
function switchTab(tabId) {
  elements.tabs.forEach(t => t.classList.remove('active'));
  elements.tabContents.forEach(c => c.classList.remove('active'));
  
  document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
  document.getElementById(tabId).classList.add('active');
}

// ==================== SUMMARIZE ====================

async function summarizePage() {
  const btn = elements.summarizeBtn;
  const btnText = btn.querySelector('.btn-text');
  const btnLoading = btn.querySelector('.btn-loading');
  
  btnText.style.display = 'none';
  btnLoading.style.display = 'inline';
  
  try {
    // Get current tab content
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    // Send message to content script to get page content
    const results = await chrome.tabs.sendMessage(tab.id, { action: 'getPageContent' });
    
    if (results && results.content) {
      // Generate summary using AI (simulated)
      const summary = generateSummary(results.title, results.content);
      elements.summaryContent.textContent = summary;
      elements.summaryResult.style.display = 'block';
    } else {
      elements.summaryContent.textContent = 'Could not extract content from this page.';
      elements.summaryResult.style.display = 'block';
    }
  } catch (error) {
    elements.summaryContent.textContent = 'Error: ' + error.message;
    elements.summaryResult.style.display = 'block';
  }
  
  btnText.style.display = 'inline';
  btnLoading.style.display = 'none';
}

function generateSummary(title, content) {
  // Simulated AI summary - in production, use OpenAI/Ollama
  const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 20);
  const summary = [
    `📄 **${title}**`,
    '',
    '**Summary:**',
    sentences.slice(0, 3).map(s => s.trim()).join('. ') + '.',
    '',
    `📖 This page contains approximately ${content.split(/\s+/).length} words.`
  ];
  
  return summary.join('\n');
}

async function extractPoints() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const results = await chrome.tabs.sendMessage(tab.id, { action: 'getPageContent' });
    
    if (results && results.content) {
      const points = extractKeyPoints(results.content);
      elements.pointsList.innerHTML = points.map(p => `<li>${p}</li>`).join('');
      elements.pointsResult.style.display = 'block';
    }
  } catch (error) {
    elements.pointsList.innerHTML = '<li>Error extracting points</li>';
    elements.pointsResult.style.display = 'block';
  }
}

function extractKeyPoints(content) {
  // Simple extractive summarization
  const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 30);
  const importantKeywords = ['important', 'key', 'main', 'essential', 'critical', 'must', 'should', 'need', 'best', 'top'];
  
  // Score sentences
  const scored = sentences.map(s => {
    let score = 0;
    importantKeywords.forEach(kw => {
      if (s.toLowerCase().includes(kw)) score += 1;
    });
    score += s.split(',').length - 1; // Bonus for lists
    return { text: s.trim(), score };
  });
  
  // Return top 5 points
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(s => s.text);
}

// ==================== FLASHCARDS ====================

async function generateFlashcards() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const results = await chrome.tabs.sendMessage(tab.id, { action: 'getPageContent' });
    
    if (results && results.content) {
      // Generate flashcards from content (simulated AI)
      const newCards = generateCardsFromContent(results.title, results.content);
      flashcards = [...flashcards, ...newCards];
      saveData();
      updateFlashcardsDisplay();
    }
  } catch (error) {
    alert('Error generating flashcards: ' + error.message);
  }
}

function generateCardsFromContent(title, content) {
  // Generate Q&A pairs from content
  const pairs = [
    { q: `What is the main topic of "${title}"?`, a: extractMainTopic(content) },
    { q: `Key takeaway 1 from "${title}"`, a: extractKeyTakeaway(content, 0) },
    { q: `Key takeaway 2 from "${title}"`, a: extractKeyTakeaway(content, 1) },
    { q: `Important concept from "${title}"`, a: extractConcept(content) }
  ];
  
  return pairs.map((p, i) => ({
    id: Date.now() + i,
    question: p.q,
    answer: p.a,
    source: title,
    reviewed: false
  }));
}

function extractMainTopic(content) {
  const words = content.split(/\s+/).slice(0, 20).join(' ');
  return `The page discusses ${words}...`;
}

function extractKeyTakeaway(content, index) {
  const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 40);
  if (sentences[index]) {
    return sentences[index].trim() + '.';
  }
  return 'See page for details.';
}

function extractConcept(content) {
  const concepts = ['important', 'key', 'main', 'essential', 'fundamental'];
  const sentences = content.split(/[.!?]+/).filter(s => 
    concepts.some(c => s.toLowerCase().includes(c))
  );
  return sentences[0]?.trim() || 'See page for details.';
}

function updateFlashcardsDisplay() {
  if (flashcards.length === 0) {
    elements.flashcardsContainer.innerHTML = `
      <div class="empty-state">
        <p>No flashcards yet</p>
        <p class="hint">Generate flashcards from a webpage to get started!</p>
      </div>
    `;
  } else {
    elements.flashcardsContainer.innerHTML = flashcards.map(card => `
      <div class="flashcard" data-id="${card.id}">
        <div class="flashcard-front">${card.question}</div>
        <div class="flashcard-back">${card.answer}</div>
      </div>
    `).join('');
    
    // Add click to flip
    document.querySelectorAll('.flashcard').forEach(card => {
      card.addEventListener('click', () => card.classList.toggle('flipped'));
    });
  }
  
  elements.cardCount.textContent = flashcards.length;
}

function shuffleFlashcards() {
  flashcards = flashcards.sort(() => Math.random() - 0.5);
  updateFlashcardsDisplay();
}

function clearFlashcards() {
  if (confirm('Clear all flashcards?')) {
    flashcards = [];
    saveData();
    updateFlashcardsDisplay();
  }
}

// ==================== FOCUS TIMER ====================

function updateTimerDisplay() {
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const timeStr = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  
  elements.timerDisplay.querySelector('.time').textContent = timeStr;
  
  // Update title
  document.title = isRunning ? `(${timeStr}) VOID Study` : 'VOID Study';
}

function startTimer() {
  if (isRunning) return;
  
  isRunning = true;
  elements.startTimer.textContent = '⏸ Running...';
  
  timerInterval = setInterval(() => {
    timeLeft--;
    updateTimerDisplay();
    
    if (timeLeft <= 0) {
      timerComplete();
    }
  }, 1000);
}

function pauseTimer() {
  isRunning = false;
  clearInterval(timerInterval);
  elements.startTimer.textContent = '▶ Start';
}

function resetTimer() {
  pauseTimer();
  timeLeft = focusDuration * 60;
  updateTimerDisplay();
}

function timerComplete() {
  pauseTimer();
  
  sessionsCompleted++;
  totalFocusMinutes += focusDuration;
  saveData();
  updateStats();
  
  // Play notification sound (optional)
  // Notify user
  const notification = new Notification('VOID Study', {
    body: `🎉 Focus session complete! You've completed ${sessionsCompleted} sessions today.`,
    icon: 'icons/icon128.png'
  });
  
  // Reset timer
  if (confirm('🎉 Session complete! Take a break?')) {
    timeLeft = breakDuration * 60;
    updateTimerDisplay();
    startTimer();
  } else {
    timeLeft = focusDuration * 60;
    updateTimerDisplay();
  }
}

function updateStats() {
  elements.sessionsCompleted.textContent = sessionsCompleted;
  
  const hours = Math.floor(totalFocusMinutes / 60);
  const mins = totalFocusMinutes % 60;
  elements.totalFocusTime.textContent = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
}

function addBlockedSite() {
  const site = elements.newBlockedSite.value.trim();
  if (!site) return;
  
  // In production, implement actual blocking via permissions
  const siteEl = document.createElement('div');
  siteEl.className = 'site-tag';
  siteEl.innerHTML = `${site} <button onclick="this.parentElement.remove()">×</button>`;
  elements.blockedSites.appendChild(siteEl);
  
  elements.newBlockedSite.value = '';
}

// ==================== NOTES ====================

function saveNote() {
  const content = elements.quickNote.value.trim();
  if (!content) return;
  
  const note = {
    id: Date.now(),
    content,
    date: new Date().toLocaleDateString()
  };
  
  notes.unshift(note);
  elements.quickNote.value = '';
  saveData();
  updateNotesDisplay();
}

function updateNotesDisplay() {
  if (notes.length === 0) {
    elements.notesList.innerHTML = '<div class="empty-state"><p>No notes yet</p></div>';
  } else {
    elements.notesList.innerHTML = notes.map(note => `
      <div class="note" data-id="${note.id}">
        <div class="note-content">${note.content}</div>
        <div class="note-footer">
          <span class="note-date">${note.date}</span>
          <button class="delete-note" onclick="deleteNote(${note.id})">🗑️</button>
        </div>
      </div>
    `).join('');
  }
}

function deleteNote(id) {
  notes = notes.filter(n => n.id !== id);
  saveData();
  updateNotesDisplay();
}

function exportNotes() {
  const text = notes.map(n => `[${n.date}]\n${n.content}\n`).join('\n---\n\n');
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = 'void-study-notes.txt';
  a.click();
  
  URL.revokeObjectURL(url);
}

// ==================== UTILITIES ====================

function copyToClipboard(text) {
  navigator.clipboard.writeText(text).then(() => {
    elements.copySummary.textContent = '✅ Copied!';
    setTimeout(() => {
      elements.copySummary.textContent = '📋 Copy';
    }, 2000);
  });
}

// Global function for delete
window.deleteNote = deleteNote;
