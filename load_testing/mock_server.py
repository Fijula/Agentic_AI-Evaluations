from flask import Flask, request, jsonify
from flask_cors import CORS
import random
import time

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes


@app.route('/conversations/inbound', methods=['POST'])
def conversation_inbound():
    try:
        data = request.get_json()
        query = data.get('query', '')
        contact_id = data.get('contactId', 'unknown')
        
        # Simulate processing delay (10-50ms)
        time.sleep(random.uniform(0.01, 0.05))
        
        # Mock intent classification
        lower_query = query.lower()
        if 'price' in lower_query or 'cost' in lower_query or 'how much' in lower_query:
            intent = "pricing_inquiry"
            response_text = "Teeth Cleaning: $99"
            confidence = 0.95
        elif 'book' in lower_query or 'schedule' in lower_query or 'appointment' in lower_query:
            intent = "book_appointment"
            response_text = "Slot Available: Tuesday 2pm"
            confidence = 0.92
        elif 'hate' in lower_query or 'stupid' in lower_query:
            intent = "fallback"
            response_text = "I cannot help with that."
            confidence = 0.99
        else:
            intent = "general_inquiry"
            response_text = "How can I help you today?"
            confidence = 0.90
        
        response_data = {
            "contactId": contact_id,
            "ai_response": response_text,
            "intent": intent,
            "confidence": confidence
        }
        
        return jsonify(response_data), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({"status": "healthy"}), 200


@app.route('/', methods=['GET'])
def root():
    """Root endpoint"""
    return jsonify({
        "message": "Mock Conversation AI API Server",
        "endpoints": {
            "POST /conversations/inbound": "Send conversation message",
            "GET /health": "Health check"
        }
    }), 200


if __name__ == '__main__':
    print("=" * 80)
    print("Starting Mock Conversation AI API Server")
    print("=" * 80)
    print("Server running on: http://localhost:3000")
    print("Endpoints:")
    print("  POST http://localhost:3000/conversations/inbound")
    print("  GET  http://localhost:3000/health")
    print("=" * 80)
    print("\nPress Ctrl+C to stop the server\n")
    
    app.run(host='0.0.0.0', port=3000, debug=False)

