/**
 * ================================================
 * QUANTUM BIOMETRIC SENSOR - KEYSTROKE DYNAMICS
 * Module 1: High-Precision Feature Extraction
 * ================================================
 * 
 * Target Password: .tie5Roanl (10 characters) + Enter key
 * Feature Vector: 31 features total
 *   - 11 Hold Times (H): Time between keydown and keyup for each key (10 chars + Enter)
 *   - 10 UD Latencies (UD): Time between keyup of key N and keydown of key N+1
 *   - 10 DD Latencies (DD): Time between keydown of key N and keydown of key N+1
 * 
 * Precision: performance.now() for sub-millisecond accuracy
 */

class KeystrokeSensor {
    constructor() {
        // Target password configuration
        this.TARGET_PASSWORD = '.tie5Roanl';
        this.CHAR_LENGTH = 10;          // 10 password characters
        this.TOTAL_KEYSTROKES = 11;     // 10 chars + Enter key

        // Timing data storage (using performance.now() for sub-ms precision)
        this.keydownTimes = [];  // Timestamps of keydown events
        this.keyupTimes = [];    // Timestamps of keyup events

        // Feature vectors
        this.holdTimes = [];     // H: keyup[i] - keydown[i] (11 total: 10 chars + Enter)
        this.udLatencies = [];   // UD: keydown[i+1] - keyup[i] (10 total)
        this.ddLatencies = [];   // DD: keydown[i+1] - keydown[i] (10 total)

        // State
        this.currentChar = 0;
        this.isCapturing = false;
        this.captureComplete = false;
        this.enterKeydownTime = null;
        this.awaitingEnterRelease = false;
        this.enrollmentCount = 0;
        this.currentMode = 'enrollment'; // 'enrollment' or 'authentication'

        // API Configuration
        this.API_BASE_URL = 'http://localhost:5000';
        this.ENROLL_ENDPOINT = '/api/enroll';
        this.sessionId = this.generateSessionId();

        // DOM Elements
        this.input = document.getElementById('passwordInput');
        this.flashOverlay = document.getElementById('flashOverlay');
        this.progressBar = document.getElementById('progressBar');
        this.charCount = document.getElementById('charCount');
        this.rhythmBar = document.getElementById('rhythmBar');
        this.statusIndicator = document.getElementById('statusIndicator');
        this.statusText = document.getElementById('statusText');
        this.holdCount = document.getElementById('holdCount');
        this.udCount = document.getElementById('udCount');
        this.ddCount = document.getElementById('ddCount');
        this.outputPanel = document.getElementById('outputPanel');
        this.featureOutput = document.getElementById('featureOutput');
        this.resetBtn = document.getElementById('resetBtn');
        this.copyBtn = document.getElementById('copyBtn');
        this.retryBtn = document.getElementById('retryBtn');

        // Mode Selection Elements
        this.modeEnrollBtn = document.getElementById('modeEnroll');
        this.modeAuthBtn = document.getElementById('modeAuth');
        this.modeHighlight = document.getElementById('modeHighlight');

        this.warningElement = null;

        // Initialize
        this.init();
    }

    init() {
        // Bind event listeners
        this.input.addEventListener('keydown', (e) => this.handleKeyDown(e));
        this.input.addEventListener('keyup', (e) => this.handleKeyUp(e));
        this.input.addEventListener('paste', (e) => e.preventDefault()); // Disable paste
        this.input.addEventListener('drop', (e) => e.preventDefault());  // Disable drop

        this.resetBtn.addEventListener('click', () => this.reset());
        this.copyBtn?.addEventListener('click', () => this.copyToClipboard());
        this.retryBtn?.addEventListener('click', () => this.reset());

        // Mode Switching Listeners
        this.modeEnrollBtn?.addEventListener('click', () => this.setMode('enrollment'));
        this.modeAuthBtn?.addEventListener('click', () => this.setMode('authentication'));

        // Focus input on load
        this.input.focus();

        console.log('%c[Quantum Biometric Sensor]', 'color: #0ea5e9; font-weight: bold;', 'Initialized');
        console.log('%cTarget Password:', 'color: #8b5cf6;', this.TARGET_PASSWORD, '(10 chars) + Enter');
        console.log('%cMode:', 'color: #f59e0b;', this.currentMode);
    }

