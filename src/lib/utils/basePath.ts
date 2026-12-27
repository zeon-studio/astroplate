import config from "@/config/config.json";

const { base_path, trailing_slash } = config.site;

export const basePath = (base_path || "").replace(/\/+$/, "");

// Astro adds the base path to optimized images and scripts only. Links and
// files from public/ need it added here.
export const withBasePath = (path: string) => {
  if (path === "/" && basePath)
    return trailing_slash ? `${basePath}/` : basePath;
  return /^\/(?!\/)/.test(path) ? `${basePath}${path}` : path;
};

export const withoutBasePath = (path: string) =>
  basePath && (path === basePath || path.startsWith(`${basePath}/`))
    ? path.slice(basePath.length) || "/"
    : path;
