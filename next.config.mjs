/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      {
        source: "/org/post-gig",
        destination: "/post-gig",
        permanent: false,
      },
      {
        source: "/browse",
        destination: "/gigs",
        permanent: false,
      },
      {
        source: "/org",
        destination: "/dashboard/posted",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
