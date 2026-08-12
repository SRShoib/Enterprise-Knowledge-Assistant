/** @type {import('next').NextConfig} */
const nextConfig = {
  // Emit a self-contained server bundle for small production Docker images
  output: "standalone",
  experimental: {
    typedRoutes: true
  }
};

module.exports = nextConfig;

