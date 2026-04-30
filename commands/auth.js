const { program } = require('commander');
const axios = require('axios');
const http = require('http');
const crypto = require('crypto');
const open = require('open');
const { saveCredentials, loadCredentials, clearCredentials, BASE_URL } = require('../helpers');

// Generate PKCE code verifier and challenge
function generatePKCE() {
  const code_verifier = crypto.randomBytes(32).toString('base64url');
  const code_challenge = crypto
    .createHash('sha256')
    .update(code_verifier)
    .digest('base64url');
  return { code_verifier, code_challenge };
}

// LOGIN
program
  .command('login')
  .description('Login with GitHub OAuth')
  .action(async () => {
    console.log('🔐 Starting GitHub OAuth login...');

    const { code_verifier, code_challenge } = generatePKCE();
    const state = crypto.randomBytes(16).toString('hex');
    const port = 9876;

    // Start local callback server
    const server = http.createServer(async (req, res) => {
      const url = new URL(req.url, `http://localhost:${port}`);

      if (url.pathname !== '/callback') {
        res.end('Not found');
        return;
      }

      const code = url.searchParams.get('code');
      const returnedState = url.searchParams.get('state');

      if (returnedState !== state) {
        res.end('State mismatch. Login failed.');
        server.close();
        return;
      }

      res.end(`
        <html>
          <body style="font-family: sans-serif; text-align: center; padding: 50px;">
            <h2>✅ Login successful!</h2>
            <p>You can close this tab and return to your terminal.</p>
          </body>
        </html>
      `);

      server.close();

      // Exchange code for tokens
      try {
        console.log('🔄 Exchanging code for tokens...');
        const response = await axios.get(
          `${BASE_URL}/auth/github/callback?code=${code}&state=${state}&code_verifier=${code_verifier}&redirect_uri=http://localhost:${port}/callback`
        );

        const { access_token, refresh_token, user } = response.data;

        saveCredentials({
          access_token,
          refresh_token,
          username: user.username,
          email: user.email,
          role: user.role,
          avatar_url: user.avatar_url,
        });

        console.log(`✅ Logged in as @${user.username}`);
        console.log(`   Role: ${user.role}`);
        console.log(`   Email: ${user.email}`);
      } catch (error) {
        console.error('❌ Login failed:', error.response?.data?.message || error.message);
      }
    });

    server.listen(port, () => {
      const loginUrl =
        `${BASE_URL}/auth/github` +
        `?code_challenge=${code_challenge}` +
        `&code_challenge_method=S256` +
        `&state=${state}` +
        `&redirect_uri=http://localhost:${port}/callback`;

      console.log(`🌐 Opening browser for GitHub login...`);
      console.log(`   If browser doesn't open, visit:\n   ${loginUrl}`);
      open(loginUrl);
    });
  });

// LOGOUT
program
  .command('logout')
  .description('Logout and clear credentials')
  .action(async () => {
    const creds = loadCredentials();

    if (!creds) {
      console.log('ℹ️  You are not logged in.');
      return;
    }

    try {
      await axios.post(
        `${BASE_URL}/auth/logout`,
        { refresh_token: creds.refresh_token },
        { headers: { Authorization: `Bearer ${creds.access_token}` } }
      );
    } catch {
      // ignore errors
    }

    clearCredentials();
    console.log('✅ Logged out successfully!');
  });

// WHOAMI
program
  .command('whoami')
  .description('Show current logged in user')
  .action(async () => {
    const creds = loadCredentials();

    if (!creds) {
      console.log('❌ Not logged in. Run: insighta login');
      return;
    }

    try {
      const { apiRequest } = require('../helpers');
      const data = await apiRequest('GET', '/auth/whoami');
      const user = data.data;

      console.log('\n👤 Current User:');
      console.log(`   Username  : @${user.username}`);
      console.log(`   Email     : ${user.email}`);
      console.log(`   Role      : ${user.role}`);
      console.log(`   Last Login: ${user.last_login_at}`);
      console.log(`   Member Since: ${user.created_at}\n`);
    } catch (error) {
      console.error('❌ Error:', error.response?.data?.message || error.message);
    }
  });