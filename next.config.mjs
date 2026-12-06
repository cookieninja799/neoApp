/** @type {import('next').NextConfig} */
const nextConfig = {
  // Keep `next dev` from appending Next's agent blocks to the repo's workflow-managed AGENTS.md.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
