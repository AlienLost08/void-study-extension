// VOID Study - Content Script
// Runs on web pages to extract content for AI processing

// Listen for messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'getPageContent') {
    const content = extractPageContent();
    sendResponse(content);
  }
  return true;
});

// Extract main content from the page
function extractPageContent() {
  const title = document.title || '';
  
  // Try to find main content
  let content = '';
  
  // Method 1: Look for article or main content
  const article = document.querySelector('article') || 
                 document.querySelector('main') ||
                 document.querySelector('.content') ||
                 document.querySelector('#content') ||
                 document.querySelector('.post-content') ||
                 document.querySelector('.article-content');
  
  if (article) {
    content = article.innerText;
  } else {
    // Method 2: Get body text but clean it
    content = cleanText(document.body.innerText);
  }
  
  // Limit content length
  content = content.slice(0, 10000);
  
  return {
    title,
    content,
    url: window.location.href
  };
}

// Clean extracted text
function cleanText(text) {
  return text
    .replace(/\s+/g, ' ')           // Multiple spaces to single
    .replace(/\n\s*\n/g, '\n\n')    // Multiple newlines
    .trim();
}

// Add floating button for quick access
function addQuickButton() {
  // Only add if not already present
  if (document.getElementById('void-study-btn')) return;
  
  const button = document.createElement('div');
  button.id = 'void-study-btn';
  button.innerHTML = '🚀';
  button.title = 'VOID Study - Click to summarize';
  button.style.cssText = `
    position: fixed;
    bottom: 20px;
    right: 20px;
    width: 50px;
    height: 50px;
    background: linear-gradient(135deg, #6366f1, #a855f7);
    border-radius: 50%;
    cursor: pointer;
    z-index: 999999;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 24px;
    box-shadow: 0 4px 15px rgba(99, 102, 241, 0.4);
    transition: transform 0.2s, box-shadow 0.2s;
  `;
  
  button.addEventListener('mouseenter', () => {
    button.style.transform = 'scale(1.1)';
    button.style.boxShadow = '0 6px 20px rgba(99, 102, 241, 0.6)';
  });
  
  button.addEventListener('mouseleave', () => {
    button.style.transform = 'scale(1)';
    button.style.boxShadow = '0 4px 15px rgba(99, 102, 241, 0.4)';
  });
  
  button.addEventListener('click', () => {
    // Open popup
    chrome.runtime.sendMessage({ action: 'openPopup' });
  });
  
  document.body.appendChild(button);
}

// Initialize
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', addQuickButton);
} else {
  addQuickButton();
}

// Also inject styles for page highlighting
const style = document.createElement('style');
style.textContent = `
  .void-study-highlight {
    background: linear-gradient(120deg, rgba(99, 102, 241, 0.2), rgba(168, 85, 247, 0.2));
    border-radius: 3px;
    padding: 2px;
  }
`;
document.head.appendChild(style);

console.log('[VOID Study] Content script loaded');
