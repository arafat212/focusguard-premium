// Focus Guard Premium - Sites Manager Script
console.log("🔧 Focus Guard Sites Manager Loaded");

// DOM Elements
const sitesList = document.getElementById('sitesList');
const addSiteInput = document.getElementById('addSiteInput');
const addSiteBtn = document.getElementById('addSiteBtn');
const importSitesBtn = document.getElementById('importSitesBtn');
const exportSitesBtn = document.getElementById('exportSitesBtn');
const clearAllBtn = document.getElementById('clearAllBtn');
const totalSitesCount = document.getElementById('totalSitesCount');
const activeSitesCount = document.getElementById('activeSitesCount');

// Initialize
document.addEventListener('DOMContentLoaded', init);

async function init() {
    console.log("Initializing sites manager...");
    await loadSites();
    setupEventListeners();
}

async function loadSites() {
    try {
        const result = await chrome.storage.local.get(['blockedSites']);
        const sites = result.blockedSites || [];
        
        displaySites(sites);
        updateSitesCount(sites.length);
        
    } catch (error) {
        console.error("Error loading sites:", error);
    }
}

function displaySites(sites) {
    sitesList.innerHTML = '';
    
    if (sites.length === 0) {
        sitesList.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">🌐</div>
                <p>কোন ব্লক করা সাইট নেই</p>
                <small>উপরে সাইট যোগ করে শুরু করুন</small>
            </div>
        `;
        return;
    }
    
    sites.forEach((site, index) => {
        const siteElement = createSiteElement(site, index);
        sitesList.appendChild(siteElement);
    });
}

function createSiteElement(site, index) {
    const div = document.createElement('div');
    div.className = 'site-item fade-in';
    div.innerHTML = `
        <div class="site-info">
            <span class="site-icon">${site.startsWith('*.') ? '🔗' : '🌐'}</span>
            <span class="site-url">${site}</span>
        </div>
        <div class="site-actions">
            <button class="btn-action btn-test" onclick="testSite('${site}')" title="এই সাইটটি টেস্ট করুন">
                🔍 টেস্ট
            </button>
            <button class="btn-action btn-edit" onclick="editSite(${index})" title="সাইট এডিট করুন">
                ✏️ এডিট
            </button>
            <button class="btn-action btn-delete" onclick="deleteSite(${index})" title="সাইট ডিলিট করুন">
                🗑️ ডিলিট
            </button>
        </div>
    `;
    return div;
}

function setupEventListeners() {
    addSiteBtn.addEventListener('click', addSite);
    addSiteInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            addSite();
        }
    });
    
    importSitesBtn.addEventListener('click', importSites);
    exportSitesBtn.addEventListener('click', exportSites);
    clearAllBtn.addEventListener('click', clearAllSites);
}

async function addSite() {
    const siteUrl = addSiteInput.value.trim();
    
    if (!siteUrl) {
        showMessage('দয়া করে একটি সাইট URL লিখুন!', 'error');
        return;
    }
    
    // Validate URL format
    const validatedUrl = validateSiteUrl(siteUrl);
    if (!validatedUrl) {
        showMessage('দয়া করে একটি বৈধ সাইট URL লিখুন! (উদাহরণ: facebook.com বা *.facebook.com)', 'error');
        return;
    }
    
    try {
        const result = await chrome.storage.local.get(['blockedSites']);
        const sites = result.blockedSites || [];
        
        // Check if site already exists
        if (sites.includes(validatedUrl)) {
            showMessage('এই সাইটটি ইতিমধ্যে লিস্টে আছে!', 'error');
            return;
        }
        
        // Add new site
        sites.push(validatedUrl);
        await chrome.storage.local.set({ blockedSites: sites });
        
        // Update UI
        displaySites(sites);
        updateSitesCount(sites.length);
        addSiteInput.value = '';
        
        showMessage('সাইট সফলভাবে যোগ করা হয়েছে!', 'success');
        
    } catch (error) {
        console.error("Error adding site:", error);
        showMessage('সাইট যোগ করতে সমস্যা হয়েছে!', 'error');
    }
}

function validateSiteUrl(url) {
    // Remove protocol and paths, keep only domain
    let domain = url.toLowerCase().replace(/https?:\/\//, '').replace(/www\./, '');
    domain = domain.split('/')[0].split('?')[0];
    
    // Basic domain validation
    if (!domain || domain.length < 3) return null;
    
    // Allow wildcard subdomains
    if (domain.startsWith('*.')) {
        const mainDomain = domain.substring(2);
        if (mainDomain.includes('.') && mainDomain.length > 3) {
            return domain;
        }
    }
    
    // Regular domain validation
    const domainRegex = /^([a-z0-9]+(-[a-z0-9]+)*\.)+[a-z]{2,}$/;
    if (domainRegex.test(domain)) {
        return domain;
    }
    
    return null;
}

async function deleteSite(index) {
    const confirmed = confirm('আপনি কি নিশ্চিত যে আপনি এই সাইটটি ডিলিট করতে চান?');
    
    if (confirmed) {
        try {
            const result = await chrome.storage.local.get(['blockedSites']);
            const sites = result.blockedSites || [];
            
            const deletedSite = sites[index];
            sites.splice(index, 1);
            await chrome.storage.local.set({ blockedSites: sites });
            
            displaySites(sites);
            updateSitesCount(sites.length);
            
            showMessage(`"${deletedSite}" সফলভাবে ডিলিট করা হয়েছে!`, 'success');
            
        } catch (error) {
            console.error("Error deleting site:", error);
            showMessage('সাইট ডিলিট করতে সমস্যা হয়েছে!', 'error');
        }
    }
}

async function editSite(index) {
    try {
        const result = await chrome.storage.local.get(['blockedSites']);
        const sites = result.blockedSites || [];
        const currentUrl = sites[index];
        
        const newUrl = prompt('সাইট URL এডিট করুন:', currentUrl);
        
        if (newUrl && newUrl.trim() !== currentUrl) {
            const validatedUrl = validateSiteUrl(newUrl.trim());
            if (!validatedUrl) {
                showMessage('দয়া করে একটি বৈধ সাইট URL লিখুন!', 'error');
                return;
            }
            
            // Check for duplicates
            if (sites.includes(validatedUrl) && validatedUrl !== currentUrl) {
                showMessage('এই সাইটটি ইতিমধ্যে লিস্টে আছে!', 'error');
                return;
            }
            
            sites[index] = validatedUrl;
            await chrome.storage.local.set({ blockedSites: sites });
            
            displaySites(sites);
            showMessage('সাইট সফলভাবে এডিট করা হয়েছে!', 'success');
        }
        
    } catch (error) {
        console.error("Error editing site:", error);
        showMessage('সাইট এডিট করতে সমস্যা হয়েছে!', 'error');
    }
}

function testSite(siteUrl) {
    const testUrl = siteUrl.startsWith('*.') ? `https://www${siteUrl.substring(1)}` : `https://${siteUrl}`;
    window.open(testUrl, '_blank');
}

async function importSites() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,.txt';
    
    input.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        try {
            const text = await file.text();
            let sites = [];
            
            // Try to parse as JSON
            try {
                const data = JSON.parse(text);
                sites = Array.isArray(data) ? data : data.sites || data.blockedSites || [];
            } catch {
                // If not JSON, parse as text (one site per line)
                sites = text.split('\n')
                    .map(line => line.trim())
                    .filter(line => line && !line.startsWith('#'))
                    .map(validateSiteUrl)
                    .filter(site => site !== null);
            }
            
            if (sites.length === 0) {
                showMessage('ফাইলে কোন বৈধ সাইট পাওয়া যায়নি!', 'error');
                return;
            }
            
            const result = await chrome.storage.local.get(['blockedSites']);
            const existingSites = result.blockedSites || [];
            
            // Merge and remove duplicates
            const allSites = [...new Set([...existingSites, ...sites])];
            await chrome.storage.local.set({ blockedSites: allSites });
            
            displaySites(allSites);
            updateSitesCount(allSites.length);
            
            showMessage(`${sites.length}টি সাইট সফলভাবে ইম্পোর্ট করা হয়েছে!`, 'success');
            
        } catch (error) {
            console.error("Error importing sites:", error);
            showMessage('সাইট ইম্পোর্ট করতে সমস্যা হয়েছে!', 'error');
        }
    };
    
    input.click();
}

