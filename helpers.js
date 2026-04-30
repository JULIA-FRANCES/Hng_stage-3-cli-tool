const fs = require('fs');
const path = require('path');
const axios = require('axios');

const CREDENTIALS_PATH = path.join(
  process.env.HOME || process.env.USERPROFILE,
  '.insighta',
  'credentials.json'
);

const BASE_URL = process.env.INSIGHTA_API_URL || 'http://localhost:8000';

function saveCredentials(data) {
  const dir = path.dirname(CREDENTIALS_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(CREDENTIALS_PATH, JSON.stringify(data, null, 2));
}

function loadCredentials() {
  try {
    if (!fs.existsSync(CREDENTIALS_PATH)) return null;
    const data = fs.readFileSync(CREDENTIALS_PATH, 'utf8');
    return JSON.parse(data);
  } catch {
    return null;
  }
}

function clearCredentials() {
  try {
    if (fs.existsSync(CREDENTIALS_PATH)) {
      fs.unlinkSync(CREDENTIALS_PATH);
    }
  } catch {}
}

async function refreshAccessToken() {
  const creds = loadCredentials();
  if (!creds || !creds.refresh_token) return null;

  try {
    const response = await axios.post(`${BASE_URL}/auth/refresh`, {
      refresh_token: creds.refresh_token,
    });
    const newCreds = {
      ...creds,
      access_token: response.data.access_token,
      refresh_token: response.data.refresh_token,
    };
    saveCredentials(newCreds);
    return newCreds.access_token;
  } catch {
    return null;
  }
}

async function apiRequest(method, endpoint, data = null, params = null) {
  let creds = loadCredentials();

  if (!creds || !creds.access_token) {
    console.error('Not logged in. Run: insighta login');
    process.exit(1);
  }

  const makeRequest = async (token) => {
    return await axios({
      method,
      url: `${BASE_URL}${endpoint}`,
      data,
      params,
      headers: {
        Authorization: `Bearer ${token}`,
        'X-API-Version': '1',
        'Content-Type': 'application/json',
      },
    });
  };

  try {
    const response = await makeRequest(creds.access_token);
    return response.data;
  } catch (error) {
    if (error.response && error.response.status === 403) {
      console.log('Token expired, refreshing...');
      const newToken = await refreshAccessToken();
      if (!newToken) {
        console.error('Session expired. Please login again: insighta login');
        process.exit(1);
      }
      const response = await makeRequest(newToken);
      return response.data;
    }
    throw error;
  }
}

module.exports = {
  saveCredentials,
  loadCredentials,
  clearCredentials,
  apiRequest,
  BASE_URL,
};