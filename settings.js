// Focus Guard Premium - Settings Script
console.log("🔧 Focus Guard Settings Loaded");

// DOM Elements
const securityLevel = document.getElementById('securityLevel');
const blockMethod = document.getElementById('blockMethod');
const deepBlocking = document.getElementById('deepBlocking');
const incognitoBlocking = document.getElementById('incognitoBlocking');
const autoStart = document.getElementById('autoStart');
const breakInterval = document.getElementById('breakInterval');
const breakDuration = document.getElementById('breakDuration');
const soundNotifications = document.getElementById('soundNotifications');
const desktopNotifications = document.getElementById('desktopNotifications');
const theme = document.getElementById('theme');
const language = document.getElementById('language');
const animations = document.getElementById('animations');
const compactView = document.getElementById('compactView');
const emergencyUses = document.getElementById('emergencyUses');
const sessionTimeout = document.getElementById('sessionTimeout');
const autoResume = document.getElementById('autoResume');
const strictMode = document.getElementById('strictMode');
const exportData = document.getElementById('exportData');

// Stats elements
const totalSessions = document.getElementById('totalSessions');
const totalTime = document.getElementById('totalTime');
const sitesBlocked = document.getElementById('sitesBlocked');
const productivity = document.getElementById('productivity');

// Initialize
document.addEventListener('DOMContentLoaded', init);

async function init() {
    console.log("Initializing settings...");
    await loadSettings();
    await loadStats();
    setupEventListeners();
}

async function loadSettings() {
    try {
        const result = await chrome.storage.local.get([
            'securityLevel',
            'blockMethod',
            'deepBlocking',
            'incognitoBlocking',
            'autoStart',
            'breakInterval',
            'breakDuration',
            'soundNotifications',
            'desktopNotifications',
            'theme',
            'language',
            'animations',
            'compactView',
            'emergencyUses',
            'sessionTimeout',
            'autoResume',
            'strictMode',
            'exportData'
        ]);

        console.log("Loaded settings:", result);

        // Set values from storage or defaults
        securityLevel.value = result.securityLevel || 'medium';
        blockMethod.value = result.blockMethod || 'redirect';
        deepBlocking.checked = result.deepBlocking !== false;
        incognitoBlocking.checked = result.incognitoBlocking || false;
        autoStart.value = result.autoStart || 0;
        breakInterval.value = result.breakInterval || 45;
        breakDuration.value = result.breakDuration || 5;
        soundNotifications.checked = result.soundNotifications !== false;
        desktopNotifications.checked = result.desktopNotifications !== false;
        theme.value = result.theme || 'dark';
        language.value = result.language || 'bn';
        animations.checked = result.animations !== false;
        compactView.checked = result.compactView || false;
        emergencyUses.value = result.emergencyUses || 1;
        sessionTimeout.value = result.sessionTimeout || 5;
        autoResume.checked = result.autoResume !== false;
        strictMode.checked = result.strictMode || false;
        exportData.checked = result.exportData || false;

    } catch (error) {
        console.error("Error loading settings:", error);
    }
}

async function loadStats() {
    try {
        const result = await chrome.storage.local.get([
            'sessionsCompleted',
            'totalTimeSaved',
            'blockedSites',
            'focusMode'
        ]);

        console.log("Loaded stats:", result);

        // Update stats display
        totalSessions.textContent = result.sessionsCompleted || 0;
        
        const totalHours = Math.floor((result.totalTimeSaved || 0) / 3600);
        totalTime.textContent = `${totalHours}h`;
        
        sitesBlocked.textContent = (result.blockedSites || []).length;
        
        // Calculate productivity score
        const productivityScore = calculateProductivity(result);
        productivity.textContent = `${productivityScore}%`;

    } catch (error) {
        console.error("Error loading stats:", error);
    }
}

function calculateProductivity(result) {
    const sessions = result.sessionsCompleted || 0;
    const timeSaved = result.totalTimeSaved || 0;
    
    if (sessions === 0) return 0;
    
    const baseScore = Math.min(100, sessions * 10);
    const timeBonus = Math.min(30, Math.floor(timeSaved / 3600));
    
    return Math.min(100, baseScore + timeBonus);
}

function setupEventListeners() {
    // Save settings when any input changes
    const inputs = [
        securityLevel, blockMethod, deepBlocking, incognitoBlocking,
        autoStart, breakInterval, breakDuration, soundNotifications,
        desktopNotifications, theme, language, animations, compactView,
        emergencyUses, sessionTimeout, autoResume, strictMode, exportData
    ];

    inputs.forEach(input => {
        if (input.type === 'checkbox') {
            input.addEventListener('change', saveSettings);
        } else {
            input.addEventListener('change', saveSettings);
            input.addEventListener('input', saveSettings);
        }
    });
}

async function saveSettings() {
    try {
        const settings = {
            securityLevel: securityLevel.value,
            blockMethod: blockMethod.value,
            deepBlocking: deepBlocking.checked,
            incognitoBlocking: incognitoBlocking.checked,
            autoStart: parseInt(autoStart.value) || 0,
            breakInterval: parseInt(breakInterval.value) || 45,
            breakDuration: parseInt(breakDuration.value) || 5,
            soundNotifications: soundNotifications.checked,
            desktopNotifications: desktopNotifications.checked,
            theme: theme.value,
            language: language.value,
            animations: animations.checked,
            compactView: compactView.checked,
            emergencyUses: parseInt(emergencyUses.value) || 1,
            sessionTimeout: parseInt(sessionTimeout.value) || 5,
            autoResume: autoResume.checked,
            strictMode: strictMode.checked,
            exportData: exportData.checked
        };

        await chrome.storage.local.set(settings);
        showMessage('সেটিংস সফলভাবে সেভ হয়েছে!', 'success');
        
    } catch (error) {
        console.error("Error saving settings:", error);
        showMessage('সেটিংস সেভ করতে সমস্যা হয়েছে!', 'error');
    }
}

