// Host of the public R2 bucket URL (custom domain or r2.dev), so next/image accepts it.
const r2Host = (() => {
  try {
    return process.env.R2_PUBLIC_BASE_URL ? new URL(process.env.R2_PUBLIC_BASE_URL).hostname : null;
  } catch {
    return null;
  }
})();

// The site moved from qgroupmedia.com to qnews.in. Pages on the old domain
// redirect permanently to the same path on www.qnews.in (query string kept).
// /api is deliberately NOT redirected: app versions already installed call
// https://www.qgroupmedia.com/api, and Android's HTTP client does not follow
// redirects for POST/PUT, so sign-in, likes and comments would break.
const NEW_SITE = 'https://www.qnews.in';
const OLD_DOMAIN = [{ type: 'host', value: '(www\\.)?qgroupmedia\\.com' }];

/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      { source: '/', has: OLD_DOMAIN, destination: `${NEW_SITE}/`, permanent: true },
      { source: '/:path((?!api(?:/|$)).+)', has: OLD_DOMAIN, destination: `${NEW_SITE}/:path`, permanent: true },
    ];
  },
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
