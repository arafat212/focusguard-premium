// Focus Guard Premium - Popup Script
console.log("🔧 Focus Guard Popup Loaded");

// DOM Elements
const statusElement = document.getElementById('status');
const statusText = statusElement.querySelector('.status-text');
const statusDot = statusElement.querySelector('.status-dot');
const timerElement = document.getElementById('timer');
const startBtn = document.getElementById('startBtn');
const emergencyBtn = document.getElementById('emergencyBtn');
const hoursInput = document.getElementById('hours');
const minutesInput = document.getElementById('minutes');
const secondsInput = document.getElementById('seconds');
const blockedCountElement = document.getElementById('blockedCount');
const sessionsCountElement = document.getElementById('sessionsCount');
const timeSavedElement = document.getElementById('timeSaved');

// State
let focusMode = false;
let remainingTime = 0;
let timerInterval = null;
let emergencyUsed = false;

// Initialize
document.addEventListener('DOMContentLoaded', init);

async function init() {
    console.log("Initializing popup...");
    await loadState();
    updateUI();
    setupEventListeners();
    updateTimerDisplay();
}

async function loadState() {
    try {
        const result = await chrome.storage.local.get([
            'focusMode',
            'remainingTime',
            'endTime',
            'emergencyUsed',
            'blockedSites',
            'sessionsCompleted',
            'totalTimeSaved'
        ]);

        console.log("Loaded state:", result);

        focusMode = result.focusMode || false;
        emergencyUsed = result.emergencyUsed || false;

        // Check if session should be resumed
        if (focusMode && result.endTime) {
            const endTime = new Date(result.endTime);
            const now = new Date();
            
            if (now < endTime) {
                remainingTime = Math.floor((endTime - now) / 1000);
                if (remainingTime > 0) {
                    startTimer();
                } else {
                    // Session expired
                    await stopFocusMode();
                }
            } else {
                // Session expired
                await stopFocusMode();
            }
        } else {
            remainingTime = result.remainingTime || 0;
        }

        // Update stats
        updateStats(result);

    } catch (error) {
        console.error("Error loading state:", error);
    }
}

function updateStats(result) {
    blockedCountElement.textContent = (result.blockedSites || []).length;
    sessionsCountElement.textContent = result.sessionsCompleted || 0;
    
    const totalHours = Math.floor((result.totalTimeSaved || 0) / 3600);
    timeSavedElement.textContent = `${totalHours}h`;
}

function setupEventListeners() {
    startBtn.addEventListener('click', toggleFocusMode);
    emergencyBtn.addEventListener('click', useEmergency);
    
    // Input validation
    [hoursInput, minutesInput, secondsInput].forEach(input => {
        input.addEventListener('change', validateInput);
        input.addEventListener('input', validateInput);
    });

    // Enter key support for inputs
    [hoursInput, minutesInput, secondsInput].forEach(input => {
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                startFocusMode();
            }
        });
    });
}

function validateInput(e) {
    const input = e.target;
    let value = parseInt(input.value) || 0;
    const max = parseInt(input.max) || 59;
    
    if (value < 0) value = 0;
    if (value > max) value = max;
    
    input.value = value;
}

async function toggleFocusMode() {
    if (focusMode) {
        await stopFocusMode();
    } else {
        await startFocusMode();
    }
    updateUI();
}

async function startFocusMode() {
    const hours = parseInt(hoursInput.value) || 0;
    const minutes = parseInt(minutesInput.value) || 0;
    const seconds = parseInt(secondsInput.value) || 0;

    const totalSeconds = hours * 3600 + minutes * 60 + seconds;

    if (totalSeconds <= 0) {
        showAlert('দয়া করে বৈধ সময় সেট করুন!', 'error');
        return;
    }

    if (totalSeconds < 60) {
        showAlert('ন্যূনতম ১ মিনিট সময় সেট করুন!', 'error');
        return;
    }

    try {
        focusMode = true;
        remainingTime = totalSeconds;
        emergencyUsed = false;

        const endTime = new Date();
        endTime.setSeconds(endTime.getSeconds() + totalSeconds);

        await chrome.runtime.sendMessage({ 
            action: 'startFocusMode',
            duration: totalSeconds 
        });

        startTimer();
        showAlert('ফোকাস মোড শুরু হয়েছে!', 'success');
        updateUI();
        
    } catch (error) {
        console.error("Error starting focus mode:", error);
        showAlert('ফোকাস মোড শুরু করতে সমস্যা হয়েছে!', 'error');
        focusMode = false;
        updateUI();
    }
}

