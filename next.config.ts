import type { NextConfig } from "next";

// 짠허브(zzanzzan.vercel.app) 아래 /moyeorock 경로로 서비스된다.
const basePath = "/moyeorock";

const nextConfig: NextConfig = {
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  // 하위 경로로 옮기기 전에 공유된 주소(/e/..., /new, /)도 계속 열리게 새 경로로 넘긴다.
  async redirects() {
    return [
      { source: "/", destination: basePath, basePath: false, permanent: false },
      { source: "/new", destination: `${basePath}/new`, basePath: false, permanent: false },
      { source: "/e/:path*", destination: `${basePath}/e/:path*`, basePath: false, permanent: false },
      // 아이콘도 하위 경로에 있다. 주소 최상위에서 찾는 쪽(브라우저 기본 동작 등)을 위해 넘겨 준다.
      { source: "/favicon.ico", destination: `${basePath}/favicon.ico`, basePath: false, permanent: false },
    ];
  },
};

export default nextConfig;
