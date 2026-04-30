# Insighta CLI

A globally installable CLI tool for interacting with the Insighta Labs+ API.

## Installation

```bash
npm install -g .
```

Then use the `insighta` command from anywhere.

## Authentication Flow

1. Run `insighta login`
2. CLI generates PKCE `code_verifier` + `code_challenge`
3. Browser opens to `https://hngstage1-production-f968.up.railway.app/auth/github`
4. After GitHub approval, callback hits `http://localhost:9876/callback`
5. CLI exchanges the code with the backend
6. Tokens saved to `~/.insighta/credentials.json`

## Token Handling

- Access token (3 min) and refresh token (5 min) stored at `~/.insighta/credentials.json`
- Every API request uses the access token in `Authorization: Bearer` header
- On `401/403`, CLI automatically refreshes the token and retries
- On refresh failure, user is prompted to login again

## CLI Usage

### Auth Commands

```bash
insighta login       # Login with GitHub OAuth
insighta logout      # Logout and clear credentials
insighta whoami      # Show current logged in user
```

### Profile Commands

```bash
# List profiles
insighta profiles list
insighta profiles list --gender male
insighta profiles list --country NG
insighta profiles list --age-group "young adult"
insighta profiles list --sort-by age --order asc
insighta profiles list --page 2 --limit 20

# Get single profile
insighta profiles get <id>

# Search profiles (natural language)
insighta profiles search "young males from Nigeria"
insighta profiles search "females over 30"

# Create profile (admin only)
insighta profiles create --name "Amara Okonkwo"

# Export to CSV
insighta profiles export --format csv
insighta profiles export --format csv --gender female
insighta profiles export --format csv --country NG
```

## Role Enforcement

- `analyst` role: can list, get, search, export profiles
- `admin` role: all analyst permissions + create and delete profiles
- Role is read from the JWT token stored locally

## Credentials Storage

Credentials are stored at `~/.insighta/credentials.json`:

```json
{
  "access_token": "...",
  "refresh_token": "...",
  "username": "...",
  "email": "...",
  "role": "analyst",
  "avatar_url": "..."
}
```

## Setup

```bash
git clone https://github.com/JULIA-FRANCES/Hng_stage-3-cli-tool
cd Hng_stage-3-cli-tool
npm install
npm link  # or: npm install -g .
```