import { dailyParams, dailySeed } from "../../../src/ui/daily_link";
import { encodeParams } from "../../../src/ui/url_state";
import { todayNumber } from "../../../src/game/daily_calendar";
const n = todayNumber();
console.log(JSON.stringify({ n, seed: dailySeed(n), seed36: dailySeed(n).toString(36), token: encodeParams(dailyParams(n)) }));
