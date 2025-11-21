// Focus Guard Premium - Blocked Page Script
console.log("🔧 Focus Guard Blocked Page Loaded");

// DOM Elements
const blockedUrlElement = document.getElementById('blockedUrl');
const remainingTimeElement = document.getElementById('remainingTime');
const emergencyBtn = document.getElementById('emergencyBtn');

// Initialize
document.addEventListener('DOMContentLoaded', init);

async function init() {
    console.log("Initializing blocked page...");
    
    // Get blocked URL from query parameters
    const urlParams = new URLSearchParams(window.location.search);
    const blockedUrl = urlParams.get('url');
    
    if (blockedUrl) {
        blockedUrlElement.textContent = decodeURIComponent(blockedUrl);
    } else {
        blockedUrlElement.textContent = 'URL পাওয়া যায়নি';
    }
    
    await loadState();
    startTimerUpdate();
}

async function loadState() {
    try {
        const result = await chrome.storage.local.get([
            'focusMode',
            'remainingTime',
            'endTime',
            'emergencyUsed'
        ]);

        console.log("Blocked page loaded state:", result);

        // Update emergency button state
        emergencyBtn.disabled = result.emergencyUsed || false;

        // Calculate remaining time
        if (result.focusMode && result.endTime) {
            const endTime = new Date(result.endTime);
            const now = new Date();
            const remainingTime = Math.floor((endTime - now) / 1000);
            
            if (remainingTime > 0) {
                updateRemainingTime(remainingTime);
            } else {
                updateRemainingTime(0);
            }
        } else {
            updateRemainingTime(0);
        }

    } catch (error) {
        console.error("Error loading state in blocked page:", error);
    }
}

function startTimerUpdate() {
    // Update timer every second
    setInterval(async () => {
        const result = await chrome.storage.local.get(['focusMode', 'endTime']);
        
        if (result.focusMode && result.endTime) {
            const endTime = new Date(result.endTime);
            const now = new Date();
            const remainingTime = Math.floor((endTime - now) / 1000);
            
            if (remainingTime > 0) {
                updateRemainingTime(remainingTime);
            } else {
                updateRemainingTime(0);
                // Auto redirect when time is up
                setTimeout(() => {
                    window.location.href = 'https://www.google.com';
                }, 2000);
            }
        }
    }, 1000);
}

function updateRemainingTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (seconds <= 0) {
        remainingTimeElement.textContent = 'ফোকাস সেশন শেষ!';
        remainingTimeElement.style.color = '#2ecc71';
    } else {
        remainingTimeElement.textContent = 
            `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        remainingTimeElement.style.color = '#FFD700';
    }
}

async function useEmergency() {
    if (emergencyBtn.disabled) {
        alert('আপনি ইতিমধ্যে আজকের জরুরী বাটন ব্যবহার করেছেন!');
        return;
    }

    const confirmed = confirm('আপনি কি নিশ্চিত যে আপনি ফোকাস মোড বন্ধ করতে চান?\n\nদ্রষ্টব্য: এটি দিনে একবার ব্যবহার করা যাবে!');

    if (confirmed) {
        try {
            const response = await chrome.runtime.sendMessage({ action: 'useEmergency' });
            
            if (response && response.success) {
                emergencyBtn.disabled = true;
                remainingTimeElement.textContent = 'ফোকাস মোড বন্ধ!';
                remainingTimeElement.style.color = '#2ecc71';
                
                // Redirect after 2 seconds
                setTimeout(() => {
                    window.location.href = 'https://www.google.com';
                }, 2000);
                
                showMessage('জরুরী বাটন ব্যবহৃত হয়েছে', 'success');
            } else {
                showMessage(response?.message || 'জরুরী বাটন ব্যবহার করা সম্ভব নয়!', 'error');
            }
        } catch (error) {
            console.error("Emergency use error:", error);
            showMessage('জরুরী বাটন ব্যবহার করতে সমস্যা হয়েছে!', 'error');
        }
    }
}

function goToProductiveSite() {
    const productiveSites = [
        'https://www.wikipedia.org',
        'https://www.coursera.org',
        'https://www.khanacademy.org',
        'https://www.duolingo.com',
        'https://www.github.com',
        'https://stackoverflow.com'
    ];
    
    const randomSite = productiveSites[Math.floor(Math.random() * productiveSites.length)];
    window.location.href = randomSite;
}

function showMessage(message, type = 'info') {
    // Create a temporary message element
    const messageElement = document.createElement('div');
    messageElement.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        padding: 15px 25px;
        border-radius: 10px;
        color: white;
        font-weight: bold;
        z-index: 1000;
        background: ${type === 'error' ? '#e74c3c' : type === 'success' ? '#2ecc71' : '#3498db'};
        box-shadow: 0 5px 15px rgba(0,0,0,0.3);
    `;
    messageElement.textContent = message;
    
    document.body.appendChild(messageElement);
    
    // Remove after 3 seconds
    setTimeout(() => {
        document.body.removeChild(messageElement);
    }, 3000);
}

// Handle keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Ctrl + Shift + E for emergency
    if (e.ctrlKey && e.shiftKey && e.key === 'E') {
        e.preventDefault();
        useEmergency();
    }
    
    // Escape key to go to productive site
    if (e.key === 'Escape') {
        e.preventDefault();
        goToProductiveSite();
    }
});

console.log("🔧 Focus Guard Blocked Page Ready");