    setMode(mode) {
        if (this.currentMode === mode) return;

        this.currentMode = mode;
        this.reset(); // Reset any current capture

        // Update UI
        if (mode === 'enrollment') {
            this.modeHighlight.style.transform = 'translateX(0)';
            this.modeEnrollBtn.classList.remove('text-slate-400');
            this.modeEnrollBtn.classList.add('text-white');
            this.modeAuthBtn.classList.remove('text-white');
            this.modeAuthBtn.classList.add('text-slate-400');

            // Visual feedback
            this.input.placeholder = "Type to Enroll...";
            document.documentElement.style.setProperty('--primary-color', '#0ea5e9'); // Blue for enroll
        } else {
            this.modeHighlight.style.transform = 'translateX(100%)';
            this.modeAuthBtn.classList.remove('text-slate-400');
            this.modeAuthBtn.classList.add('text-white');
            this.modeEnrollBtn.classList.remove('text-white');
            this.modeEnrollBtn.classList.add('text-slate-400');

            // Visual feedback
            this.input.placeholder = "Type to Authenticate...";
            document.documentElement.style.setProperty('--primary-color', '#a855f7'); // Purple for auth
        }

        console.log(`%c[Mode Switched]`, 'color: #f59e0b;', `Now in ${mode.toUpperCase()} mode`);
    }

    handleKeyDown(e) {
        // Handle Backspace gracefully - remove last character instead of full reset
        if (e.key === 'Backspace') {
            e.preventDefault();

            // Only process if we have characters to remove
            if (this.input.value.length > 0 && !this.captureComplete) {
                // Remove the last character from input
                this.input.value = this.input.value.slice(0, -1);

                // Remove the last recorded timestamps and features
                if (this.keydownTimes.length > 0) {
                    this.keydownTimes.pop();
                }
                if (this.keyupTimes.length > 0) {
                    this.keyupTimes.pop();
                }
                if (this.holdTimes.length > 0) {
                    this.holdTimes.pop();
                }
                if (this.ddLatencies.length > 0) {
                    this.ddLatencies.pop();
                }
                if (this.udLatencies.length > 0) {
                    this.udLatencies.pop();
                }

                // Update UI - remove last rhythm bar
                const bars = this.rhythmBar.querySelectorAll('.rhythm-bar');
                if (bars.length > 0) {
                    bars[bars.length - 1].remove();
                }
                // Show placeholder if no bars left
                if (this.rhythmBar.querySelectorAll('.rhythm-bar').length === 0) {
                    this.rhythmBar.innerHTML = `
                        <div class="rhythm-placeholder text-slate-600 text-xs w-full text-center self-center">
                            Keystroke rhythm will appear here...
                        </div>
                    `;
                }

                // Update progress and counters
                this.updateProgress();
                this.updateCounters();
                this.currentChar = Math.max(0, this.currentChar - 1);

                this.hideWarning();
                console.log('%c[Backspace]', 'color: #f59e0b;', `Removed last character. Now: ${this.input.value.length}/10`);
            }
            return;
        }

        // Delete key triggers full reset (for complete do-over)
        if (e.key === 'Delete') {
            e.preventDefault();
            this.triggerReset();
            return;
        }

        // If capture is complete, ignore all keys
        if (this.captureComplete) {
            e.preventDefault();
            return;
        }

        // Handle Enter key explicitly
        if (e.key === 'Enter') {
            e.preventDefault(); // Prevent form submission/page refresh

            // Validate: Must have exactly 10 characters before Enter
            if (this.input.value.length < this.CHAR_LENGTH) {
                this.showWarning('Password too short. Please enter the full 10-character password before pressing Enter.');
                console.log('%c[WARNING]', 'color: #f59e0b; font-weight: bold;',
                    `Only ${this.input.value.length}/10 characters entered. Complete the password before pressing Enter.`);
                return;
            }

            // Record Enter keydown timestamp
            const timestamp = performance.now();
            this.enterKeydownTime = timestamp;
            this.keydownTimes.push(timestamp);

            // Calculate DD latency for Enter (keydown[10] - keydown[9])
            if (this.keydownTimes.length > 1) {
                const ddLatency = timestamp - this.keydownTimes[this.keydownTimes.length - 2];
                this.ddLatencies.push(ddLatency);
            }

            this.awaitingEnterRelease = true;
            this.updateStatus('capturing', 'Release Enter to complete...');
            this.hideWarning();

            console.log('%c[Enter Pressed]', 'color: #0ea5e9;', 'Awaiting Enter key release to capture H₁₁...');
            return;
        }

        // Ignore non-character keys (but allow Enter which is handled above)
        if (e.key.length !== 1 || e.ctrlKey || e.altKey || e.metaKey) {
            e.preventDefault();
            return;
        }

        // Prevent typing more than 10 characters
        if (this.input.value.length >= this.CHAR_LENGTH) {
            e.preventDefault();
            this.showWarning('10 characters entered. Press Enter to submit.');
            return;
        }

        // Record keydown timestamp with high precision
        const timestamp = performance.now();
        this.keydownTimes.push(timestamp);

        // Calculate DD latency (keydown to keydown)
        if (this.keydownTimes.length > 1) {
            const ddLatency = timestamp - this.keydownTimes[this.keydownTimes.length - 2];
            this.ddLatencies.push(ddLatency);
            this.updateCounters();
        }

        // Update status
        if (!this.isCapturing) {
            this.isCapturing = true;
            this.updateStatus('capturing', 'Capturing keystrokes...');
        }

        this.hideWarning();
        this.currentChar++;
    }

