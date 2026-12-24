
import { initializeApp, cert, type App } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

class NotificationService {

    private client: App;

    constructor() {
        this.client = initializeApp({
            credential: cert(
                JSON.parse(
                    readFileSync(
                        join(process.cwd(), "src", "config", "social-app-80511-firebase-adminsdk-fbsvc-946af63583.json"),
                        "utf-8"
                    )
                )
            )
        });
    }

    async sendNotification(
        { token, data }: {
            token: string;
            data: { title: string; body: string }
        }
    ) {
        return await getMessaging(this.client).send({
            token,
            data
        });
    }
    async sendNotifications({
        tokens,
        data
    }: {
        tokens: string[];
        data: { title: string; body: string };
    }) {
        return await getMessaging(this.client).sendEachForMulticast({
            tokens,
            data
        });
    }
}

export default new NotificationService();
