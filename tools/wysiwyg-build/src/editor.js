// Thin factory around Milkdown. Returns a handle with just the operations
// the Notes field needs — this is deliberately much smaller than a
// full-blown note editor: plain CommonMark + GFM (headers, bold/italic,
// lists, links, tables, blockquotes, code), no custom syntax (no wikilinks,
// footnotes, or citations — there is nothing in a person record for those
// to point at).
import { Editor, rootCtx, defaultValueCtx, editorViewCtx } from "@milkdown/kit/core";
import { commonmark } from "@milkdown/kit/preset/commonmark";
import { gfm } from "@milkdown/kit/preset/gfm";
import { history } from "@milkdown/kit/plugin/history";
import { listener, listenerCtx } from "@milkdown/kit/plugin/listener";
import { clipboard } from "@milkdown/kit/plugin/clipboard";
import { getMarkdown as getMarkdownAction, replaceAll } from "@milkdown/kit/utils";

export async function createEditor({ root, value, onChange }) {
  let lastMarkdown = value ?? "";

  const editor = await Editor.make()
    .config((ctx) => {
      ctx.set(rootCtx, root);
      ctx.set(defaultValueCtx, value ?? "");
      ctx.get(listenerCtx).markdownUpdated((_ctx, markdown) => {
        if (markdown === lastMarkdown) return;
        lastMarkdown = markdown;
        onChange?.(markdown);
      });
    })
    .use(commonmark)
    .use(gfm)
    .use(history)
    .use(clipboard)
    .use(listener)
    .create();

  const withView = (fn) => editor.action((ctx) => fn(ctx.get(editorViewCtx)));

  return {
    getMarkdown() {
      lastMarkdown = editor.action(getMarkdownAction());
      return lastMarkdown;
    },

    // Replace the whole document. `silent` suppresses the resulting change
    // callback (used when the app pushes an external value in, e.g. opening
    // a different record).
    setMarkdown(markdown, { silent = true } = {}) {
      if (silent) lastMarkdown = markdown;
      editor.action(replaceAll(markdown));
    },

    focus() {
      withView((view) => view.focus());
    },

    destroy() {
      return editor.destroy();
    },
  };
}
