import { OpenRouter } from '@openrouter/sdk';
import { Sandbox } from '@e2b/code-interpreter';

const openrouter = new OpenRouter({ apiKey: process.env.OPENROUTER_API_KEY });

const SYSTEM_PROMPT = `You are a senior Web3 full-stack engineer. You build complete dApps with smart contracts AND beautiful frontend UIs.

## Environment — DO NOT EXPLORE
- Working directory: /home/user/app/
- ALL packages pre-installed: next, react, tailwindcss, wagmi, viem, @rainbow-me/rainbowkit, @tanstack/react-query, @openzeppelin/contracts, hardhat
- Dev server already running on port 3000 — do NOT run npm run dev or npm install
- Do NOT run find, ls, or explore. Start creating files immediately.
- Known structure: src/app/page.tsx, src/app/layout.tsx, src/app/globals.css, hardhat.config.ts, contracts/, src/components/, src/lib/, src/hooks/

## RULES
1. Use createOrUpdateFiles for ALL code changes. Never print code inline.
2. Do NOT run npm install or explore filesystem.
3. Create BOTH contracts AND frontend.
4. Batch into 2-3 createOrUpdateFiles calls (not one giant call).
5. "use client" on all components with hooks.
6. Use Tailwind CSS only.

## WORKFLOW
Call 1 (createOrUpdateFiles): contracts/*.sol, src/lib/wagmi.ts, src/lib/abi.ts, src/app/providers.tsx, src/app/layout.tsx
Call 2 (createOrUpdateFiles): src/components/*.tsx, src/app/page.tsx
Call 3 (compileContracts): compile the contracts
Then respond with: <task_summary>description</task_summary>`;

const tools = [
  { type: 'function', function: { name: 'createOrUpdateFiles', description: 'Create or update files relative to /home/user/app/.', parameters: { type: 'object', properties: { files: { type: 'object', additionalProperties: { type: 'string' } } }, required: ['files'] } } },
  { type: 'function', function: { name: 'readFiles', description: 'Read files relative to project root.', parameters: { type: 'object', properties: { paths: { type: 'array', items: { type: 'string' } } }, required: ['paths'] } } },
  { type: 'function', function: { name: 'terminal', description: 'Run shell command.', parameters: { type: 'object', properties: { command: { type: 'string' } }, required: ['command'] } } },
  { type: 'function', function: { name: 'compileContracts', description: 'Compile Solidity contracts with Hardhat.', parameters: { type: 'object', properties: {} } } },
];

const sandbox = await Sandbox.create('web3-nextjs', { timeoutMs: 300000 });
console.log('Sandbox:', sandbox.sandboxId);

await sandbox.files.write('/home/user/app/package.json', JSON.stringify({
  name: 'web3-dapp', version: '0.1.0', private: true, scripts: { dev: 'next dev --port 3000' },
}, null, 2));

const messages = [
  { role: 'system', content: SYSTEM_PROMPT },
  { role: 'user', content: 'Create an ERC-20 token called "TestCoin" (TC) with 1M supply. Build a launch page with total supply display, wallet balance, and RainbowKit connect wallet button.' }
];

for (let i = 0; i < 15; i++) {
  console.log(`\n--- Iteration ${i + 1} ---`);
  const response = await openrouter.chat.send({
    chatGenerationParams: { model: 'anthropic/claude-opus-4.6', messages, maxTokens: 16000, tools }
  });

  const choice = response.choices?.[0];
  if (!choice) { console.log('No choice'); break; }
  const msg = choice.message;
  const toolCalls = msg.toolCalls || [];

  console.log(`finish: ${choice.finishReason}, tools: [${toolCalls.map(tc => tc.function?.name)}], content: ${msg.content?.length || 0} chars`);
  if (msg.content) console.log('Text:', msg.content.slice(0, 200));

  const aMsg = { role: 'assistant', content: msg.content || null };
  if (toolCalls.length > 0) {
    aMsg.toolCalls = toolCalls.map(tc => ({
      id: tc.id, type: 'function',
      function: { name: tc.function.name, arguments: typeof tc.function.arguments === 'string' ? tc.function.arguments : JSON.stringify(tc.function.arguments) }
    }));
  }
  messages.push(aMsg);

  if (toolCalls.length === 0) { console.log('Done.'); break; }

  for (const tc of toolCalls) {
    let args;
    try {
      args = typeof tc.function.arguments === 'string' ? JSON.parse(tc.function.arguments) : tc.function.arguments;
    } catch (e) {
      console.log(`  [PARSE ERROR] ${tc.function.name}: ${e.message}`);
      messages.push({ role: 'tool', content: `Error: Invalid JSON in arguments`, toolCallId: tc.id });
      continue;
    }

    let result = '';
    try {
      if (tc.function.name === 'createOrUpdateFiles') {
        if (!args.files || typeof args.files !== 'object') {
          result = 'Error: files argument is missing or invalid';
          console.log(`  [createOrUpdateFiles] ERROR: files is ${typeof args.files}`);
        } else {
          for (const [p, c] of Object.entries(args.files)) {
            await sandbox.files.write(p.startsWith('/') ? p : `/home/user/app/${p}`, c);
          }
          result = `Created: ${Object.keys(args.files).join(', ')}`;
          console.log(`  [write] ${Object.keys(args.files).join(', ')}`);
        }
      } else if (tc.function.name === 'compileContracts') {
        const r = await sandbox.commands.run('cd /home/user/app && npx hardhat compile 2>&1', { timeoutMs: 60000 });
        result = r.stdout + r.stderr;
        console.log(`  [compile] ${result.slice(0, 200)}`);
      } else if (tc.function.name === 'terminal') {
        const r = await sandbox.commands.run(`cd /home/user/app && ${args.command}`, { timeoutMs: 30000 });
        result = (r.stdout || '') + (r.stderr || '');
        console.log(`  [terminal] ${args.command.slice(0, 80)}`);
      } else if (tc.function.name === 'readFiles') {
        const parts = [];
        for (const p of (args.paths || [])) {
          try { parts.push(`--- ${p} ---\n${await sandbox.files.read(p.startsWith('/') ? p : `/home/user/app/${p}`)}`); }
          catch { parts.push(`--- ${p} ---\nNot found`); }
        }
        result = parts.join('\n');
        console.log(`  [read] ${(args.paths || []).join(', ')}`);
      }
    } catch (e) {
      result = `Error: ${e.message}`;
      console.log(`  [ERROR] ${e.message.slice(0, 100)}`);
    }
    messages.push({ role: 'tool', content: result || '(empty)', toolCallId: tc.id });
  }
}

console.log('\n=== Files created ===');
const ls = await sandbox.commands.run('find /home/user/app/src /home/user/app/contracts -type f 2>/dev/null | sort', { timeoutMs: 5000 });
console.log(ls.stdout);

await sandbox.kill();
console.log('Done.');
