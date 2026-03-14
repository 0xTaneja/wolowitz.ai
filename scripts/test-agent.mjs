import { OpenRouter } from '@openrouter/sdk';

const openrouter = new OpenRouter({ apiKey: process.env.OPENROUTER_API_KEY });

const tools = [
  {
    type: 'function',
    function: {
      name: 'createOrUpdateFiles',
      description: 'Create or update files. Paths relative to /home/user/app/.',
      parameters: {
        type: 'object',
        properties: { files: { type: 'object', additionalProperties: { type: 'string' } } },
        required: ['files']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'readFiles',
      description: 'Read files. Paths relative to project root.',
      parameters: {
        type: 'object',
        properties: { paths: { type: 'array', items: { type: 'string' } } },
        required: ['paths']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'terminal',
      description: 'Run shell command in sandbox.',
      parameters: {
        type: 'object',
        properties: { command: { type: 'string' } },
        required: ['command']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'compileContracts',
      description: 'Compile Solidity contracts with Hardhat.',
      parameters: { type: 'object', properties: {} }
    }
  }
];

const messages = [
  { role: 'system', content: 'You are a Web3 full-stack engineer. You MUST use the createOrUpdateFiles tool to make ALL file changes. Do not print code inline. Create BOTH smart contracts AND a complete Next.js frontend with wagmi and RainbowKit.' },
  { role: 'user', content: 'Create an ERC-20 token with a launch page showing total supply and wallet balance display with rainbow kit connect wallet button.' }
];

console.log('Sending to anthropic/claude-opus-4.6...');
const response = await openrouter.chat.send({
  chatGenerationParams: {
    model: 'anthropic/claude-opus-4.6',
    messages: messages,
    maxTokens: 4096,
    tools: tools,
  }
});

const choice = response.choices?.[0];
console.log('finishReason:', choice?.finishReason);
console.log('hasContent:', Boolean(choice?.message?.content));
console.log('contentLen:', choice?.message?.content?.length || 0);
console.log('contentPreview:', choice?.message?.content?.slice(0, 300));

const msg = choice?.message;
const tcCamel = msg?.toolCalls;
const tcSnake = msg?.tool_calls;
console.log('\ntoolCalls (camelCase):', tcCamel ? tcCamel.map(tc => tc.function?.name) : 'undefined');
console.log('tool_calls (snake):', tcSnake ? tcSnake.map(tc => tc.function?.name) : 'undefined');
console.log('message keys:', Object.keys(msg || {}));

if (tcCamel?.length > 0) {
  console.log('\nTool calls detail:');
  for (const tc of tcCamel) {
    console.log(`  ${tc.function?.name}: ${JSON.stringify(tc.function?.arguments).slice(0, 300)}`);
  }
}
if (tcSnake?.length > 0) {
  console.log('\nTool calls (snake) detail:');
  for (const tc of tcSnake) {
    console.log(`  ${tc.function?.name}: ${JSON.stringify(tc.function?.arguments).slice(0, 300)}`);
  }
}
