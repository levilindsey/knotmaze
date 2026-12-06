// K1684 (thermal_wait.mjs): read-only. Polls the phone's thermal status and skin temperature (the kit's thermal(),
// dumpsys thermalservice) every 30 s until the skin temperature is at or below <maxSkinC> or <maxMin> minutes pass.
// Never opens, wakes or touches anything.   node thermal_wait.mjs <config.json> <maxSkinC> <maxMin>
import { thermal } from "../../../scripts/phone_pass/lib.mjs";
const maxSkin = +process.argv[3], maxMin = +process.argv[4];
const t0 = Date.now();
const skin = (th) => (th?.temps ?? []).find((x) => x.startsWith("VIRTUAL-SKIN"))?.split(" ")[1] ?? "?";
for (;;) {
  const th = thermal();
  const at = new Date().toTimeString().slice(0, 8);
  console.log(`${at} status ${th?.status} skin ${skin(th)}`);
  if (+skin(th) <= maxSkin) process.exit(0);
  if (Date.now() - t0 > maxMin * 60000) process.exit(1);
  await new Promise((r) => setTimeout(r, 30000));
}
