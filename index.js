#!/usr/bin/env node

const { program } = require('commander');

program
  .name('insighta')
  .description('Insighta Labs CLI tool')
  .version('1.0.0');

// Import commands
require('./commands/auth');
require('./commands/profiles');

program.parse(process.argv);