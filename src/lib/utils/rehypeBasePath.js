// Adds the base path to links and images written in Markdown ("/about").
export default function rehypeBasePath(basePath) {
  const addBasePath = (node) => {
    for (const name of ["href", "src"]) {
      const value = node.properties?.[name];
      if (typeof value === "string" && /^\/(?!\/)/.test(value)) {
        node.properties[name] = basePath + value;
      }
    }
    node.children?.forEach(addBasePath);
  };
  return addBasePath;
}
