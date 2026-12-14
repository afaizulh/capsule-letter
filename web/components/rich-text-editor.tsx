"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Undo2,
} from "lucide-react";
import { useState } from "react";

export function RichTextEditor({
  name,
  label,
  initialHtml = "",
  minHeight = "min-h-44",
}: {
  name: string;
  label: string;
  initialHtml?: string;
  minHeight?: string;
}) {
  const [html, setHtml] = useState(initialHtml);

  const editor = useEditor({
    extensions: [StarterKit],
    content: initialHtml,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: `tiptap px-3 py-2 text-base sm:text-sm ${minHeight}`,
        "aria-label": label,
      },
    },
    onUpdate: ({ editor }) => setHtml(editor.getHTML()),
  });

  const button =
    "grid h-8 w-8 place-items-center rounded-md text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900";

  return (
    <div className="rounded-xl border border-neutral-300 bg-white focus-within:border-neutral-900 focus-within:ring-2 focus-within:ring-neutral-900/10">
      <div className="flex flex-wrap items-center gap-1 border-b border-neutral-200 p-1.5">
        <button
          type="button"
          className={button}
          onClick={() => editor?.chain().focus().toggleBold().run()}
          aria-label="Bold"
        >
          <Bold size={15} />
        </button>
        <button
          type="button"
          className={button}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
          aria-label="Italic"
        >
          <Italic size={15} />
        </button>
        <button
          type="button"
          className={button}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
          aria-label="Bullet list"
        >
          <List size={15} />
        </button>
        <button
          type="button"
          className={button}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          aria-label="Numbered list"
        >
          <ListOrdered size={15} />
        </button>
        <button
          type="button"
          className={button}
          onClick={() => editor?.chain().focus().toggleBlockquote().run()}
          aria-label="Quote"
        >
          <Quote size={15} />
        </button>
        <span className="mx-1 h-5 w-px bg-neutral-200" aria-hidden="true" />
        <button
          type="button"
          className={button}
          onClick={() => editor?.chain().focus().undo().run()}
          aria-label="Undo"
        >
          <Undo2 size={15} />
        </button>
        <button
          type="button"
          className={button}
          onClick={() => editor?.chain().focus().redo().run()}
          aria-label="Redo"
        >
          <Redo2 size={15} />
        </button>
      </div>

      <EditorContent editor={editor} />
      <input type="hidden" name={name} value={html} />
    </div>
  );
}
