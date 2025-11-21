// Focus Guard Premium - Background Script
console.log("🔧 Focus Guard Background Script Started");

// Default blocked sites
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

// Initialize extension
chrome.runtime.onInstalled.addListener(async () => {
    console.log("Focus Guard Premium installed!");
    
    // Set default values
    const result = await chrome.storage.local.get(['blockedSites', 'focusMode']);
    
    if (!result.blockedSites) {
        await chrome.storage.local.set({ blockedSites: DEFAULT_BLOCKED_SITES });
    }
    
    if (result.focusMode === undefined) {
        await chrome.storage.local.set({ 
            focusMode: false,
            remainingTime: 0,
            emergencyUsed: false,
            sessionsCompleted: 0,
            totalTimeSaved: 0,
            endTime: null
        });
    }

    // Create alarm for daily emergency reset
    chrome.alarms.create('resetEmergency', { periodInMinutes: 1440 });
});

// Handle messages from popup and content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log("Message received:", request.action);
    
    switch (request.action) {
        case 'startFocusMode':
            handleStartFocusMode(request.duration);
            sendResponse({ success: true });
            break;
            
        case 'stopFocusMode':
            handleStopFocusMode();
            sendResponse({ success: true });
            break;
            
        case 'useEmergency':
            handleEmergencyUse(sendResponse);
            return true; // Keep channel open for async response
            
        case 'checkBlocked':
            handleCheckBlocked(request.url, sendResponse);
            return true; // Keep channel open for async response
            
        case 'getState':
            handleGetState(sendResponse);
            return true;
    }
});

// Web navigation listener - block sites during focus mode
chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
    if (details.frameId !== 0) return; // Only block main frame
    
    try {
        const result = await chrome.storage.local.get(['focusMode', 'blockedSites']);
        
        if (result.focusMode && shouldBlockSite(details.url, result.blockedSites || [])) {
            console.log("🚫 Blocking site:", details.url);
            chrome.tabs.update(details.tabId, {
                url: chrome.runtime.getURL('blocked.html') + '?url=' + encodeURIComponent(details.url)
            });
        }
    } catch (error) {
        console.error("Navigation blocking error:", error);
    }
});

function shouldBlockSite(url, blockedSites) {
    try {
        const urlObj = new URL(url);
        const hostname = urlObj.hostname.toLowerCase();
        
        return blockedSites.some(site => {
            const sitePattern = site.toLowerCase().replace(/\*/g, '.*');
            const regex = new RegExp(`^${sitePattern}$`);
            return regex.test(hostname);
        });
    } catch (error) {
        console.error("Error checking site:", error);
        return false;
    }
}

async function handleStartFocusMode(duration) {
    console.log(`🎯 Focus mode started for ${duration} seconds`);
    
    const endTime = new Date();
    endTime.setSeconds(endTime.getSeconds() + duration);

    // Update storage
    await chrome.storage.local.set({
        focusMode: true,
        remainingTime: duration,
        endTime: endTime.toISOString(),
        emergencyUsed: false
    });

    // Block currently open tabs that should be blocked
    const tabs = await chrome.tabs.query({});
    const result = await chrome.storage.local.get(['blockedSites']);
    
    for (const tab of tabs) {
        if (shouldBlockSite(tab.url, result.blockedSites || [])) {
            chrome.tabs.update(tab.id, {
                url: chrome.runtime.getURL('blocked.html') + '?url=' + encodeURIComponent(tab.url)
            });
        }
    }
}

async function handleStopFocusMode() {
    console.log('🛑 Focus mode stopped');
    
    await chrome.storage.local.set({
        focusMode: false,
        remainingTime: 0,
        endTime: null
    });
}

async function handleEmergencyUse(sendResponse) {
    try {
        const result = await chrome.storage.local.get(['emergencyUsed']);
        
        if (result.emergencyUsed) {
            sendResponse({ success: false, message: 'আপনি ইতিমধ্যে আজকের জরুরী বাটন ব্যবহার করেছেন!' });
            return;
        }
        
        await chrome.storage.local.set({ emergencyUsed: true });
        await handleStopFocusMode();
        
        sendResponse({ success: true });
        
    } catch (error) {
        console.error("Emergency use error:", error);
        sendResponse({ success: false, message: 'জরুরী বাটন ব্যবহার করতে সমস্যা হয়েছে!' });
    }
}

async function handleCheckBlocked(url, sendResponse) {
    try {
        const result = await chrome.storage.local.get(['focusMode', 'blockedSites']);
        const shouldBlock = result.focusMode && shouldBlockSite(url, result.blockedSites || []);
        
        sendResponse({ shouldBlock: shouldBlock });
    } catch (error) {
        console.error("Check blocked error:", error);
        sendResponse({ shouldBlock: false });
    }
}

async function handleGetState(sendResponse) {
    try {
        const result = await chrome.storage.local.get([
            'focusMode', 
            'remainingTime', 
            'emergencyUsed',
            'blockedSites',
            'sessionsCompleted',
            'totalTimeSaved'
        ]);
        
        sendResponse({
            focusMode: result.focusMode || false,
            remainingTime: result.remainingTime || 0,
            emergencyUsed: result.emergencyUsed || false,
            blockedSites: result.blockedSites || [],
            sessionsCompleted: result.sessionsCompleted || 0,
            totalTimeSaved: result.totalTimeSaved || 0
        });
    } catch (error) {
        console.error("Get state error:", error);
        sendResponse({ error: "Failed to get state" });
    }
}

// Monitor tab updates
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
    if (changeInfo.url) {
        await checkAndBlockTab(tab);
    }
});

async function checkAndBlockTab(tab) {
    try {
        const result = await chrome.storage.local.get(['focusMode', 'blockedSites']);
        
        if (result.focusMode && shouldBlockSite(tab.url, result.blockedSites || [])) {
            chrome.tabs.update(tab.id, {
                url: chrome.runtime.getURL('blocked.html') + '?url=' + encodeURIComponent(tab.url)
            });
        }
    } catch (error) {
        console.error("Tab blocking error:", error);
    }
}

// Alarm for daily emergency reset
chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === 'resetEmergency') {
        await chrome.storage.local.set({ emergencyUsed: false });
        console.log('🔄 Emergency button reset for new day');
    }
});

// Periodic check for expired focus sessions
setInterval(async () => {
    try {
        const result = await chrome.storage.local.get(['focusMode', 'endTime']);
        
        if (result.focusMode && result.endTime) {
            const endTime = new Date(result.endTime);
            const now = new Date();
            
            if (now >= endTime) {
                console.log('⏰ Focus session expired automatically');
                await handleStopFocusMode();
            }
        }
    } catch (error) {
        console.error("Periodic check error:", error);
    }
}, 30000); // Check every 30 seconds

console.log("🔧 Focus Guard Background Script Ready");