async function resetSettings() {
    const confirmed = confirm('আপনি কি নিশ্চিত যে আপনি সব সেটিংস ডিফল্টে রিসেট করতে চান?');
    
    if (confirmed) {
        try {
            await chrome.storage.local.clear();
            
            // Set default blocked sites
            const DEFAULT_BLOCKED_SITES = [
                'facebook.com',
                'youtube.com', 
                'instagram.com',
                'whatsapp.com',
                'twitter.com',
                'tiktok.com',
                'netflix.com',
                'reddit.com',
                'pinterest.com'
            ];
            
            await chrome.storage.local.set({
                blockedSites: DEFAULT_BLOCKED_SITES,
                focusMode: false,
                remainingTime: 0,
                emergencyUsed: false,
                sessionsCompleted: 0,
                totalTimeSaved: 0
            });
            
            // Reload settings
            await loadSettings();
            showMessage('সব সেটিংস ডিফল্টে রিসেট করা হয়েছে!', 'success');
            
        } catch (error) {
            console.error("Error resetting settings:", error);
            showMessage('সেটিংস রিসেট করতে সমস্যা হয়েছে!', 'error');
        }
    }
}

async function exportData() {
    try {
        const allData = await chrome.storage.local.get(null);
        const dataStr = JSON.stringify(allData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        
        const url = URL.createObjectURL(dataBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `focus-guard-backup-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        
        URL.revokeObjectURL(url);
        showMessage('ডেটা সফলভাবে এক্সপোর্ট হয়েছে!', 'success');
        
    } catch (error) {
        console.error("Error exporting data:", error);
        showMessage('ডেটা এক্সপোর্ট করতে সমস্যা হয়েছে!', 'error');
    }
}

async function importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        try {
            const text = await file.text();
            const data = JSON.parse(text);
            
            await chrome.storage.local.clear();
            await chrome.storage.local.set(data);
            
            await loadSettings();
            await loadStats();
            
            showMessage('ডেটা সফলভাবে ইম্পোর্ট হয়েছে!', 'success');
            
        } catch (error) {
            console.error("Error importing data:", error);
            showMessage('ডেটা ইম্পোর্ট করতে সমস্যা হয়েছে! ফাইলটি বৈধ কিনা চেক করুন।', 'error');
        }
    };
    
    input.click();
}

async function clearAllData() {
    const confirmed = confirm('⚠️ সতর্কতা! আপনি কি নিশ্চিত যে আপনি সব ডেটা ক্লিয়ার করতে চান?\n\nএটি সব সেটিংস, স্ট্যাটিস্টিক্স এবং ব্লক করা সাইটের লিস্ট মুছে ফেলবে!');
    
    if (confirmed) {
        try {
            await chrome.storage.local.clear();
            
            // Set default values
            const DEFAULT_BLOCKED_SITES = [
                'facebook.com',
                'youtube.com', 
                'instagram.com',
                'whatsapp.com',
                'twitter.com',
                'tiktok.com',
                'netflix.com',
                'reddit.com',
                'pinterest.com'
            ];
            
            await chrome.storage.local.set({
                blockedSites: DEFAULT_BLOCKED_SITES,
                focusMode: false,
                remainingTime: 0,
                emergencyUsed: false,
                sessionsCompleted: 0,
                totalTimeSaved: 0
            });
            
            await loadSettings();
            await loadStats();
            
            showMessage('সমস্ত ডেটা সফলভাবে ক্লিয়ার করা হয়েছে!', 'success');
            
        } catch (error) {
            console.error("Error clearing data:", error);
            showMessage('ডেটা ক্লিয়ার করতে সমস্যা হয়েছে!', 'error');
        }
    }
}

function showMessage(message, type = 'info') {
    // Remove existing messages
    const existingMessages = document.querySelectorAll('.message-toast');
    existingMessages.forEach(msg => msg.remove());
    
    // Create new message
    const messageElement = document.createElement('div');
    messageElement.className = 'message-toast';
    messageElement.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        padding: 15px 25px;
        border-radius: 10px;
        color: white;
        font-weight: bold;
        z-index: 10000;
        background: ${type === 'error' ? '#e74c3c' : type === 'success' ? '#2ecc71' : '#3498db'};
        box-shadow: 0 5px 15px rgba(0,0,0,0.3);
        animation: slideDown 0.3s ease;
    `;
    messageElement.textContent = message;
    
    document.body.appendChild(messageElement);
    
    // Remove after 3 seconds
    setTimeout(() => {
        if (messageElement.parentNode) {
            messageElement.style.animation = 'slideUp 0.3s ease';
            setTimeout(() => {
                if (messageElement.parentNode) {
                    document.body.removeChild(messageElement);
                }
            }, 300);
        }
    }, 3000);
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideDown {
        from { transform: translateX(-50%) translateY(-100%); opacity: 0; }
        to { transform: translateX(-50%) translateY(0); opacity: 1; }
    }
    
    @keyframes slideUp {
        from { transform: translateX(-50%) translateY(0); opacity: 1; }
        to { transform: translateX(-50%) translateY(-100%); opacity: 0; }
    }
`;
document.head.appendChild(style);

// Global functions for buttons
window.saveSettings = saveSettings;
window.resetSettings = resetSettings;
window.exportData = exportData;
window.importData = importData;
window.clearAllData = clearAllData;

console.log("🔧 Focus Guard Settings Ready");