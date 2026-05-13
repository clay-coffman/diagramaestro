import { evaluate } from "@mdx-js/mdx";
import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as runtime from "react/jsx-runtime";

export async function renderMdxToHtml(source: string): Promise<string> {
  const module = await evaluate(source, {
    ...runtime,
    baseUrl: import.meta.url,
    useMDXComponents: () => ({})
  });
  const Content = module.default as ComponentType<Record<string, never>>;
  return renderToStaticMarkup(createElement(Content, {}));
}