    handleKeyUp(e) {
        // Handle Enter key release explicitly
        if (e.key === 'Enter') {
            e.preventDefault();

            // Only process if we were awaiting Enter release
            if (!this.awaitingEnterRelease || this.captureComplete) {
                return;
            }

            // Record Enter keyup timestamp
            const timestamp = performance.now();
            this.keyupTimes.push(timestamp);

            // Calculate Hold time for Enter key (H₁₁)
            const enterHoldTime = timestamp - this.enterKeydownTime;
            this.holdTimes.push(enterHoldTime);

            // Calculate final UD latency (keyup[9] to keydown[10] for Enter)
            // This was already handled in keydown, just verify we have 10

            // Add rhythm bar for Enter
            this.addRhythmBar(enterHoldTime, 'hold', 'Enter');

            console.log('%c[Enter Released]', 'color: #22c55e;', `H₁₁ (Enter Hold) = ${enterHoldTime.toFixed(4)}ms`);

            // Complete the capture
            this.completeCapture();
            return;
        }

        // Ignore special keys
        if (e.key === 'Backspace' || e.key === 'Delete') {
            return;
        }

        // Ignore non-character keys
        if (e.key.length !== 1) {
            return;
        }

        // If capture is complete, ignore
        if (this.captureComplete) {
            return;
        }

        // Record keyup timestamp
        const timestamp = performance.now();
        this.keyupTimes.push(timestamp);

        // Calculate Hold time (keydown to keyup for same key)
        const holdTime = timestamp - this.keydownTimes[this.keyupTimes.length - 1];
        this.holdTimes.push(holdTime);

        // Calculate UD latency (keyup[i-1] to keydown[i])
        // UD latency is calculated for transitions between keys
        if (this.keyupTimes.length > 1 && this.keydownTimes.length >= this.keyupTimes.length) {
            const udLatency = this.keydownTimes[this.keyupTimes.length - 1] - this.keyupTimes[this.keyupTimes.length - 2];
            this.udLatencies.push(udLatency);
        }

        // Add rhythm bar
        this.addRhythmBar(holdTime, 'hold');

        // Update UI
        this.updateProgress();
        this.updateCounters();
    }

    showWarning(message) {
        // Remove existing warning if any
        this.hideWarning();

        // Create warning element
        this.warningElement = document.createElement('div');
        this.warningElement.className = 'mt-2 px-4 py-2 bg-amber-500/20 border border-amber-500/40 rounded-lg text-amber-400 text-sm text-center animate-pulse';
        this.warningElement.innerHTML = `
            <svg class="inline w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
            </svg>
            ${message}
        `;

        // Insert after the input container
        this.input.parentElement.parentElement.appendChild(this.warningElement);
    }

    hideWarning() {
        if (this.warningElement) {
            this.warningElement.remove();
            this.warningElement = null;
        }
    }

    addRhythmBar(duration, type, label = null) {
        // Remove placeholder if exists
        const placeholder = this.rhythmBar.querySelector('.rhythm-placeholder');
        if (placeholder) {
            placeholder.remove();
        }

        // Create rhythm bar element
        const bar = document.createElement('div');
        bar.className = `rhythm-bar ${type}`;

        // Normalize height (assume max duration ~300ms)
        const normalizedHeight = Math.min(Math.max(duration / 300 * 100, 10), 100);
        bar.style.height = `${normalizedHeight}%`;

        const timeLabel = label ? `${label}: ${duration.toFixed(1)}ms` : `${duration.toFixed(1)}ms`;
        bar.setAttribute('data-time', timeLabel);

        // Animate in
        bar.style.opacity = '0';
        bar.style.transform = 'scaleY(0)';
        this.rhythmBar.appendChild(bar);

        requestAnimationFrame(() => {
            bar.style.transition = 'all 0.3s ease-out';
            bar.style.opacity = '1';
            bar.style.transform = 'scaleY(1)';
        });
    }

