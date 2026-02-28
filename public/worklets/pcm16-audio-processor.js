// Manual base64 encoder — btoa() is not available in AudioWorkletGlobalScope on all browsers
function uint8ArrayToBase64(bytes) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let result = '';
    const len = bytes.length;
    const remainder = len % 3;
    const mainLen = len - remainder;

    for (let i = 0; i < mainLen; i += 3) {
        const a = bytes[i];
        const b = bytes[i + 1];
        const c = bytes[i + 2];
        result += chars[a >> 2]
            + chars[((a & 3) << 4) | (b >> 4)]
            + chars[((b & 15) << 2) | (c >> 6)]
            + chars[c & 63];
    }

    if (remainder === 1) {
        const a = bytes[mainLen];
        result += chars[a >> 2] + chars[(a & 3) << 4] + '==';
    } else if (remainder === 2) {
        const a = bytes[mainLen];
        const b = bytes[mainLen + 1];
        result += chars[a >> 2] + chars[((a & 3) << 4) | (b >> 4)] + chars[(b & 15) << 2] + '=';
    }

    return result;
}

class Pcm16AudioProcessor extends AudioWorkletProcessor {
    constructor() {
        super();
    }

    process(inputs, outputs, parameters) {
        const input = inputs[0];
        if (!input || !input.length) return true;

        const channelData = input[0];
        const pcm16 = new Int16Array(channelData.length);

        for (let i = 0; i < channelData.length; i++) {
            let s = Math.max(-1, Math.min(1, channelData[i]));
            pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
        }

        const bytes = new Uint8Array(pcm16.buffer);
        const base64 = uint8ArrayToBase64(bytes);

        this.port.postMessage({ base64 });

        return true;
    }
}

registerProcessor("pcm16-audio-processor", Pcm16AudioProcessor);
