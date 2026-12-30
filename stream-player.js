export class StreamPlayer {
    constructor(audioElement) {
        this.audio = audioElement || new Audio();
        this.mediaSource = null;
        this.sourceBuffer = null;
        this.queue = [];
        this.isSourceOpen = false;
        this.isAppending = false;
        this.isStreamComplete = false;
        this.reader = null; // Stored to allow cancellation
        this.abortController = null; // To abort fetch
    }

    async play(fetchPromise) {
        this.stop(); // Stop any previous playback

        // Create MediaSource
        if (!MediaSource.isTypeSupported('audio/mpeg')) {
            console.warn('Browser does not support audio/mpeg in MediaSource. Falling back to Blob.');
            return this.playFallback(fetchPromise);
        }

        this.mediaSource = new MediaSource();
        this.audio.src = URL.createObjectURL(this.mediaSource);
        this.isStreamComplete = false;
        this.queue = [];

        // Setup SourceOpen
        this.mediaSource.addEventListener('sourceopen', () => {
            this.isSourceOpen = true;
            try {
                this.sourceBuffer = this.mediaSource.addSourceBuffer('audio/mpeg');
                this.sourceBuffer.addEventListener('updateend', () => {
                    this.isAppending = false;
                    this.processQueue();
                });
            } catch (e) {
                console.error('Error adding SourceBuffer:', e);
                // Fallback?
            }
        });

        // Start Fetch
        try {
            const response = await fetchPromise;
            if (!response.ok) throw new Error("Server error");

            this.audio.play().catch(e => console.error("Playback failed to start:", e));

            this.reader = response.body.getReader();

            while (true) {
                const { done, value } = await this.reader.read();
                if (done) {
                    this.isStreamComplete = true;
                    this.processQueue(); // Final check
                    break;
                }

                if (value) {
                    this.queue.push(value);
                    this.processQueue();
                }
            }
        } catch (err) {
            if (err.name === 'AbortError') {
                console.log('Stream aborted.');
            } else {
                console.error("Stream error:", err);
            }
        }
    }

    processQueue() {
        if (!this.sourceBuffer || this.isAppending || this.sourceBuffer.updating) return;

        if (this.queue.length > 0) {
            this.isAppending = true;
            try {
                const chunk = this.queue.shift();
                this.sourceBuffer.appendBuffer(chunk);
            } catch (e) {
                console.error("Append error:", e);
                this.isAppending = false;
            }
        } else if (this.isStreamComplete && this.mediaSource.readyState === 'open') {
            this.mediaSource.endOfStream();
        }
    }

    stop() {
        if (this.audio) {
            this.audio.pause();
            this.audio.currentTime = 0;
            if (this.audio.src) {
                URL.revokeObjectURL(this.audio.src); // Cleanup
                this.audio.removeAttribute('src'); // Detach
            }
        }

        if (this.reader) {
            this.reader.cancel().catch(() => { });
            this.reader = null;
        }

        this.mediaSource = null;
        this.sourceBuffer = null;
        this.queue = [];
        this.isSourceOpen = false;
        this.isAppending = false;
    }

    async playFallback(fetchPromise) {
        try {
            const response = await fetchPromise;
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            this.audio.src = url;
            this.audio.play();
            this.audio.onended = () => URL.revokeObjectURL(url);
        } catch (err) {
            console.error("Fallback playback error:", err);
        }
    }
}