    updateProgress() {
        // Progress based on characters typed (10 chars = ~91%, Enter completes to 100%)
        const charProgress = this.holdTimes.length;
        const progress = (charProgress / this.TOTAL_KEYSTROKES) * 100;
        this.progressBar.style.width = `${progress}%`;

        if (charProgress < this.CHAR_LENGTH) {
            this.charCount.textContent = `${charProgress} / ${this.CHAR_LENGTH} characters`;
        } else if (charProgress === this.CHAR_LENGTH) {
            this.charCount.textContent = `${this.CHAR_LENGTH} / ${this.CHAR_LENGTH} — Press Enter`;
        } else {
            this.charCount.textContent = `Complete! (${this.TOTAL_KEYSTROKES} keystrokes)`;
        }
    }

    updateCounters() {
        this.holdCount.textContent = this.holdTimes.length;
        this.udCount.textContent = this.udLatencies.length;
        this.ddCount.textContent = this.ddLatencies.length;
    }

    updateStatus(status, text) {
        this.statusIndicator.className = `status-dot status-${status}`;
        this.statusText.textContent = text;
    }

    completeCapture() {
        this.captureComplete = true;
        this.awaitingEnterRelease = false;
        this.updateStatus('complete', 'Capture complete!');
        this.input.disabled = true;
        this.hideWarning();

        // Recalculate UD latencies to ensure exactly 10
        // UD latency: keydown[i+1] - keyup[i] for i = 0 to 9
        this.udLatencies = [];
        for (let i = 0; i < 10; i++) {
            if (this.keydownTimes[i + 1] !== undefined && this.keyupTimes[i] !== undefined) {
                const udLatency = this.keydownTimes[i + 1] - this.keyupTimes[i];
                this.udLatencies.push(udLatency);
            }
        }

        // Update counter display
        this.updateCounters();
        this.updateProgress();

        // Generate feature vector
        const features = this.generateFeatureVector();

        // Validate 31 features
        const totalFeatures = features.flatVector.length;
        if (totalFeatures !== 31) {
            console.warn('%c[WARNING]', 'color: #f59e0b;', `Expected 31 features, got ${totalFeatures}`);
        }

        // Display output
        this.displayOutput(features);

        // Log to console
        console.log('%c[Capture Complete]', 'color: #22c55e; font-weight: bold;');
        console.log('%cFeature Vector (31 features):', 'color: #0ea5e9;');
        console.log('Hold Times (11):', features.features.holdTimes.values);
        console.log('UD Latencies (10):', features.features.udLatencies.values);
        console.log('DD Latencies (10):', features.features.ddLatencies.values);
        console.log('%cFlat Vector:', 'color: #8b5cf6;', features.flatVector);
        console.log('%cTotal Features:', 'color: #10b981; font-weight: bold;', features.flatVector.length);

        // Automatically enroll OR authenticate based on mode
        if (this.currentMode === 'enrollment') {
            this.enrollFeatures(features);
            // Hide auth button in enrollment mode
            if (this.authenticateBtn) {
                this.authenticateBtn.parentElement.classList.add('hidden');
            }
        } else {
            // Authentication Mode
            console.log('%c[Authentication Mode]', 'color: #a855f7;', 'Skipping enrollment, preparing for auth...');

            // Show auth button
            if (this.authenticateBtn) {
                this.authenticateBtn.parentElement.classList.remove('hidden');
            }

            // Automatically trigger authentication for seamless experience
            this.authenticateUser();
        }
    }

