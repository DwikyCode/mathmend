// Tanya jawab di terminal. Kata sandi dibaca tombol demi tombol dan tidak pernah tampil, juga tidak sebagai bintang.
export class Cancelled extends Error {}

export function ask(question, { hidden = false, input = process.stdin, output = process.stdout } = {}) {
  return new Promise((resolve, reject) => {
    let text = "";
    output.write(question);
    const raw = input.isRaw;
    input.setRawMode(true);
    input.setEncoding("utf8");
    input.resume();
    const stop = (finish) => {
      input.off("data", read);
      input.setRawMode(raw ?? false);
      input.pause();
      output.write("\n");
      finish();
    };
    const read = (chunk) => {
      // Tombol panah dan sejenisnya diabaikan.
      if (chunk.startsWith("\u001b") && !chunk.startsWith("\u001b[200~")) return;
      const keys = [...chunk.replace(/\u001b\[20[01]~/g, "")];
      for (const [i, key] of keys.entries()) {
        if (key === "\u0003" || key === "\u0004") return stop(() => reject(new Cancelled()));
        if (key === "\r" || key === "\n") {
          const rest = keys.slice(i + 1).join("").replace(/^\n/, "");
          return stop(() => { if (rest) input.unshift(rest); resolve(text); });
        }
        if (key === "\u007f" || key === "\b") {
          if (text && !hidden) output.write("\b \b");
          text = [...text].slice(0, -1).join("");
        } else if (key >= " ") {
          text += key;
          if (!hidden) output.write(key);
        }
      }
    };
    input.on("data", read);
  });
}
