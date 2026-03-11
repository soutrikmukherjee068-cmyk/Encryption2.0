// --- Configuration & State ---
const SYSTEM_KEY = "BinaryVault_Secure_Key_2024"; // The "Secret" only this app knows
let encryptionTime = null; // Store when encryption happened

// --- DOM Elements ---
const inputText = document.getElementById('inputText');
const outputBinary = document.getElementById('outputBinary');
const timeLockSelect = document.getElementById('timeLockSelect');

// --- Event Listeners ---
inputText.addEventListener('input', () => {
    document.getElementById('charCount').innerText = `${inputText.value.length} chars`;
});

// --- Core Logic: 5-Layer Security Encryption ---

/**
 * 5-Layer Security Encryption System
 * Layer 1: Text to Binary Conversion (Unicode Support)
 * Layer 2: XOR Encryption with SYSTEM_KEY
 * Layer 3: Bitwise Rotation
 * Layer 4: Base64 Encoding
 * Layer 5: Time Stamp Embedding
 */
function encryptToSecureBinary(text) {
    if (!text) return "";
    
    // Layer 1: Convert Text to Binary (Unicode Support for Bengali, English, etc.)
    let binary = "";
    for (let i = 0; i < text.length; i++) {
        // Use charCodeAt for Unicode characters (Bengali, English, etc.)
        let charCode = text.charCodeAt(i);
        // Convert to 16-bit binary for Unicode support
        binary += charCode.toString(2).padStart(16, '0');
    }

    // Layer 2: Apply XOR Encryption Layer
    let encrypted = "";
    for (let i = 0; i < binary.length; i++) {
        let bit = parseInt(binary[i]);
        let keyChar = SYSTEM_KEY.charCodeAt(i % SYSTEM_KEY.length);
        let keyBit = keyChar % 2;
        let encryptedBit = bit ^ keyBit;
        encrypted += encryptedBit;
    }
    
    // Layer 3: Bitwise Rotation (Rotate bits by 3 positions)
    encrypted = rotateBits(encrypted, 3);
    
    // Layer 4: Base64 Encoding
    let base64 = btoa(encrypted);
    
    // Layer 5: Embed Time Stamp (if time lock is selected)
    const timeLock = timeLockSelect.value;
    if (timeLock && timeLock !== "0") {
        const expiryTime = Date.now() + parseInt(timeLock);
        base64 = base64 + "|" + expiryTime;
        encryptionTime = expiryTime;
    } else {
        encryptionTime = null;
    }
    
    return base64;
}

/**
 * Bitwise Rotation Function
 * Rotates binary string by specified positions
 */
function rotateBits(binary, positions) {
    if (binary.length === 0) return binary;
    const len = binary.length;
    const actualPositions = positions % len;
    return binary.slice(-actualPositions) + binary.slice(0, len - actualPositions);
}

/**
 * Reverse Bitwise Rotation
 */
function unrotateBits(binary, positions) {
    if (binary.length === 0) return binary;
    const len = binary.length;
    const actualPositions = positions % len;
    return binary.slice(actualPositions) + binary.slice(0, actualPositions);
}

/**
 * Reverses the encryption process
 */
function decryptFromSecureBinary(encryptedInput) {
    if (!encryptedInput) return "";
    
    // Check for time lock expiry
    const parts = encryptedInput.split('|');
    let base64Data = parts[0];
    let expiryTime = null;
    
    if (parts.length > 1) {
        expiryTime = parseInt(parts[1]);
        if (expiryTime && Date.now() > expiryTime) {
            showToast("You are Cooked! Time period has expired.", "error");
            return "";
        }
    }
    
    // Layer 5: Extract Time Stamp
    // Layer 4: Base64 Decoding
    let encrypted = atob(base64Data);
    
    // Layer 3: Reverse Bitwise Rotation
    encrypted = unrotateBits(encrypted, 3);
    
    // Layer 2: Reverse XOR Encryption
    let decryptedBinary = "";
    for (let i = 0; i < encrypted.length; i++) {
        let encryptedBit = parseInt(encrypted[i]);
        let keyChar = SYSTEM_KEY.charCodeAt(i % SYSTEM_KEY.length);
        let keyBit = keyChar % 2;
        let originalBit = encryptedBit ^ keyBit;
        decryptedBinary += originalBit;
    }

    // Layer 1: Convert Binary to Text (Unicode Support)
    let text = "";
    for (let i = 0; i < decryptedBinary.length; i += 16) {
        let byte = decryptedBinary.substr(i, 16);
        if (byte.length === 16) {
            text += String.fromCharCode(parseInt(byte, 2));
        }
    }
    
    return text;
}

// --- UI Functions ---

function convertToBinary() {
    const text = inputText.value;
    const timeLock = timeLockSelect.value;
    
    // Validate time lock selection
    if (!timeLock) {
        showToast("Please select a time period first!", "error");
        return;
    }
    
    if (!text) {
        showToast("Please enter a message first!", "error");
        return;
    }
    
    const encrypted = encryptToSecureBinary(text);
    outputBinary.value = encrypted;
    document.getElementById('binaryCount').innerText = `${encrypted.length} bits`;
    
    showToast("Encrypted successfully!", "success");
}

function convertToText() {
    const encrypted = outputBinary.value;
    if (!encrypted) {
        showToast("Please enter encrypted binary first!", "error");
        return;
    }
    
    // Validate input (should only contain 0s and 1s or base64)
    if (!/^[01]+$/.test(encrypted) && !/^[A-Za-z0-9+/=]+$/.test(encrypted)) {
        showToast("Invalid input! Only 0s and 1s or Base64 allowed.", "error");
        return;
    }
    
    const text = decryptFromSecureBinary(encrypted);
    inputText.value = text;
    document.getElementById('charCount').innerText = `${text.length} chars`;
    
    showToast("Decrypted successfully!", "success");
}

function clearFields() {
    inputText.value = "";
    outputBinary.value = "";
    document.getElementById('charCount').innerText = "0 chars";
    document.getElementById('binaryCount').innerText = "0 bits";
}

function copyToClipboard() {
    if (!outputBinary.value) return;
    
    outputBinary.select();
    document.execCommand('copy');
    
    showToast("Encrypted code copied to clipboard!", "success");
}

// --- Utilities ---

function showToast(message, type = "success") {
    const toast = document.getElementById('toast');
    const toastMsg = document.getElementById('toastMsg');
    
    toastMsg.innerText = message;
    
    if (type === "error") {
        toast.classList.add('border-red-500', 'bg-red-900/20');
        toast.classList.remove('border-green-500', 'bg-green-900/20');
    } else {
        toast.classList.add('border-green-500', 'bg-green-900/20');
        toast.classList.remove('border-red-500', 'bg-red-900/20');
    }
    
    toast.classList.remove('translate-y-20', 'opacity-0');
    
    setTimeout(() => {
        toast.classList.add('translate-y-20', 'opacity-0');
    }, 3000);
}