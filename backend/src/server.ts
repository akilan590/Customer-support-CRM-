import { app } from "./app";
import { bootstrap } from "./auth";
import { io } from "./events";
import { monitor } from "./sla";
import cron from "node-cron";
await bootstrap();
io.attach(
  app.listen(4000, "127.0.0.1", () =>
    console.log("API ready at http://127.0.0.1:4000"),
  ),
);
await monitor();
cron.schedule("* * * * *", () => monitor().catch(console.error));

