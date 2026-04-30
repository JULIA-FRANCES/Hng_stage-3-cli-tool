const { program } = require('commander');
const fs = require('fs');
const path = require('path');
const Table = require('cli-table3');
const { apiRequest } = require('../helpers');

const profiles = program.command('profiles').description('Manage profiles');

// LIST profiles
profiles
  .command('list')
  .description('List all profiles')
  .option('--gender <gender>', 'Filter by gender')
  .option('--country <country>', 'Filter by country ID')
  .option('--age-group <ageGroup>', 'Filter by age group')
  .option('--min-age <minAge>', 'Minimum age')
  .option('--max-age <maxAge>', 'Maximum age')
  .option('--sort-by <sortBy>', 'Sort by field (age, created_at, gender_probability)')
  .option('--order <order>', 'Sort order (asc, desc)')
  .option('--page <page>', 'Page number', '1')
  .option('--limit <limit>', 'Results per page', '10')
  .action(async (options) => {
    try {
      console.log('⏳ Fetching profiles...');

      const params = {};
      if (options.gender) params.gender = options.gender;
      if (options.country) params.country_id = options.country;
      if (options.ageGroup) params.age_group = options.ageGroup;
      if (options.minAge) params.min_age = options.minAge;
      if (options.maxAge) params.max_age = options.maxAge;
      if (options.sortBy) params.sort_by = options.sortBy;
      if (options.order) params.order = options.order;
      params.page = options.page;
      params.limit = options.limit;

      const data = await apiRequest('GET', '/api/profiles', null, params);

      console.log(`\n📊 Profiles (Page ${data.page}/${data.total_pages} — Total: ${data.total})\n`);

      const table = new Table({
        head: ['Name', 'Gender', 'Age', 'Age Group', 'Country'],
        colWidths: [25, 10, 6, 12, 10],
      });

      data.data.forEach((p) => {
        table.push([p.name, p.gender, p.age, p.age_group, p.country_id]);
      });

      console.log(table.toString());
      console.log(`\n  Next: ${data.links.next || 'none'}`);
      console.log(`  Prev: ${data.links.prev || 'none'}\n`);
    } catch (error) {
      console.error('❌ Error:', error.response?.data?.message || error.message);
    }
  });

// GET single profile
profiles
  .command('get <id>')
  .description('Get a single profile by ID')
  .action(async (id) => {
    try {
      console.log('⏳ Fetching profile...');
      const data = await apiRequest('GET', `/api/profiles/${id}`);
      const p = data.data;

      console.log('\n👤 Profile Details:');
      console.log(`   ID              : ${p.id}`);
      console.log(`   Name            : ${p.name}`);
      console.log(`   Gender          : ${p.gender} (${p.gender_probability})`);
      console.log(`   Age             : ${p.age} (${p.age_group})`);
      console.log(`   Country         : ${p.country_name} (${p.country_id})`);
      console.log(`   Country Prob    : ${p.country_probability}`);
      console.log(`   Created At      : ${p.created_at}\n`);
    } catch (error) {
      console.error('❌ Error:', error.response?.data?.message || error.message);
    }
  });

// SEARCH profiles
profiles
  .command('search <query>')
  .description('Natural language search')
  .option('--page <page>', 'Page number', '1')
  .option('--limit <limit>', 'Results per page', '10')
  .action(async (query, options) => {
    try {
      console.log(`⏳ Searching for "${query}"...`);

      const data = await apiRequest('GET', '/api/profiles/search', null, {
        q: query,
        page: options.page,
        limit: options.limit,
      });

      if (data.status === 'error') {
        console.log(`❌ ${data.message}`);
        return;
      }

      console.log(`\n🔍 Search Results (Total: ${data.total})\n`);

      const table = new Table({
        head: ['Name', 'Gender', 'Age', 'Age Group', 'Country'],
        colWidths: [25, 10, 6, 12, 10],
      });

      data.data.forEach((p) => {
        table.push([p.name, p.gender, p.age, p.age_group, p.country_id]);
      });

      console.log(table.toString());
    } catch (error) {
      console.error('❌ Error:', error.response?.data?.message || error.message);
    }
  });

// CREATE profile (admin only)
profiles
  .command('create')
  .description('Create a new profile (admin only)')
  .requiredOption('--name <name>', 'Profile name')
  .action(async (options) => {
    try {
      console.log(`⏳ Creating profile for "${options.name}"...`);

      const data = await apiRequest('POST', '/api/profiles', { name: options.name });

      console.log('\n✅ Profile created!');
      console.log(`   Name    : ${data.data.name}`);
      console.log(`   Gender  : ${data.data.gender}`);
      console.log(`   Age     : ${data.data.age}`);
      console.log(`   Country : ${data.data.country_id}\n`);
    } catch (error) {
      console.error('❌ Error:', error.response?.data?.message || error.message);
    }
  });

// EXPORT profiles
profiles
  .command('export')
  .description('Export profiles to CSV')
  .requiredOption('--format <format>', 'Export format (csv)')
  .option('--gender <gender>', 'Filter by gender')
  .option('--country <country>', 'Filter by country ID')
  .option('--age-group <ageGroup>', 'Filter by age group')
  .action(async (options) => {
    try {
      if (options.format !== 'csv') {
        console.error('❌ Only csv format is supported');
        return;
      }

      console.log('⏳ Exporting profiles...');

      const params = {};
      if (options.gender) params.gender = options.gender;
      if (options.country) params.country_id = options.country;
      if (options.ageGroup) params.age_group = options.ageGroup;

      const axios = require('axios');
      const { loadCredentials } = require('../helpers');
      const creds = loadCredentials();

      const response = await axios.get(
        `${require('../helpers').BASE_URL}/api/profiles/export`,
        {
          params,
          headers: {
            Authorization: `Bearer ${creds.access_token}`,
            'X-API-Version': '1',
          },
          responseType: 'text',
        }
      );

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `profiles_${timestamp}.csv`;
      const filepath = path.join(process.cwd(), filename);

      fs.writeFileSync(filepath, response.data);
      console.log(`✅ Exported to: ${filepath}`);
    } catch (error) {
      console.error('❌ Error:', error.response?.data?.message || error.message);
    }
  });