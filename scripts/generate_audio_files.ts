import * as fs from 'fs';
import * as path from 'path';

// Define the target directory for test data
const audioDir = path.join(__dirname, '../test_data/audio');

// 1. Ensure the directory exists
if (!fs.existsSync(audioDir)) {
    console.log(`Creating directory: ${audioDir}`);
    fs.mkdirSync(audioDir, { recursive: true });
}

// 2. Define the files needed for your 'voice.spec.ts'
// These names MUST match what is in your test file exactly.
const filesToGenerate = [
    'lead_booking.wav',       // For the Happy Path test
    'angry.wav',             // For the Negative Sentiment test
    'lead_booking_request.wav' // Alternate name often used
];

// 3. Create dummy files
filesToGenerate.forEach(fileName => {
    const filePath = path.join(audioDir, fileName);
    
    // We write a simple text string. 
    // Since we mock the API, the content doesn't need to be real audio binary.
    // The API Client just checks if the file exists on disk.
    const dummyContent = `Mock Audio File: ${fileName} - Generated for Test Automation`;
    
    try {
        fs.writeFileSync(filePath, dummyContent);
        console.log(`✅ Generated: ${fileName}`);
    } catch (error) {
        console.error(`❌ Failed to create ${fileName}:`, error);
    }
});

console.log("\n🎧 Audio assets ready! You can now run 'npx playwright test'");