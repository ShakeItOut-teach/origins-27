function stringEnd(text, start) {
  const quote = text[start];
  let i = start + 1;
  while (i < text.length && text[i] !== quote && text[i] !== "\n") {
    i += text[i] === "\\" ? 2 : 1;
  }
  return i + 1;
}

function commentRanges(text) {
  const ranges = [];
  let i = 0;
  while (i < text.length) {
    if (text[i] === '"' || text[i] === "'") {
      i = stringEnd(text, i);
    } else if (text.startsWith("/*", i)) {
      const close = text.indexOf("*/", i + 2);
      const end = close === -1 ? text.length : close + 2;
      ranges.push({ start: i, end });
      i = end;
    } else {
      i += 1;
    }
  }
  return ranges;
}

function withoutComments(text) {
  let result = "";
  let last = 0;
  for (const { start, end } of commentRanges(text)) {
    result += text.slice(last, start) + text.slice(start, end).replace(/[^\n]/g, " ");
    last = end;
  }
  return result + text.slice(last);
}

module.exports = { commentRanges, withoutComments };
