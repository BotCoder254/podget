// Simple test script to check the subscriber count API
const API_BASE = 'http://localhost:8080';

async function testSubscriberCountAPI() {
  console.log('Testing Subscriber Count API...\n');

  try {
    // Test with fake podcast IDs for now
    const testIds = ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012'];
    const response = await fetch(`${API_BASE}/v1/podcasts/subscriber-counts?ids=${testIds.join(',')}`);
    
    console.log('Response status:', response.status);
    console.log('Response headers:', Object.fromEntries(response.headers.entries()));

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Error response:', errorText);
      return;
    }

    const data = await response.json();
    console.log('Success! Response data:', JSON.stringify(data, null, 2));

  } catch (error) {
    console.error('Request failed:', error.message);
  }
}

// Run the test
testSubscriberCountAPI();