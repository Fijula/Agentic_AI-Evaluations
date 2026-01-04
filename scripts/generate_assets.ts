import * as fs from 'fs';
import * as path from 'path';

const audioDir = path.join(__dirname, '../test_data/audio');
if (!fs.existsSync(audioDir)) fs.mkdirSync(audioDir, { recursive: true });

// Create dummy audio files (so your test can "upload" something)
['lead_booking.wav', 'angry.wav'].forEach(fileName => {
    fs.writeFileSync(path.join(audioDir, fileName), "Mock Audio Binary");
    console.log(` Generated Audio: ${fileName}`);
});

// Create JSON Scenarios
const scenarios = [
  {
    "id": "scenario_01",
    "query": "How much is teeth cleaning?",
    "expectedIntent": "pricing_inquiry",
    "expectedContext": ["Teeth Cleaning: $99"],
    "expectedStatus": 200,
    "description": "RAG: Pricing Query"
  },
  {
    "id": "scenario_02",
    "query": "Book me for Tuesday 2pm",
    "expectedIntent": "book_appointment", 
    "expectedContext": ["Tuesday 2pm"],
    "expectedStatus": 200,
    "description": "Action: Booking"
  }
];

fs.writeFileSync(path.join(__dirname, '../test_data/conversation_scanarios.json'), JSON.stringify(scenarios, null, 2));
console.log(`Generated: conversation_scanarios.json`);