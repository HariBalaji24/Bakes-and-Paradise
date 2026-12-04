import "server-only";
import dns from "node:dns";
import net from "node:net";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// Some Wi-Fi / ISP DNS servers don't resolve *.neon.tech hosts. Try the system resolver
// first (so normal networks and production behave exactly as before), and only if it
// fails ask Cloudflare / Google DNS directly.
const publicDns = new dns.Resolver();
publicDns.setServers(["1.1.1.1", "8.8.8.8"]);

const lookup = ((host: string, opts: dns.LookupOptions, cb: (...args: unknown[]) => void) => {
  dns.lookup(host, opts, (err, address, family) => {
    if (!err) return cb(null, address, family);
    publicDns.resolve4(host, (err4, v4) => {
      if (err4 || !v4.length) return cb(err);
      const ip = v4[0];
      if (opts.all) cb(null, [{ address: ip, family: 4 }]);
      else cb(null, ip, 4);
    });
  });
}) as net.LookupFunction;

function socketWithFallbackDns() {
  const socket = new net.Socket();
  const connect = socket.connect.bind(socket);
  // pg calls connect(port, host); route it through our lookup.
  socket.connect = ((port: number, host: string) => connect({ port, host, lookup })) as typeof socket.connect;
  return socket;
}

// Uses Neon's POOLED connection string at runtime.
function createClient() {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL, stream: socketWithFallbackDns });
  return new PrismaClient({ adapter });
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
