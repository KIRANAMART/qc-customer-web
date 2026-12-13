import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Docker image (KAN-61): `standalone` copies only the files the server needs into .next/standalone.
  output: 'standalone',
  // Our own CLAUDE.md is the agent guide; don't let Next generate AGENTS.md.
  agentRules: false,
  poweredByHeader: false,
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? { exclude: ['error', 'warn'] } : false
  }
};

export default nextConfig;
