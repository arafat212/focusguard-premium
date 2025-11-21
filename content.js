// Focus Guard Premium - Content Script
console.log("🔧 Focus Guard Content Script Loaded");

// Content script to enhance blocking
(async function() {
    console.log("Checking if current page should be blocked...");
    
    try {
        // Check if current page should be blocked
        const result = await chrome.storage.local.get(['focusMode', 'blockedSites']);
        
        console.log("Focus mode:", result.focusMode);
        console.log("Blocked sites:", result.blockedSites);
        
        if (result.focusMode && shouldBlockSite(window.location.href, result.blockedSites || [])) {
            console.log("Blocking current page:", window.location.href);
            blockPage();
        }
    } catch (error) {
        console.error("Error in content script:", error);
    }
})();

function shouldBlockSite(url, blockedSites) {
    try {
        const urlObj = new URL(url);
        const hostname = urlObj.hostname.toLowerCase();
        
        const shouldBlock = blockedSites.some(site => {
            const sitePattern = site.toLowerCase().replace(/\*/g, '.*');
            const regex = new RegExp(`^${sitePattern}$`);
            return regex.test(hostname);
        });
        
        console.log(`Should block ${url}: ${shouldBlock}`);
        return shouldBlock;
        
    } catch (error) {
        console.error("Error checking site:", error);
        return false;
    }
}

function blockPage() {
    // Redirect to blocked page if not already there
    if (!window.location.href.includes('blocked.html')) {
        console.log("Redirecting to blocked page...");
        window.location.href = chrome.runtime.getURL('blocked.html') + '?url=' + encodeURIComponent(window.location.href);
    }
}

// Listen for storage changes
chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local' && changes.focusMode) {
        console.log("Focus mode changed:", changes.focusMode.newValue);
        
        if (changes.focusMode.newValue) {
            // Focus mode started, check if should block
            chrome.storage.local.get(['blockedSites'], (result) => {
                if (shouldBlockSite(window.location.href, result.blockedSites || [])) {
                    blockPage();
                }
            });
        }
    }
});