import jwt from "jsonwebtoken";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { createApp } from "../server/app.js";

describe("Express API security and validation", () => {
  const originalMongo = process.env.MONGODB_URI;
  const originalJwt = process.env.JWT_SECRET;
  const originalCors = process.env.CORS_ORIGIN;

  afterEach(() => {
    if (originalMongo === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = originalMongo;
    if (originalJwt === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalJwt;
    if (originalCors === undefined) delete process.env.CORS_ORIGIN;
    else process.env.CORS_ORIGIN = originalCors;
  });

  it("returns 200 on /api/health without MONGODB_URI and 503 when MONGODB_URI is set but disconnected", async () => {
    delete process.env.MONGODB_URI;
    const { app } = createApp({ enableRateLimit: false });

    const okRes = await request(app).get("/api/health");
    expect(okRes.status).toBe(200);
    expect(okRes.body.ok).toBe(true);
    expect(okRes.headers["x-content-type-options"]).toBe("nosniff");

    process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/disconnected-test";
    const failRes = await request(app).get("/api/health");
    expect(failRes.status).toBe(503);
    expect(failRes.body.ok).toBe(false);
  });

  it("blocks unauthenticated requests on protected endpoints", async () => {
    const { app } = createApp({ enableRateLimit: false });

    for (const path of ["/api/tasks", "/api/projects", "/api/folders", "/api/settings"]) {
      const res = await request(app).get(path);
      expect(res.status).toBe(401);
    }
  });

  it("verifies JWT using dynamically configured JWT_SECRET and rejects invalid ObjectIds with 400", async () => {
    process.env.JWT_SECRET = "runtime_dynamic_secret_for_tests_999";
    const token = jwt.sign(
      { userId: "507f1f77bcf86cd799439011", email: "test@example.com" },
      process.env.JWT_SECRET
    );
    const { app } = createApp({ enableRateLimit: false });

    const taskPatch = await request(app)
      .patch("/api/tasks/not-a-valid-id")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Updated" });
    expect(taskPatch.status).toBe(400);

    const projectPatch = await request(app)
      .patch("/api/projects/bad-id")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Updated" });
    expect(projectPatch.status).toBe(400);

    const folderDelete = await request(app)
      .delete("/api/folders/bad-id")
      .set("Authorization", `Bearer ${token}`);
    expect(folderDelete.status).toBe(400);
  });

  it("validates task creation payload before hitting DB", async () => {
    process.env.JWT_SECRET = "runtime_dynamic_secret_for_tests_999";
    const token = jwt.sign(
      { userId: "507f1f77bcf86cd799439011", email: "test@example.com" },
      process.env.JWT_SECRET
    );
    const { app } = createApp({ enableRateLimit: false });

    const emptyTitle = await request(app)
      .post("/api/tasks")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "   " });
    expect(emptyTitle.status).toBe(400);

    const badPriority = await request(app)
      .post("/api/tasks")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Test", priority: 9 });
    expect(badPriority.status).toBe(400);

    const badTime = await request(app)
      .post("/api/tasks")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Test", dueTime: "99:99" });
    expect(badTime.status).toBe(400);

    const badProjectId = await request(app)
      .post("/api/tasks")
      .set("Authorization", `Bearer ${token}`)
      .send({ title: "Test", projectId: "not-object-id" });
    expect(badProjectId.status).toBe(400);
  });

  it("enforces CORS_ORIGIN allowlist when configured", async () => {
    process.env.CORS_ORIGIN = "https://allowed.example.com";
    const { app } = createApp({ enableRateLimit: false });

    const blocked = await request(app)
      .get("/api/health")
      .set("Origin", "https://evil.example.com");
    expect(blocked.status).toBe(403);

    const allowed = await request(app)
      .get("/api/health")
      .set("Origin", "https://allowed.example.com");
    expect(allowed.status).toBe(200);
  });
});
