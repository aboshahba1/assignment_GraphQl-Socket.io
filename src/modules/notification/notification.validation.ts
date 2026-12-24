
import * as z from "zod";
import { generalRules } from "../../common/utils/generalRules.js";

export const notificationIdSchema = {
    params: z.strictObject({
        id: generalRules.id
    })
};
