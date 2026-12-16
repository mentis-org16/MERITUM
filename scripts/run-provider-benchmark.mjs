import nextEnv from "@next/env";
const { loadEnvConfig } = nextEnv;

loadEnvConfig(process.cwd(), true);
process.env.RUN_PROVIDER_BENCHMARK = "1";
const { startVitest } = await import("vitest/node");
const vitest = await startVitest("test", ["tests/provider-benchmark.test.ts"], { run: true });
if (!vitest || vitest.state.getFiles().some((file) => file.result?.state === " fail" || file.result?.state === "failed")) process.exitCode = 1;
