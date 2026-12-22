import { Hono } from "hono";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const jwks = createRemoteJWKSet(new URL(process.env.NEON_AUTH_JWKS_URL!));
const issuer = new URL(process.env.NEON_AUTH_BASE_URL!).origin;
const bucket = "weekendly-public";

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  endpoint: process.env.AWS_ENDPOINT_URL_S3,
  forcePathStyle: true,
  requestChecksumCalculation: "WHEN_REQUIRED",
});

const ALLOWED_ORIGIN_PATTERNS = [
  /^http:\/\/localhost:\d+$/,
  /^https:\/\/[a-z0-9-]+\.netlify\.app$/,
];

function isAllowedOrigin(origin: string) {
  return ALLOWED_ORIGIN_PATTERNS.some((pattern) => pattern.test(origin));
}

const app = new Hono();

app.use("*", async (c, next) => {
  const origin = c.req.header("origin") ?? "";
  if (isAllowedOrigin(origin)) {
    c.header("Access-Control-Allow-Origin", origin);
    c.header("Access-Control-Allow-Headers", "authorization, content-type");
    c.header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  }
  if (c.req.method === "OPTIONS") return c.body(null, 204);
  await next();
});

async function callerId(req: Request): Promise<string | null> {
  const auth = req.headers.get("authorization");
  if (!auth?.toLowerCase().startsWith("bearer ")) return null;
  try {
    const { payload } = await jwtVerify(auth.slice(7), jwks, { issuer });
    return String(payload.sub);
  } catch {
    return null;
  }
}

app.post("/upload", async (c) => {
  const uid = await callerId(c.req.raw);
  if (!uid) return c.text("unauthorized", 401);

  const body = await c.req.parseBody();
  const file = body["file"];
  const folder = (body["folder"] as string) === "profiles" ? "profiles" : "plans";
  if (!(file instanceof File)) return c.text("missing file", 400);
  if (file.size > 8 * 1024 * 1024) return c.text("file too large", 413);

  const key = `${folder}/${uid}/${crypto.randomUUID()}`;
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: file,
      ContentType: file.type,
    })
  );
  return c.json({ url: `${process.env.AWS_ENDPOINT_URL_S3}/${bucket}/${key}`, key });
});

export default app;
