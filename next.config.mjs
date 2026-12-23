// Host of the public R2 bucket URL (custom domain or r2.dev), so next/image accepts it.
const r2Host = (() => {
  try {
    return process.env.R2_PUBLIC_BASE_URL ? new URL(process.env.R2_PUBLIC_BASE_URL).hostname : null;
  } catch {
    return null;
  }
})();

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    proxyClientMaxBodySize: 100 * 1024 * 1024, // 100MB uploads
  },
  images: {
    remotePatterns: [
      ...(r2Host ? [{ protocol: 'https', hostname: r2Host, pathname: '/**' }] : []),
      {
        protocol: 'https',
        hostname: 'qnewsimages.s3.ap-south-1.amazonaws.com',
        pathname: '/news-images/**',
      },
      {
        protocol: 'https',
        hostname: 'qnewsimages.s3.ap-south-1.amazonaws.com',
        pathname: '/video-images/**',
      },
      {
        protocol: 'https',
        hostname: 'qnewsimages.s3.ap-south-1.amazonaws.com',
        pathname: '/papers/**',
      },
      {
        protocol: 'https',
        hostname: 'i.ytimg.com', // Add this line for YouTube image domain
        pathname: '/vi/**', // This is the path pattern for YouTube thumbnails
      },
    ],
  },
};

export default nextConfig;
