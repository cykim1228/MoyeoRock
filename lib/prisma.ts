import 'server-only';
import { PrismaClient } from '@prisma/client';
import { withAccelerate } from '@prisma/extension-accelerate';

// Lazy 싱글턴 — 빌드 시 정적 분석/prerender 단계에서 PrismaClient 인스턴스화로
// DATABASE_URL 누락 에러가 나는 것을 막고, 실제 첫 쿼리 시점에 1회만 생성한다.
// dev 모드 hot reload에서도 globalThis 캐시로 재생성을 방지.

type ExtendedPrisma = ReturnType<typeof createPrisma>;

declare global {
  // eslint-disable-next-line no-var
  var __prisma: ExtendedPrisma | undefined;
}

function createPrisma() {
  // Accelerate extension은 DATABASE_URL이 `prisma+postgres://` (Edge proxy) 일 때 자동 동작.
  return new PrismaClient().$extends(withAccelerate());
}

function getClient(): ExtendedPrisma {
  if (!globalThis.__prisma) {
    globalThis.__prisma = createPrisma();
  }
  return globalThis.__prisma;
}

// Proxy로 감싸 모듈 import 시점에는 client를 생성하지 않고, 첫 메서드 접근 시 생성.
export const prisma = new Proxy({} as ExtendedPrisma, {
  get(_target, prop, receiver) {
    const client = getClient();
    const value = Reflect.get(client as object, prop, receiver);
    return typeof value === 'function' ? value.bind(client) : value;
  },
}) as ExtendedPrisma;
