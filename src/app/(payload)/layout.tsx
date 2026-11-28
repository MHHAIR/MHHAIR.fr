/* Payload admin shell. Standard file from the Payload template, plus the MHHair look. */
import config from "@payload-config";
import "@payloadcms/next/css";
// After Payload's own styles, so the MHHair colours and typefaces win.
import "./custom.css";
import { handleServerFunctions, RootLayout } from "@payloadcms/next/layouts";
import { Fraunces, Outfit } from "next/font/google";
import type { ServerFunctionClient } from "payload";
import type { ReactNode } from "react";
import { importMap } from "./admin/importMap.js";

// The two typefaces of the public site, served by Next like on the site itself.
const fraunces = Fraunces({ subsets: ["latin"], display: "swap" });
const outfit = Outfit({ subsets: ["latin"], display: "swap" });

// Payload reads its typefaces from these two variables. Next gives each font a generated name,
// so the variables are filled here rather than in custom.css.
const fontVariables = `:root{--font-body:${outfit.style.fontFamily},system-ui,sans-serif;--font-serif:${fraunces.style.fontFamily},Georgia,serif}`;

const serverFunction: ServerFunctionClient = async function (args) {
  "use server";
  return handleServerFunctions({ ...args, config, importMap });
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <RootLayout config={config} importMap={importMap} serverFunction={serverFunction}>
      <style dangerouslySetInnerHTML={{ __html: fontVariables }} />
      {children}
    </RootLayout>
  );
}