async function exportSites() {
    try {
        const result = await chrome.storage.local.get(['blockedSites']);
        const sites = result.blockedSites || [];
        
        if (sites.length === 0) {
            showMessage('এক্সপোর্ট করার জন্য কোন সাইট নেই!', 'error');
            return;
        }
        
        const data = {
            blockedSites: sites,
            exportDate: new Date().toISOString(),
            exportSource: 'Focus Guard Premium'
        };
        
        const dataStr = JSON.stringify(data, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        
        const url = URL.createObjectURL(dataBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `focus-guard-sites-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        
        URL.revokeObjectURL(url);
        showMessage(`${sites.length}টি সাইট সফলভাবে এক্সপোর্ট করা হয়েছে!`, 'success');
        
    } catch (error) {
        console.error("Error exporting sites:", error);
        showMessage('সাইট এক্সপোর্ট করতে সমস্যা হয়েছে!', 'error');
    }
}

async function clearAllSites() {
    const confirmed = confirm('⚠️ সতর্কতা! আপনি কি নিশ্চিত যে আপনি সব ব্লক করা সাইট ডিলিট করতে চান?\n\nএটি আপনার সব ব্লক করা সাইটের লিস্ট মুছে ফেলবে!');
    
    if (confirmed) {
        try {
            await chrome.storage.local.set({ blockedSites: [] });
            
            displaySites([]);
            updateSitesCount(0);
            
            showMessage('সমস্ত সাইট সফলভাবে ক্লিয়ার করা হয়েছে!', 'success');
            
        } catch (error) {
            console.error("Error clearing sites:", error);
            showMessage('সাইট ক্লিয়ার করতে সমস্যা হয়েছে!', 'error');
        }
    }
}

function updateSitesCount(count) {
    totalSitesCount.textContent = count;
    activeSitesCount.textContent = count;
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
window.testSite = testSite;
window.editSite = editSite;
window.deleteSite = deleteSite;

console.log("🔧 Focus Guard Sites Manager Ready");