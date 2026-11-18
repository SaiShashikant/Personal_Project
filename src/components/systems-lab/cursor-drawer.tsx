"use client";

import { useState } from "react";

const mcpUrl = process.env.NEXT_PUBLIC_MCP_URL ?? "http://localhost:5001/mcp";

export function cursorMcpSnippet(url = mcpUrl): string {
  return JSON.stringify(
    {
      mcpServers: {
        "sai-ai-systems-lab": { url },
      },
    },
    null,
    2,
  );
}

export function CursorDrawer() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const snippet = cursorMcpSnippet();

  async function copy() {
    await navigator.clipboard.writeText(snippet);
    setCopied(true);
  }

  return (
    <>
      <button
        type="button"
        className="rounded-full border border-white/[0.2] px-3 py-1 text-xs text-white-200 hover:border-purple hover:text-white"
        onClick={() => {
          setCopied(false);
          setOpen(true);
        }}
      >
        Connect Cursor
      </button>
      {open ? (
        <div className="fixed inset-0 z-[6000] flex items-center justify-center bg-black/70 p-4" role="presentation">
          <div
            role="dialog"
            aria-labelledby="cursor-drawer-title"
            className="w-full max-w-lg rounded-2xl border border-white/[0.2] bg-black-100 p-5 text-white"
          >
            <h2 id="cursor-drawer-title" className="text-base font-medium">
              Connect from Cursor
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              Paste this into Cursor MCP settings. The server speaks stateless HTTP and lists three tools.
            </p>
            <pre className="mt-4 overflow-x-auto rounded-xl bg-black p-3 text-xs text-zinc-200">{snippet}</pre>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                className="rounded-full border border-white/20 px-3 py-1.5 text-xs"
                onClick={() => setOpen(false)}
              >
                Close
              </button>
              <button
                type="button"
                className="rounded-full bg-purple px-3 py-1.5 text-xs font-medium text-black-100"
                onClick={() => void copy()}
              >
                {copied ? "Copied" : "Copy config"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
