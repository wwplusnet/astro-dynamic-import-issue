import { defineMiddleware } from "astro:middleware";
import { mergeCssMiddleware } from "./mergeCssMiddleware.js";

export const onRequest = defineMiddleware((context, next) => {
  return mergeCssMiddleware(context.request, () => next());
});
