import { body, route } from "@/lib/server/http";
import { CheckinInput, saveCheckin } from "@/lib/server/actions";

export const POST = route(async (req, s) => saveCheckin(s, await body(req, CheckinInput)));
