/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['@google-cloud/logging', '@google-cloud/bigquery'],
  },
}

module.exports = nextConfig
