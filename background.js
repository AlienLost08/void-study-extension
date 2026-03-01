// VOID Study - Background Service Worker

// Handle extension installation
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('[VOID Study] Extension installed');
    
    // Set default settings
    chrome.storage.local.set({
      flashcards: [],
      notes: [],
      sessionsCompleted: 0,
      totalFocusMinutes: 0,
      focusDuration: 25,
      breakDuration: 5,
      blockedSites: []
    });
  }
});

// Handle messages from popup or content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'openPopup') {
    // Open the popup
    chrome.action.openPopup();
  }
  
  return true;
});

// Handle keyboard shortcuts
chrome.commands.onCommand.addListener((command) => {
  if (command === 'summarize-page') {
    chrome.action.openPopup();
  }
});

// Badge update for focus mode
function updateBadge(text) {
  chrome.action.setBadgeText({ text: text });
  chrome.action.setBadgeBackgroundColor({ color: '#6366f1' });
}

console.log('[VOID Study] Background service worker loaded');
