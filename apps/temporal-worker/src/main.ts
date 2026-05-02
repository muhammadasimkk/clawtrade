import { NativeConnection, Worker } from "@temporalio/worker";
import * as activities from "./activities.js";

const connection = await NativeConnection.connect({
  address: process.env.TEMPORAL_ADDRESS ?? "temporal:7233"
});

const worker = await Worker.create({
  connection,
  taskQueue: process.env.TEMPORAL_TASK_QUEUE ?? "clawtrade",
  workflowsPath: new URL("./workflows.ts", import.meta.url).pathname,
  activities
});

await worker.run();
