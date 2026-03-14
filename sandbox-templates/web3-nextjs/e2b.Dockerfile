FROM node:20-slim

RUN apt-get update && apt-get install -y git curl && rm -rf /var/lib/apt/lists/*

# Create app directory
RUN mkdir -p /home/user/app
WORKDIR /home/user/app

# Initialize Next.js project
RUN npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --no-turbopack --no-react-compiler --yes 2>/dev/null

# Install Hardhat + Solidity tooling
RUN npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox

# Install OpenZeppelin contracts
RUN npm install @openzeppelin/contracts

# Install Web3 frontend libraries
RUN npm install wagmi viem @tanstack/react-query @rainbow-me/rainbowkit

# Install shadcn/ui dependencies
RUN npx shadcn@latest init -d --yes 2>/dev/null || true

# Create contracts directory
RUN mkdir -p contracts scripts test src/lib src/components src/hooks

# Copy hardhat config
COPY hardhat.config.ts /home/user/app/hardhat.config.ts

# Expose Next.js dev server port
EXPOSE 3000
