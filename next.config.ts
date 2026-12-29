import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sin esto, "next dev" imprime los argumentos de cada Server Action,
  // incluida la contraseña del login
  logging: {
    serverFunctions: false,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/flota/**",
      },
    ],
  },
};

export default nextConfig;