async function stopFocusMode() {
    try {
        focusMode = false;
        
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
        }

        await chrome.runtime.sendMessage({ action: 'stopFocusMode' });

        // Update stats
        const result = await chrome.storage.local.get(['sessionsCompleted', 'totalTimeSaved']);
        const sessionsCompleted = (result.sessionsCompleted || 0) + 1;
        
        const hours = parseInt(hoursInput.value) || 0;
        const minutes = parseInt(minutesInput.value) || 0;
        const totalTimeSaved = (result.totalTimeSaved || 0) + (hours * 3600 + minutes * 60);

        await chrome.storage.local.set({
            sessionsCompleted: sessionsCompleted,
            totalTimeSaved: totalTimeSaved
        });

        showAlert('ফোকাস মোড শেষ!', 'success');
        updateUI();
        updateStats({ sessionsCompleted, totalTimeSaved });
        
    } catch (error) {
        console.error("Error stopping focus mode:", error);
        showAlert('ফোকাস মোড বন্ধ করতে সমস্যা হয়েছে!', 'error');
    }
}

function startTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
    }

    timerInterval = setInterval(() => {
        remainingTime--;
        
        if (remainingTime <= 0) {
            stopFocusMode();
            return;
        }

        updateTimerDisplay();
        
        // Save state every 30 seconds
        if (remainingTime % 30 === 0) {
            chrome.storage.local.set({ remainingTime: remainingTime });
        }
    }, 1000);

    updateTimerDisplay();
}

function updateTimerDisplay() {
    if (timerElement) {
        timerElement.textContent = formatTime(remainingTime);
    }
}

function formatTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

async function useEmergency() {
    if (emergencyUsed) {
        showAlert('আপনি ইতিমধ্যে আজকের জরুরী বাটন ব্যবহার করেছেন!', 'error');
        return;
    }

    const confirmed = confirm('আপনি কি নিশ্চিত যে আপনি ফোকাস মোড বন্ধ করতে চান?\n\nদ্রষ্টব্য: এটি দিনে একবার ব্যবহার করা যাবে!');

    if (confirmed) {
        try {
            const response = await chrome.runtime.sendMessage({ action: 'useEmergency' });
            
            if (response && response.success) {
                emergencyUsed = true;
                focusMode = false;
                remainingTime = 0;
                
                if (timerInterval) {
                    clearInterval(timerInterval);
                    timerInterval = null;
                }
                
                updateUI();
                showAlert('জরুরী বাটন ব্যবহৃত হয়েছে', 'success');
            } else {
                showAlert(response?.message || 'জরুরী বাটন ব্যবহার করা সম্ভব নয়!', 'error');
            }
        } catch (error) {
            console.error("Emergency use error:", error);
            showAlert('জরুরী বাটন ব্যবহার করতে সমস্যা হয়েছে!', 'error');
        }
    }
}

function updateUI() {
    // Update status
    if (focusMode) {
        statusElement.classList.add('active');
        statusText.textContent = 'সক্রিয়';
        startBtn.textContent = 'ফোকাস বন্ধ করুন';
        startBtn.style.background = '#e74c3c';
        emergencyBtn.disabled = false;
        
        // Disable inputs during focus mode
        hoursInput.disabled = true;
        minutesInput.disabled = true;
        secondsInput.disabled = true;
    } else {
        statusElement.classList.remove('active');
        statusText.textContent = 'বন্ধ';
        startBtn.textContent = 'ফোকাস শুরু করুন';
        startBtn.style.background = '#2ecc71';
        emergencyBtn.disabled = true;
        
        // Enable inputs
        hoursInput.disabled = false;
        minutesInput.disabled = false;
        secondsInput.disabled = false;
    }

    // Update emergency button
    emergencyBtn.disabled = emergencyUsed || !focusMode;
    emergencyBtn.title = emergencyUsed ? 'ইতিমধ্যে ব্যবহৃত হয়েছে' : 'জরুরী বন্ধ';

    // Update timer
    updateTimerDisplay();
    
    // Load latest stats
    loadStats();
}

async function loadStats() {
    try {
        const result = await chrome.storage.local.get(['blockedSites', 'sessionsCompleted', 'totalTimeSaved']);
        updateStats(result);
    } catch (error) {
        console.error("Error loading stats:", error);
    }
}

function showAlert(message, type = 'info') {
    // Simple alert for now - you can enhance this with better UI later
    if (type === 'error') {
        alert('❌ ' + message);
    } else if (type === 'success') {
        alert('✅ ' + message);
    } else {
        alert('ℹ️ ' + message);
    }
}

// Handle visibility change - update state when popup is reopened
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
        loadState();
    }
});

// Load stats when popup opens
loadStats();
console.log("🔧 Focus Guard Popup Ready");