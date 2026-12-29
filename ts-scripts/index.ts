import { expandGlob } from "@std/fs/expand-glob";
import { writeFile, unlink } from "node:fs/promises";
import { join } from "node:path";

// https://github.com/MajestikButter/Regolith-Filters/blob/main/ts_transpiler/index.js

const defaults = {
  src: join("BP", "scripts"),
  options: {} as Record<string, unknown>,
};

const overrides: Partial<typeof defaults> = JSON.parse(Deno.args[0] ?? "{}");
const settings = Object.assign(defaults, overrides);

async function main(): Promise<void> {
  if (typeof settings.src !== "string")
    throw new TypeError("Type of 'src' inside settings is not a string.");

  await writeFile(
    "tsconfig.json",
    JSON.stringify({
      compilerOptions: settings.options,
      include: [join(settings.src, "**", "*")],
    }),
  );

  try {
    const { success, stdout, stderr } = await new Deno.Command(
      Deno.execPath(),
      {
        args: ["run", "-A", "npm:typescript@5/tsc", "-p", "tsconfig.json"],
      },
    ).output();

    if (!success) {
      const decoder = new TextDecoder();
      console.error(decoder.decode(stdout));
      console.error(decoder.decode(stderr));
      Deno.exitCode = 1;
      return;
    }

    for await (const entry of expandGlob(join(settings.src, "**", "*.ts"))) {
      if (entry.isFile) await unlink(entry.path);
    }
  } finally {
    await unlink("tsconfig.json");
  }
}

await main();