    /**
     * Generate a unique session ID for tracking enrollment sessions.
     */
    generateSessionId() {
        return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * Send the feature vector to the backend for enrollment.
     * @param {Object} features - The generated feature vector object
     */
    async enrollFeatures(features) {
    this.updateStatus('enrolling', 'Enrolling to server...');

    const payload = {
        features: features.flatVector,          // ✅ features is already an array
        sessionId: this.sessionId,   // ✅ actual variable
        sampleIndex: "1"              // ✅ number, not string
    };

    console.log('[Enrolling] Sending features:', payload);

    try {
        const response = await fetch(
            `${this.API_BASE_URL}${this.ENROLL_ENDPOINT}`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)   // ✅ CRITICAL
            }
        );

        const result = await response.json();   // ✅ parse JSON

        if (result.status === 'success') {
            this.enrollmentCount = result.count;
            this.updateStatus('complete', `Enrolled! (Sample #${result.count})`);
            this.showEnrollmentSuccess(result);
            console.log('[Enrollment Success]', result);
        } else {
            this.updateStatus('error', 'Enrollment failed');
            this.showEnrollmentError(result.message || 'Unknown error');
            console.error('[Enrollment Failed]', result);
        }

    } catch (error) {
        console.error('[Network Error]', error);
        this.updateStatus('error', 'Server unreachable');
        this.showEnrollmentError(
            `Cannot connect to server at ${this.API_BASE_URL}`
        );
    }
}


    /**
     * Show enrollment success feedback in the UI.
     */
    showEnrollmentSuccess(result) {
        // Create or update enrollment badge
        let badge = document.getElementById('enrollmentBadge');
        if (!badge) {
            badge = document.createElement('div');
            badge.id = 'enrollmentBadge';
            badge.className = 'mt-4 p-4 bg-emerald-500/20 border border-emerald-500/40 rounded-xl';
            this.outputPanel.querySelector('.glass-card').appendChild(badge);
        }

        badge.innerHTML = `
            <div class="flex items-center justify-between">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-full bg-emerald-500/30 flex items-center justify-center">
                        <svg class="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                        </svg>
                    </div>
                    <div>
                        <div class="text-emerald-400 font-semibold">Enrolled Successfully!</div>
                        <div class="text-slate-400 text-sm">Sample saved to database</div>
                    </div>
                </div>
                <div class="text-right">
                    <div class="text-3xl font-bold text-emerald-400">${result.count}</div>
                    <div class="text-xs text-slate-500">Total Samples</div>
                </div>
            </div>
        `;
    }

    /**
     * Show enrollment error feedback in the UI.
     */
    showEnrollmentError(message) {
        let badge = document.getElementById('enrollmentBadge');
        if (!badge) {
            badge = document.createElement('div');
            badge.id = 'enrollmentBadge';
            badge.className = 'mt-4 p-4 bg-red-500/20 border border-red-500/40 rounded-xl';
            this.outputPanel.querySelector('.glass-card').appendChild(badge);
        } else {
            badge.className = 'mt-4 p-4 bg-red-500/20 border border-red-500/40 rounded-xl';
        }

        badge.innerHTML = `
            <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-full bg-red-500/30 flex items-center justify-center">
                    <svg class="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                    </svg>
                </div>
                <div>
                    <div class="text-red-400 font-semibold">Enrollment Failed</div>
                    <div class="text-slate-400 text-sm">${message}</div>
                </div>
            </div>
        `;
    }

    generateFeatureVector() {
        const features = {
            metadata: {
                password: this.TARGET_PASSWORD,
                keystrokeSequence: this.TARGET_PASSWORD + ' + [Enter]',
                captureTime: new Date().toISOString(),
                precision: 'performance.now() (sub-millisecond)',
                totalFeatures: 31
            },
            features: {
                holdTimes: {
                    count: this.holdTimes.length,
                    description: 'Time (ms) between keydown and keyup (H₁-H₁₀ for chars, H₁₁ for Enter)',
                    values: this.holdTimes.map(t => parseFloat(t.toFixed(4)))
                },
                udLatencies: {
                    count: this.udLatencies.length,
                    description: 'Time (ms) between keyup of key N and keydown of key N+1',
                    values: this.udLatencies.map(t => parseFloat(t.toFixed(4)))
                },
                ddLatencies: {
                    count: this.ddLatencies.length,
                    description: 'Time (ms) between keydown of key N and keydown of key N+1',
                    values: this.ddLatencies.map(t => parseFloat(t.toFixed(4)))
                }
            },
            flatVector: [
                ...this.holdTimes.map(t => parseFloat(t.toFixed(4))),
                ...this.udLatencies.map(t => parseFloat(t.toFixed(4))),
                ...this.ddLatencies.map(t => parseFloat(t.toFixed(4)))
            ]
        };

        return features;
    }

    displayOutput(features) {
        // Format JSON with syntax highlighting
        const jsonString = JSON.stringify(features, null, 2);
        this.featureOutput.textContent = jsonString;

        // Set auth button visibility based on mode
        if (this.authenticateBtn && this.authenticateBtn.parentElement) {
            if (this.currentMode === 'enrollment') {
                this.authenticateBtn.parentElement.classList.add('hidden');
            } else {
                this.authenticateBtn.parentElement.classList.remove('hidden');
            }
        }

        // Show output panel
        this.outputPanel.classList.remove('hidden');

        // Scroll to output
        setTimeout(() => {
            this.outputPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 100);
    }

    triggerReset() {
        // Flash red overlay
        this.flashOverlay.classList.add('active');

        // Vibrate if supported
        if (navigator.vibrate) {
            navigator.vibrate(100);
        }

        // Log warning
        console.log('%c[RESET]', 'color: #ef4444; font-weight: bold;', 'Backspace/Delete detected - Data wiped');

        // Reset after animation
        setTimeout(() => {
            this.flashOverlay.classList.remove('active');
            this.reset();
        }, 400);
    }

    reset() {
        // Clear all data
        this.keydownTimes = [];
        this.keyupTimes = [];
        this.holdTimes = [];
        this.udLatencies = [];
        this.ddLatencies = [];
        this.currentChar = 0;
        this.isCapturing = false;
        this.captureComplete = false;
        this.enterKeydownTime = null;
        this.awaitingEnterRelease = false;

        // Reset UI
        this.input.value = '';
        this.input.disabled = false;
        this.progressBar.style.width = '0%';
        this.charCount.textContent = `0 / ${this.CHAR_LENGTH} characters`;
        this.holdCount.textContent = '0';
        this.udCount.textContent = '0';
        this.ddCount.textContent = '0';
        this.updateStatus('waiting', 'Awaiting input...');
        this.hideWarning();

        // Clear rhythm bar
        this.rhythmBar.innerHTML = `
            <div class="rhythm-placeholder text-slate-600 text-xs w-full text-center self-center">
                Keystroke rhythm will appear here...
            </div>
        `;

        // Hide output panel
        this.outputPanel.classList.add('hidden');

        // Hide auth result panel (Module 5)
        if (this.authResultPanel) {
            this.authResultPanel.classList.add('hidden');
        }

        // Focus input
        this.input.focus();

        console.log('%c[Sensor Reset]', 'color: #f59e0b;', 'Ready for new capture');
    }

    copyToClipboard() {
        const text = this.featureOutput.textContent;
        navigator.clipboard.writeText(text).then(() => {
            // Visual feedback
            const originalText = this.copyBtn.textContent;
            this.copyBtn.textContent = 'Copied!';
            this.copyBtn.classList.add('bg-emerald-600');
            this.copyBtn.classList.remove('bg-quantum-600');

            setTimeout(() => {
                this.copyBtn.textContent = originalText;
                this.copyBtn.classList.remove('bg-emerald-600');
                this.copyBtn.classList.add('bg-quantum-600');
            }, 2000);

            console.log('%c[Copied]', 'color: #22c55e;', 'Feature vector copied to clipboard');
        }).catch(err => {
            console.error('Failed to copy:', err);
        });
    }

    // ============================================================
    // MODULE 5: AUTHENTICATION FUNCTIONALITY
    // ============================================================

    /**
     * Initialize authentication UI elements
     */
    initAuthUI() {
        // Auth result panel elements
        this.authResultPanel = document.getElementById('authResultPanel');
        this.authResultCard = document.getElementById('authResultCard');
        this.decisionIcon = document.getElementById('decisionIcon');
        this.decisionStatus = document.getElementById('decisionStatus');
        this.decisionSubtext = document.getElementById('decisionSubtext');
        this.hybridScoreDisplay = document.getElementById('hybridScoreDisplay');
        this.hybridScoreBar = document.getElementById('hybridScoreBar');
        this.classicalScore = document.getElementById('classicalScore');
        this.classicalBar = document.getElementById('classicalBar');
        this.classicalWeight = document.getElementById('classicalWeight');
        this.quantumScore = document.getElementById('quantumScore');
        this.quantumBar = document.getElementById('quantumBar');
        this.quantumWeight = document.getElementById('quantumWeight');
        this.weightReason = document.getElementById('weightReason');
        this.securityOverrideAlert = document.getElementById('securityOverrideAlert');

        // Buttons
        this.authenticateBtn = document.getElementById('authenticateBtn');
        this.newAttemptBtn = document.getElementById('newAttemptBtn');

        // Bind authentication button
        if (this.authenticateBtn) {
            this.authenticateBtn.addEventListener('click', () => this.authenticateUser());
        }
        if (this.newAttemptBtn) {
            this.newAttemptBtn.addEventListener('click', () => this.reset());
        }

        // Step-Up Modal Elements
        this.stepUpModal = document.getElementById('stepUpModal');
        this.securityQuestion = document.getElementById('securityQuestion');
        this.securityAnswer = document.getElementById('securityAnswer');
        this.verifySecurityBtn = document.getElementById('verifySecurityBtn');
        this.cancelStepUpBtn = document.getElementById('cancelStepUpBtn');

        // Bind step-up modal events
        if (this.verifySecurityBtn) {
            this.verifySecurityBtn.addEventListener('click', () => this.verifySecurityAnswer());
        }
        if (this.cancelStepUpBtn) {
            this.cancelStepUpBtn.addEventListener('click', () => this.hideStepUpModal());
        }
        if (this.securityAnswer) {
            this.securityAnswer.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.verifySecurityAnswer();
                }
            });
        }
    }

    /**
     * Send features to backend for authentication via Module 5
     */
    async authenticateUser() {
        const features = this.generateFeatureVector();

        this.updateStatus('authenticating', 'Running hybrid authentication...');
        this.authenticateBtn.disabled = true;
        this.authenticateBtn.innerHTML = '⏳ Analyzing...';

        const payload = {
            features: features.flatVector,
            sessionId: this.sessionId
        };

        console.log('%c[Authenticating]', 'color: #8b5cf6; font-weight: bold;', 'Running hybrid ML + Quantum analysis...');

        try {
            const response = await fetch(`${this.API_BASE_URL}/api/authenticate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload)
            });

            const result = await response.json();

            if (response.ok && result.status === 'success') {
                console.log('%c[Authentication Result]', 'color: #22c55e; font-weight: bold;', result);

                // Check if step-up authentication is required
                if (result.stepUp && result.stepUp.required) {
                    console.log('%c[Step-Up Required]', 'color: #f59e0b; font-weight: bold;', 'Showing security question modal...');
                    this.showStepUpModal(result.stepUp.question, result.sessionId);
                    // Still display the result but with step-up indication
                    this.displayAuthResult(result);
                } else {
                    this.displayAuthResult(result);
                }
            } else {
                console.error('%c[Authentication Failed]', 'color: #ef4444;', result);
                this.showAuthError(result.message || 'Authentication failed');
            }
        } catch (error) {
            console.error('%c[Network Error]', 'color: #ef4444;', error);
            this.showAuthError(`Cannot connect to server. Make sure Flask is running on ${this.API_BASE_URL}`);
        }

        this.authenticateBtn.disabled = false;
        this.authenticateBtn.innerHTML = '🔒 Authenticate Now';
    }

    /**
     * Show the Step-Up Security Question Modal
     */
    showStepUpModal(question, sessionId) {
        this.pendingSessionId = sessionId;

        if (this.stepUpModal) {
            this.stepUpModal.classList.remove('hidden');
            if (this.securityQuestion) {
                this.securityQuestion.textContent = question;
            }
            if (this.securityAnswer) {
                this.securityAnswer.value = '';
                this.securityAnswer.focus();
            }
        }
    }

    /**
     * Hide the Step-Up Security Question Modal
     */
    hideStepUpModal() {
        if (this.stepUpModal) {
            this.stepUpModal.classList.add('hidden');
        }
        if (this.securityAnswer) {
            this.securityAnswer.value = '';
        }
    }

    /**
     * Verify the security answer via the backend
     */
    async verifySecurityAnswer() {
        const answer = this.securityAnswer?.value?.trim();

        if (!answer) {
            this.showStepUpError('Please enter an answer');
            return;
        }

        if (this.verifySecurityBtn) {
            this.verifySecurityBtn.disabled = true;
            this.verifySecurityBtn.innerHTML = '⏳ Verifying...';
        }

        try {
            const response = await fetch(`${this.API_BASE_URL}/api/verify-security`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    sessionId: this.pendingSessionId || this.sessionId,
                    answer: answer
                })
            });

            const result = await response.json();

            if (response.ok && result.authenticated) {
                console.log('%c[Step-Up Success]', 'color: #22c55e; font-weight: bold;', result);
                this.hideStepUpModal();

                // Update the auth result display to show success
                this.updateDecisionDisplay(result.decision);
                this.updateStatus('complete', 'Step-Up Verification Passed!');

                // Show success message
                if (this.decisionSubtext) {
                    this.decisionSubtext.textContent = result.message;
                }
            } else {
                console.error('%c[Step-Up Failed]', 'color: #ef4444;', result);
                this.showStepUpError(result.message || 'Verification failed');

                // Close modal and show denied status
                setTimeout(() => {
                    this.hideStepUpModal();
                    this.updateDecisionDisplay({ statusCode: 'denied', status: result.decision?.status || 'Access Denied' });
                }, 1500);
            }
        } catch (error) {
            console.error('%c[Step-Up Error]', 'color: #ef4444;', error);
            this.showStepUpError('Connection error. Please try again.');
        }

        if (this.verifySecurityBtn) {
            this.verifySecurityBtn.disabled = false;
            this.verifySecurityBtn.innerHTML = '🔓 Verify';
        }
    }

    /**
     * Show error in step-up modal
     */
    showStepUpError(message) {
        const errorEl = document.getElementById('stepUpError');
        if (errorEl) {
            errorEl.textContent = message;
            errorEl.classList.remove('hidden');
            setTimeout(() => {
                errorEl.classList.add('hidden');
            }, 3000);
        }
    }

    /**
     * Display authentication result with animated meters
     */
    displayAuthResult(result) {
        // Show the auth result panel
        this.authResultPanel.classList.remove('hidden');

        // Extract values from Module 5 response
        const classical = result.classical;
        const quantum = result.quantum;
        const fusion = result.fusion;
        const decision = result.decision;

        // Animate scores with delay for visual effect
        setTimeout(() => {
            // Update Classical ML meter
            this.classicalScore.textContent = classical.trustScore.toFixed(2);
            this.classicalBar.style.width = `${classical.trustScore * 100}%`;
            this.classicalWeight.textContent = `β = ${fusion.beta}`;
        }, 200);

        setTimeout(() => {
            // Update Quantum meter
            this.quantumScore.textContent = quantum.fidelity.toFixed(2);
            this.quantumBar.style.width = `${quantum.fidelity * 100}%`;
            this.quantumWeight.textContent = `α = ${fusion.alpha}`;
        }, 400);

        setTimeout(() => {
            // Update Hybrid Score
            this.hybridScoreDisplay.textContent = fusion.hybridScore.toFixed(2);
            this.hybridScoreBar.style.width = `${fusion.hybridScore * 100}%`;

            // Set bar color based on score
            if (fusion.hybridScore >= 0.85) {
                this.hybridScoreBar.style.background = 'linear-gradient(90deg, #22c55e, #10b981)';
            } else if (fusion.hybridScore >= 0.65) {
                this.hybridScoreBar.style.background = 'linear-gradient(90deg, #f59e0b, #eab308)';
            } else {
                this.hybridScoreBar.style.background = 'linear-gradient(90deg, #ef4444, #dc2626)';
            }

            // Update weight reason
            this.weightReason.textContent = fusion.weightReason || 'Balanced';

            // Show security override alert if triggered
            if (fusion.securityOverride) {
                this.securityOverrideAlert.classList.remove('hidden');
            } else {
                this.securityOverrideAlert.classList.add('hidden');
            }
        }, 600);

        setTimeout(() => {
            // Update decision header
            this.updateDecisionDisplay(decision);
        }, 800);

        // Update status
        this.updateStatus('complete', 'Authentication complete');

        // Scroll to result
        setTimeout(() => {
            this.authResultPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 1000);
    }

    /**
     * Update the decision display based on status code
     */
    updateDecisionDisplay(decision) {
        const statusCode = decision.statusCode;

        // Update card border color
        this.authResultCard.classList.remove('border-emerald-500/30', 'border-amber-500/30', 'border-red-500/30');

        if (statusCode === 'genuine') {
            this.decisionIcon.textContent = '✅';
            this.decisionStatus.textContent = 'GENUINE USER';
            this.decisionStatus.className = 'text-2xl font-bold mb-2 text-emerald-400';
            this.decisionSubtext.textContent = 'Full Access Granted';
            this.authResultCard.classList.add('border-emerald-500/30');
            this.authResultCard.style.boxShadow = '0 0 30px rgba(16, 185, 129, 0.2)';
        } else if (statusCode === 'step_up_required' || statusCode === 'suspicious') {
            this.decisionIcon.textContent = '🔐';
            this.decisionStatus.textContent = 'STEP-UP REQUIRED';
            this.decisionStatus.className = 'text-2xl font-bold mb-2 text-amber-400';
            this.decisionSubtext.textContent = 'Answer security question to verify identity';
            this.authResultCard.classList.add('border-amber-500/30');
            this.authResultCard.style.boxShadow = '0 0 30px rgba(245, 158, 11, 0.2)';
        } else {
            this.decisionIcon.textContent = '❌';
            this.decisionStatus.textContent = 'ACCESS DENIED';
            this.decisionStatus.className = 'text-2xl font-bold mb-2 text-red-400';
            this.decisionSubtext.textContent = 'Impostor Detected - Authentication Failed';
            this.authResultCard.classList.add('border-red-500/30');
            this.authResultCard.style.boxShadow = '0 0 30px rgba(239, 68, 68, 0.2)';
        }

        // Add pulse animation
        this.authResultCard.classList.add('animate-pulse');
        setTimeout(() => {
            this.authResultCard.classList.remove('animate-pulse');
        }, 1000);
    }

    /**
     * Show authentication error
     */
    showAuthError(message) {
        this.authResultPanel.classList.remove('hidden');

        this.decisionIcon.textContent = '❌';
        this.decisionStatus.textContent = 'ERROR';
        this.decisionStatus.className = 'text-2xl font-bold mb-2 text-red-400';
        this.decisionSubtext.textContent = message;

        this.authResultCard.classList.remove('border-emerald-500/30', 'border-amber-500/30');
        this.authResultCard.classList.add('border-red-500/30');

        this.updateStatus('error', 'Authentication error');
    }
}

// Initialize sensor when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.keystrokeSensor = new KeystrokeSensor();
    // Initialize auth UI after sensor is created
    window.keystrokeSensor.initAuthUI();
});
